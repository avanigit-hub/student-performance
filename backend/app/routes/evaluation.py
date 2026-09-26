import os
import shutil
import logging
from datetime import datetime
from typing import List,Optional
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from bson import ObjectId

from ..database.mongodb import get_collection
from ..models.schemas import EvaluationResponse, QuestionEvaluationDetail, PerformanceThresholds
from .auth import get_current_user
from ..services.document_processor import DocumentProcessor
from ..rag.pipeline import RAGPipeline
from ..ai.evaluator import AIEvaluationEngine

logger = logging.getLogger("evaluation_router")

router = APIRouter(prefix="/api/evaluation", tags=["Evaluation"])

UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../uploads/evaluations"))
os.makedirs(UPLOAD_DIR, exist_ok=True)


async def get_current_thresholds() -> PerformanceThresholds:
    settings_col = get_collection("settings")
    s = await settings_col.find_one({"type": "thresholds"})
    if s:
        return PerformanceThresholds(
            aboveAverage=float(s.get("aboveAverage", 75.0)),
            average=float(s.get("average", 60.0)),
            belowAverage=float(s.get("belowAverage", 40.0)),
            poor=float(s.get("poor", 40.0))
        )
    return PerformanceThresholds()


def require_student(user: dict) -> dict:
    """Raise 403 if the authenticated user is not a student."""
    if user.get("role") != "student":
        raise HTTPException(
            status_code=403,
            detail="Access denied. Student evaluation data is private to each student."
        )
    return user


def get_student_id_from_token(user: dict) -> str:
    """Return the student's USN/studentId from the verified JWT token.
    Never trust a studentId supplied by the frontend."""
    sid = user.get("usn") or user.get("studentId") or user.get("sub", "")
    if not sid:
        raise HTTPException(status_code=400, detail="Unable to determine student identity from token.")
    return sid.upper()


