"""
Teacher routes — RESOURCE UPLOAD ONLY.

Teachers can:
  - Upload / replace Test-1 question paper, answer scheme, C textbook
  - View resource upload status
  - Manage their own profile

Teachers CANNOT access any student-specific data.
All student evaluations, submissions, OCR text, and AI chats are private to each student.
"""
import os
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from ..database.mongodb import get_collection
from .auth import get_current_user
from datetime import datetime

router = APIRouter(prefix="/api/teacher", tags=["Teacher Resources"])

UPLOAD_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "../../../uploads/resources")
)
os.makedirs(UPLOAD_DIR, exist_ok=True)


def require_teacher(user: dict) -> dict:
    """Raise 403 if the authenticated user is not a teacher."""
    if user.get("role") != "teacher":
        raise HTTPException(
            status_code=403,
            detail="Access denied. Only teachers can perform this action.",
        )
    return user


# ─────────────────────────────────────────────────────────────────────────────
# Resource Status
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/resources/status")
async def get_resource_status(user: dict = Depends(get_current_user)):
    """Return upload status of Test-1 resources. Available to both roles."""
    resources_col = get_collection("resources")
    test_filter = {"$in": ["test1", "test-1", "Test-1", "Test 1"]}

    qp = await resources_col.find_one({"type": {"$in": ["question_paper", "questionPaper"]}, "test": test_filter})
    sc = await resources_col.find_one({"type": {"$in": ["answer_scheme", "answerScheme"]}, "test": test_filter})
    tb = await resources_col.find_one({"type": {"$in": ["textbook", "reference_textbook"]}, "test": test_filter})

    def format_item(doc: dict | None, res_type: str) -> dict:
        is_up = bool(doc and os.path.exists(doc.get("path", "")))
        return {
            "uploaded": is_up,
            "filename": doc.get("originalName", "") if is_up else None,
            "originalName": doc.get("originalName", "") if is_up else None,
            "uploadedAt": doc.get("uploadedAt", "") if is_up else None,
            "viewUrl": f"/api/tests/test-1/resources/{res_type}/view" if is_up else None,
            "downloadUrl": f"/api/tests/test-1/resources/{res_type}/download" if is_up else None,
        }

    return {
        "questionPaper": format_item(qp, "question_paper"),
        "answerScheme":  format_item(sc, "answer_scheme"),
        "textbook":      format_item(tb, "textbook"),
    }


# ─────────────────────────────────────────────────────────────────────────────
# Upload / Replace Resources  (teacher only)
# ─────────────────────────────────────────────────────────────────────────────

async def _save_resource(file: UploadFile, resource_type: str) -> dict:
    """Save an uploaded file to disk and return metadata."""
    timestamp = int(datetime.utcnow().timestamp())
    safe_name = f"{timestamp}_{resource_type}_{file.filename.replace(' ', '_')}"
    dest = os.path.join(UPLOAD_DIR, safe_name)
    content = await file.read()
    with open(dest, "wb") as f:
        f.write(content)
    return {
        "type": resource_type,
        "test": "test1",
        "testId": "test-1",
        "originalName": file.filename,
        "storedName": safe_name,
        "path": dest,
        "uploadedAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M"),
    }


@router.post("/resources/question-paper")
async def upload_question_paper(
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user),
):
    require_teacher(user)
    allowed = (".pdf", ".doc", ".docx")
    if not file.filename.lower().endswith(allowed):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted for the question paper.")

    metadata = await _save_resource(file, "question_paper")
    metadata["uploadedBy"] = user.get("email", "")

    resources_col = get_collection("resources")
    await resources_col.replace_one(
        {"type": "question_paper", "test": "test1"},
        metadata,
        upsert=True,
    )
    return {
        "message": "Question paper uploaded successfully.",
        "filename": file.filename,
        "uploadedAt": metadata["uploadedAt"],
    }


@router.post("/resources/answer-scheme")
async def upload_answer_scheme(
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user),
):
    require_teacher(user)
    allowed = (".pdf", ".doc", ".docx")
    if not any(file.filename.lower().endswith(ext) for ext in allowed):
        raise HTTPException(status_code=400, detail="Only PDF or Word documents are accepted for the answer scheme.")

    metadata = await _save_resource(file, "answer_scheme")
    metadata["uploadedBy"] = user.get("email", "")

    resources_col = get_collection("resources")
    await resources_col.replace_one(
        {"type": "answer_scheme", "test": "test1"},
        metadata,
        upsert=True,
    )
    return {
        "message": "Answer scheme uploaded successfully.",
        "filename": file.filename,
        "uploadedAt": metadata["uploadedAt"],
    }


@router.post("/resources/textbook")
async def upload_textbook(
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user),
):
    require_teacher(user)
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted for the textbook.")

    metadata = await _save_resource(file, "textbook")
    metadata["uploadedBy"] = user.get("email", "")

    resources_col = get_collection("resources")
    await resources_col.replace_one(
        {"type": "textbook", "test": "test1"},
        metadata,
        upsert=True,
    )
    return {
        "message": "Textbook uploaded successfully.",
        "filename": file.filename,
        "uploadedAt": metadata["uploadedAt"],
    }
