"""
Chat routes — private to each student.

Every endpoint verifies the authenticated user from the JWT token and ensures
they can only access chat history for their own evaluations.
Teachers are blocked from all chat endpoints.
"""
from datetime import datetime
from typing import List
from fastapi import APIRouter, HTTPException, Depends
from bson import ObjectId
from ..database.mongodb import get_collection
from ..models.schemas import ChatRequest, ChatResponse, ChatMessage
from .auth import get_current_user
from ..ai.chatbot import AIChatbot

router = APIRouter(prefix="/api/chat", tags=["AI Chatbot"])


def require_student(user: dict) -> dict:
    if user.get("role") != "student":
        raise HTTPException(
            status_code=403,
            detail="Access denied. AI chat history is private to each student."
        )
    return user


def get_student_id_from_token(user: dict) -> str:
    sid = user.get("usn") or user.get("studentId") or user.get("sub", "")
    if not sid:
        raise HTTPException(status_code=400, detail="Unable to determine student identity from token.")
    return sid.upper()


async def _get_evaluation_owned_by_student(evaluation_id: str, student_id: str) -> dict:
    """Load an evaluation and confirm it belongs to the requesting student."""
    evals_col = get_collection("evaluations")
    try:
        query = {"$or": [{"_id": evaluation_id}, {"_id": ObjectId(evaluation_id)}]}
    except Exception:
        query = {"_id": evaluation_id}

    evaluation = await evals_col.find_one(query)
    if not evaluation:
        raise HTTPException(status_code=404, detail="Referenced evaluation was not found.")

    # Ownership check
    if evaluation.get("studentId", "").upper() != student_id:
        raise HTTPException(
            status_code=403,
            detail="Access denied. You can only chat about your own evaluations."
        )
    return evaluation


# ─────────────────────────────────────────────────────────────────────────────
# Send a chat message
# ─────────────────────────────────────────────────────────────────────────────

@router.post("", response_model=ChatResponse)
async def chat_with_evaluation_ai(
    req: ChatRequest,
    user: dict = Depends(get_current_user)
):
    require_student(user)
    student_id = get_student_id_from_token(user)

    evaluation = await _get_evaluation_owned_by_student(req.evaluationId, student_id)

    chat_col = get_collection("chatHistory")
    chat_doc = await chat_col.find_one({
        "evaluationId": req.evaluationId,
        "studentId": student_id,
    })

    history = chat_doc.get("messages", []) if chat_doc else []

    now_iso     = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
    ai_reply    = await AIChatbot.answer_query(req.message, evaluation, history)

    user_entry  = {"role": "user",      "content": req.message, "timestamp": now_iso}
    bot_entry   = {"role": "assistant", "content": ai_reply,    "timestamp": now_iso}
    new_messages = history + [user_entry, bot_entry]

    if not chat_doc:
        await chat_col.insert_one({
            "studentId":    student_id,
            "evaluationId": req.evaluationId,
            "messages":     new_messages,
            "createdAt":    now_iso,
            "updatedAt":    now_iso,
        })
    else:
        await chat_col.update_one(
            {"_id": chat_doc["_id"]},
            {"$set": {"messages": new_messages, "updatedAt": now_iso}},
        )

    return ChatResponse(
        role="assistant",
        content=ai_reply,
        evaluationId=req.evaluationId,
        timestamp=now_iso,
    )


# ─────────────────────────────────────────────────────────────────────────────
# Retrieve chat history  (student: own only)
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/{evaluation_id}", response_model=List[ChatMessage])
async def get_chat_history(
    evaluation_id: str,
    user: dict = Depends(get_current_user)
):
    require_student(user)
    student_id = get_student_id_from_token(user)

    # Confirm the evaluation belongs to this student before returning history
    await _get_evaluation_owned_by_student(evaluation_id, student_id)

    chat_col = get_collection("chatHistory")
    chat_doc = await chat_col.find_one({
        "evaluationId": evaluation_id,
        "studentId": student_id,
    })
    if not chat_doc:
        return []
    return [ChatMessage(**m) for m in chat_doc.get("messages", [])]
