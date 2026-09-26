"""
Test-1 Resources router for Structured Programming in C.
Provides normalized access to Test-1 resources (Question Paper, Answer Scheme, Textbook)
for both students and teachers, with view and download endpoints.
"""
import os
import mimetypes
from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import FileResponse
from ..database.mongodb import get_collection
from .auth import get_current_user

router = APIRouter(prefix="/api/tests", tags=["Tests & Resources"])

UPLOAD_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "../../../uploads/resources")
)


def _get_mime_type(file_path: str) -> str:
    ext = os.path.splitext(file_path)[1].lower()
    if ext == ".pdf":
        return "application/pdf"
    elif ext in [".doc", ".docx"]:
        return "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    elif ext in [".xls", ".xlsx"]:
        return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    mime, _ = mimetypes.guess_type(file_path)
    return mime or "application/octet-stream"


@router.get("/test-1/resources")
async def get_test1_resources(user: dict = Depends(get_current_user)):
    """
    Get Test-1 resource metadata for Structured Programming in C.
    Normalizes test identifiers (test1, test-1, Test-1, Test 1) to guarantee consistent lookup.
    """
    resources_col = get_collection("resources")
    test_filter = {"$in": ["test1", "test-1", "Test-1", "Test 1"]}

    qp = await resources_col.find_one({"type": {"$in": ["question_paper", "questionPaper"]}, "test": test_filter})
    sc = await resources_col.find_one({"type": {"$in": ["answer_scheme", "answerScheme"]}, "test": test_filter})
    tb = await resources_col.find_one({"type": {"$in": ["textbook", "reference_textbook"]}, "test": test_filter})

    def format_res(doc: dict | None, res_type: str) -> dict:
        if not doc or not os.path.exists(doc.get("path", "")):
            return {
                "uploaded": False,
                "filename": None,
                "originalName": None,
                "uploadedAt": None,
                "viewUrl": None,
                "downloadUrl": None,
            }
        return {
            "uploaded": True,
            "filename": doc.get("originalName", os.path.basename(doc.get("path", ""))),
            "originalName": doc.get("originalName", os.path.basename(doc.get("path", ""))),
            "uploadedAt": doc.get("uploadedAt", ""),
            "uploadedBy": doc.get("uploadedBy", ""),
            "viewUrl": f"/api/tests/test-1/resources/{res_type}/view",
            "downloadUrl": f"/api/tests/test-1/resources/{res_type}/download",
        }

    return {
        "testId": "test-1",
        "subject": "Structured Programming in C",
        "questionPaper": format_res(qp, "question_paper"),
        "answerScheme":  format_res(sc, "answer_scheme"),
        "textbook":      format_res(tb, "textbook"),
    }


@router.get("/test-1/resources/{resource_type}/view")
async def view_test1_resource(resource_type: str, user: dict = Depends(get_current_user)):
    """View uploaded resource inline in browser (e.g. PDF viewer)."""
    type_map = {
        "question_paper": ["question_paper", "questionPaper"],
        "answer_scheme":  ["answer_scheme", "answerScheme"],
        "textbook":       ["textbook", "reference_textbook"],
    }
    allowed_types = type_map.get(resource_type, [resource_type])

    resources_col = get_collection("resources")
    test_filter = {"$in": ["test1", "test-1", "Test-1", "Test 1"]}
    doc = await resources_col.find_one({"type": {"$in": allowed_types}, "test": test_filter})

    if not doc or not os.path.exists(doc.get("path", "")):
        raise HTTPException(status_code=404, detail="Requested resource file not found.")

    file_path = doc["path"]
    orig_name = doc.get("originalName", os.path.basename(file_path))
    media_type = _get_mime_type(file_path)

    return FileResponse(
        path=file_path,
        media_type=media_type,
        headers={"Content-Disposition": f'inline; filename="{orig_name}"'}
    )


@router.get("/test-1/resources/{resource_type}/download")
async def download_test1_resource(resource_type: str, user: dict = Depends(get_current_user)):
    """Download uploaded resource file."""
    type_map = {
        "question_paper": ["question_paper", "questionPaper"],
        "answer_scheme":  ["answer_scheme", "answerScheme"],
        "textbook":       ["textbook", "reference_textbook"],
    }
    allowed_types = type_map.get(resource_type, [resource_type])

    resources_col = get_collection("resources")
    test_filter = {"$in": ["test1", "test-1", "Test-1", "Test 1"]}
    doc = await resources_col.find_one({"type": {"$in": allowed_types}, "test": test_filter})

    if not doc or not os.path.exists(doc.get("path", "")):
        raise HTTPException(status_code=404, detail="Requested resource file not found.")

    file_path = doc["path"]
    orig_name = doc.get("originalName", os.path.basename(file_path))

    return FileResponse(
        path=file_path,
        filename=orig_name
    )