# ─────────────────────────────────────────────────────────────────────────────
# Pre-evaluation OCR Extract & Preview  (student only)
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/ocr-extract")
async def ocr_extract(
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user)
):
    """
    Extracts text page-by-page from the scanned answer sheet PDF/image before evaluation.
    Preserves page boundaries and C programming symbols so students can review & verify.
    """
    require_student(user)
    timestamp = int(datetime.utcnow().timestamp())
    safe_name = f"ocr_tmp_{timestamp}_{file.filename.replace(' ', '_')}"
    dest = os.path.join(UPLOAD_DIR, safe_name)
    with open(dest, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    extracted_text = DocumentProcessor.extract_text(dest)
    page_count = extracted_text.count("--- Page ") or 1

    return {
        "filename": file.filename,
        "pageCount": page_count,
        "extractedText": extracted_text,
        "hasText": bool(extracted_text.strip() and not extracted_text.startswith("[Error")),
    }


# ─────────────────────────────────────────────────────────────────────────────
# Submit & Evaluate Answer Sheet  (student only)
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/analyze", response_model=EvaluationResponse)
async def analyze_evaluation(
    subject: str = Form("Structured Programming in C"),
    answer_sheet: UploadFile = File(...),
    verified_text: Optional[str] = Form(None),
    user: dict = Depends(get_current_user)
):
    require_student(user)
    student_id = get_student_id_from_token(user)
    student_name = user.get("name", "Student")

    timestamp = int(datetime.utcnow().timestamp())

    # Save student's answer sheet
    def save_upload(f: UploadFile, prefix: str) -> str:
        safe_name = f"{timestamp}_{prefix}_{f.filename.replace(' ', '_')}"
        dest = os.path.join(UPLOAD_DIR, safe_name)
        with open(dest, "wb") as buffer:
            shutil.copyfileobj(f.file, buffer)
        return dest

    ans_path = save_upload(answer_sheet, "ans")

    # Load teacher-uploaded resources from MongoDB using normalized test filter
    resources_col = get_collection("resources")
    test_filter = {"$in": ["test1", "test-1", "Test-1", "Test 1"]}

    qp_doc = await resources_col.find_one({"type": {"$in": ["question_paper", "questionPaper"]}, "test": test_filter})
    sc_doc = await resources_col.find_one({"type": {"$in": ["answer_scheme", "answerScheme"]}, "test": test_filter})
    tb_doc = await resources_col.find_one({"type": {"$in": ["textbook", "reference_textbook"]}, "test": test_filter})

    if not qp_doc:
        raise HTTPException(status_code=400, detail="Test-1 question paper has not been uploaded by the teacher yet.")
    if not sc_doc:
        raise HTTPException(status_code=400, detail="Test-1 answer scheme has not been uploaded by the teacher yet.")
    if not tb_doc:
        raise HTTPException(status_code=400, detail="Test-1 reference textbook has not been uploaded by the teacher yet.")

    qp_path = qp_doc["path"]
    sc_path = sc_doc["path"]
    tb_path = tb_doc["path"]

    # Extract text from teacher documents
    qp_text = DocumentProcessor.extract_text(qp_path)
    tb_text = DocumentProcessor.extract_text(tb_path)
    sc_text = DocumentProcessor.extract_text(sc_path)

    # Use verified text if student inspected and confirmed it, else extract from file
    if verified_text and verified_text.strip():
        ans_text = verified_text.strip()
    else:
        ans_text = DocumentProcessor.extract_text(ans_path)

    # Build RAG pipeline with teacher reference material
    rag = RAGPipeline(chunk_size=500, overlap=100)
    rag.add_document(tb_text, source="textbook", metadata={"type": "textbook"})
    rag.add_document(sc_text, source="scheme",   metadata={"type": "scheme"})

    # Parse questions & student answers
    parsed_questions = DocumentProcessor.parse_questions_and_answers(qp_text, ans_text, sc_text)

    if not parsed_questions:
        raise HTTPException(
            status_code=422,
            detail="Could not extract questions from the uploaded documents. "
                   "Please ensure the question paper is a readable PDF."
        )

    # Evaluate each question with AI
    question_evaluations: List[QuestionEvaluationDetail] = []
    total_awarded = 0.0
    total_max     = 0.0

    for q in parsed_questions:
        q_num  = q["questionNumber"]
        q_text = q["question"]
        max_m  = float(q["maximumMarks"])
        t_marks = float(q["teacherMarks"])
        s_ans  = q["studentAnswer"]

        tb_chunks = [c["text"] for c in rag.retrieve(q_text, top_k=3, source_filter="textbook")]
        sc_chunks = [c["text"] for c in rag.retrieve(q_text, top_k=2, source_filter="scheme")]

        eval_detail = await AIEvaluationEngine.evaluate_question(
            question_num=q_num,
            question=q_text,
            max_marks=max_m,
            teacher_marks=t_marks,
            student_answer=s_ans,
            textbook_chunks=tb_chunks,
            scheme_chunks=sc_chunks
        )

        question_evaluations.append(eval_detail)
        total_awarded += t_marks
        total_max     += max_m

    percentage = round((total_awarded / total_max * 100.0) if total_max > 0 else 0.0, 1)
    thresholds  = await get_current_thresholds()
    category    = AIEvaluationEngine.categorize_performance(percentage, thresholds)

    # Aggregate strengths / improvements from question-level detail
    strengths    = []
    improvements = []
    recommendations = []

    for qe in question_evaluations:
        if hasattr(qe, "correctPoints"):
            strengths.extend(qe.correctPoints or [])
        if hasattr(qe, "improvementSuggestions"):
            improvements.extend(qe.improvementSuggestions or [])

    # Deduplicate and cap
    strengths       = list(dict.fromkeys(strengths))[:5]
    improvements    = list(dict.fromkeys(improvements))[:5]
    recommendations = improvements[:4]

    eval_doc = {
        "studentId":          student_id,
        "studentName":        student_name,
        "studentEmail":       user.get("email", ""),
        "subject":            subject,
        "questionPaperName":  qp_doc.get("originalName", "question_paper.pdf"),
        "textbookName":       tb_doc.get("originalName", "textbook.pdf"),
        "schemeName":         sc_doc.get("originalName", "answer_scheme.pdf"),
        "answerSheetName":    answer_sheet.filename,
        "totalMarks":         total_awarded,
        "maximumMarks":       total_max,
        "percentage":         percentage,
        "performanceCategory": category,
        "strengths":          strengths,
        "areasForImprovement": improvements,
        "personalizedRecommendations": recommendations,
        "questions":          [q.model_dump() for q in question_evaluations],
        "createdAt":          datetime.utcnow().strftime("%Y-%m-%d %H:%M"),
    }

    evals_col = get_collection("evaluations")
    res = await evals_col.insert_one(eval_doc)
    doc_id = str(res.inserted_id)

    return EvaluationResponse(
        id=doc_id,
        studentId=eval_doc["studentId"],
        studentName=eval_doc["studentName"],
        studentEmail=eval_doc["studentEmail"],
        subject=eval_doc["subject"],
        questionPaperName=eval_doc["questionPaperName"],
        textbookName=eval_doc["textbookName"],
        schemeName=eval_doc["schemeName"],
        answerSheetName=eval_doc["answerSheetName"],
        totalMarks=eval_doc["totalMarks"],
        maximumMarks=eval_doc["maximumMarks"],
        percentage=eval_doc["percentage"],
        performanceCategory=eval_doc["performanceCategory"],
        strengths=eval_doc["strengths"],
        areasForImprovement=eval_doc["areasForImprovement"],
        personalizedRecommendations=eval_doc["personalizedRecommendations"],
        questions=question_evaluations,
        createdAt=eval_doc["createdAt"],
    )


# ─────────────────────────────────────────────────────────────────────────────
# Fetch a specific evaluation  (student: own only)
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/{eval_id}", response_model=EvaluationResponse)
async def get_evaluation(eval_id: str, user: dict = Depends(get_current_user)):
    require_student(user)
    student_id = get_student_id_from_token(user)

    evals_col = get_collection("evaluations")
    try:
        query = {"$or": [{"_id": eval_id}, {"_id": ObjectId(eval_id)}]}
    except Exception:
        query = {"_id": eval_id}

    doc = await evals_col.find_one(query)
    if not doc:
        raise HTTPException(status_code=404, detail="Evaluation record not found.")

    # Ownership check — compare token identity against stored studentId
    if doc.get("studentId", "").upper() != student_id:
        raise HTTPException(
            status_code=403,
            detail="Access denied. You can only view your own evaluations."
        )

    questions = [QuestionEvaluationDetail(**q) for q in doc.get("questions", [])]
    return EvaluationResponse(
        id=str(doc.get("_id", doc.get("id", ""))),
        studentId=doc.get("studentId", ""),
        studentName=doc.get("studentName", ""),
        studentEmail=doc.get("studentEmail", ""),
        subject=doc.get("subject", ""),
        questionPaperName=doc.get("questionPaperName", ""),
        textbookName=doc.get("textbookName", ""),
        schemeName=doc.get("schemeName", ""),
        answerSheetName=doc.get("answerSheetName", ""),
        totalMarks=doc.get("totalMarks", 0.0),
        maximumMarks=doc.get("maximumMarks", 0.0),
        percentage=doc.get("percentage", 0.0),
        performanceCategory=doc.get("performanceCategory", "Average"),
        strengths=doc.get("strengths", []),
        areasForImprovement=doc.get("areasForImprovement", []),
        personalizedRecommendations=doc.get("personalizedRecommendations", []),
        questions=questions,
        createdAt=doc.get("createdAt", ""),
    )


# ─────────────────────────────────────────────────────────────────────────────
# Fetch all evaluations for the logged-in student  (student: own only)
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/my/all", response_model=List[EvaluationResponse])
async def get_my_evaluations(user: dict = Depends(get_current_user)):
    require_student(user)
    student_id = get_student_id_from_token(user)

    evals_col = get_collection("evaluations")
    # Always filter by the token's student ID — never by a URL parameter
    cursor = evals_col.find({"studentId": student_id})
    docs   = await cursor.to_list(length=50)

    results = []
    for doc in docs:
        questions = [QuestionEvaluationDetail(**q) for q in doc.get("questions", [])]
        results.append(EvaluationResponse(
            id=str(doc.get("_id", doc.get("id", ""))),
            studentId=doc.get("studentId", ""),
            studentName=doc.get("studentName", ""),
            studentEmail=doc.get("studentEmail", ""),
            subject=doc.get("subject", ""),
            questionPaperName=doc.get("questionPaperName", ""),
            textbookName=doc.get("textbookName", ""),
            schemeName=doc.get("schemeName", ""),
            answerSheetName=doc.get("answerSheetName", ""),
            totalMarks=doc.get("totalMarks", 0.0),
            maximumMarks=doc.get("maximumMarks", 0.0),
            percentage=doc.get("percentage", 0.0),
            performanceCategory=doc.get("performanceCategory", "Average"),
            strengths=doc.get("strengths", []),
            areasForImprovement=doc.get("areasForImprovement", []),
            personalizedRecommendations=doc.get("personalizedRecommendations", []),
            questions=questions,
            createdAt=doc.get("createdAt", ""),
        ))
    return results
