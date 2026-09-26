"""
Student routes — dashboard and performance analytics, private to each student.
Student ID is always taken from the verified JWT token, never from the URL or body.
"""
from fastapi import APIRouter, HTTPException, Depends
from ..database.mongodb import get_collection
from .auth import get_current_user
from ..models.schemas import PerformanceThresholds
from ..ai.evaluator import AIEvaluationEngine

router = APIRouter(prefix="/api/student", tags=["Student"])


def require_student(user: dict) -> dict:
    if user.get("role") != "student":
        raise HTTPException(
            status_code=403,
            detail="Access denied. This data is private to each student."
        )
    return user


def get_student_id_from_token(user: dict) -> str:
    sid = user.get("usn") or user.get("studentId") or user.get("sub", "")
    if not sid:
        raise HTTPException(status_code=400, detail="Unable to determine student identity from token.")
    return sid.upper()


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


# ─────────────────────────────────────────────────────────────────────────────
# Student Dashboard
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/dashboard")
async def get_student_dashboard(user: dict = Depends(get_current_user)):
    require_student(user)
    student_id = get_student_id_from_token(user)

    evals_col  = get_collection("evaluations")
    thresholds = await get_current_thresholds()

    # Only this student's own evaluations
    cursor = evals_col.find({"studentId": student_id})
    evals  = await cursor.to_list(length=50)

    total_evals = len(evals)
    if total_evals > 0:
        avg_marks = sum(float(e.get("totalMarks", 0)) for e in evals) / total_evals
        avg_pct   = sum(float(e.get("percentage", 0)) for e in evals) / total_evals
        recent_eval = evals[-1]
        category    = AIEvaluationEngine.categorize_performance(avg_pct, thresholds)
    else:
        avg_marks   = 0.0
        avg_pct     = 0.0
        recent_eval = None
        category    = "No evaluations yet"

    # Aggregate improvement suggestions from own evaluations
    improvement_suggestions = []
    for e in evals:
        improvement_suggestions.extend(e.get("personalizedRecommendations", []))
    improvement_suggestions = list(dict.fromkeys(improvement_suggestions))[:5]

    return {
        "student": {
            "name":       user.get("name", "Student"),
            "usn":        student_id,
            "studentId":  student_id,
            "email":      user.get("email", ""),
            "branch":     user.get("branch", user.get("department", "Computer Science and Engineering")),
            "semester":   user.get("semester", ""),
            "department": user.get("department", user.get("branch", "Computer Science and Engineering")),
        },
        "metrics": {
            "totalEvaluations":  total_evals,
            "averageMarks":      round(avg_marks, 1),
            "averagePercentage": round(avg_pct, 1),
            "performanceCategory": category,
            "thresholds": thresholds.model_dump(),
        },
        "recentEvaluation": {
            "id":         str(recent_eval.get("_id", recent_eval.get("id", ""))) if recent_eval else None,
            "subject":    recent_eval.get("subject")    if recent_eval else None,
            "marks":      f"{recent_eval.get('totalMarks')}/{recent_eval.get('maximumMarks')}" if recent_eval else None,
            "percentage": recent_eval.get("percentage") if recent_eval else None,
            "category":   recent_eval.get("performanceCategory") if recent_eval else None,
            "date":       recent_eval.get("createdAt")  if recent_eval else None,
        },
        "improvementSuggestions": improvement_suggestions,
    }


# ─────────────────────────────────────────────────────────────────────────────
# Student Performance Analytics
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/performance")
async def get_student_performance_analytics(user: dict = Depends(get_current_user)):
    require_student(user)
    student_id = get_student_id_from_token(user)

    evals_col  = get_collection("evaluations")
    thresholds = await get_current_thresholds()

    cursor = evals_col.find({"studentId": student_id})
    evals  = await cursor.to_list(length=50)

    recent_questions = []
    subject_performance = []
    trend = []
    correct_count   = 0
    incorrect_count = 0
    missing_count   = 0

    for i, e in enumerate(evals):
        trend.append({
            "date":       e.get("createdAt", f"Eval {i+1}"),
            "percentage": e.get("percentage", 0),
            "subject":    e.get("subject", "Test"),
        })
        subject_performance.append({
            "subject": e.get("subject", "Subject"),
            "score":   e.get("percentage", 0),
            "marks":   f"{e.get('totalMarks')}/{e.get('maximumMarks')}",
        })

    if evals:
        last = evals[-1]
        for q in last.get("questions", []):
            recent_questions.append({
                "question":     f"Q{q.get('questionNumber')}",
                "teacherMarks": q.get("teacherMarks", 0),
                "maximumMarks": q.get("maximumMarks", 10),
                "relevance":    q.get("relevance", "Relevant"),
            })
            correct_count   += len(q.get("correctPoints", []))
            incorrect_count += len(q.get("incorrectPoints", []))
            missing_count   += len(q.get("missingPoints", []))

    total_evals = len(evals)
    avg_pct = (
        sum(float(e.get("percentage", 0)) for e in evals) / total_evals
        if total_evals > 0 else 0.0
    )

    return {
        "overallPercentage":   round(avg_pct, 1),
        "performanceCategory": AIEvaluationEngine.categorize_performance(avg_pct, thresholds),
        "totalEvaluations":    total_evals,
        "questionsAttempted":  len(recent_questions),
        "questionsWithLowMarks":  sum(1 for q in recent_questions if q["teacherMarks"] < (q["maximumMarks"] * 0.5)),
        "questionsWithHighMarks": sum(1 for q in recent_questions if q["teacherMarks"] >= (q["maximumMarks"] * 0.7)),
        "marksByQuestion":       recent_questions,
        "subjectPerformance":    subject_performance,
        "performanceTrend":      trend,
        "conceptAccuracyRatio": {
            "correctConcepts":   correct_count,
            "incorrectConcepts": incorrect_count,
            "missingConcepts":   missing_count,
        },
    }
