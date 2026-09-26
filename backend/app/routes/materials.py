import os
import shutil
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.responses import FileResponse
from bson import ObjectId
from ..database.mongodb import get_collection
from ..models.schemas import MaterialResponse
from .auth import get_current_user
from ..services.document_processor import DocumentProcessor

router = APIRouter(prefix="/api/materials", tags=["Materials"])

UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../uploads/materials"))
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/upload", response_model=MaterialResponse)
async def upload_material(
    subject: str = Form(...),
    title: str = Form(...),
    material_type: str = Form(..., alias="type"), # "textbook" | "scheme"
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user)
):
    if user.get("role") != "teacher":
        raise HTTPException(status_code=403, detail="Only faculty/teachers can upload reference learning materials.")

    ext = os.path.splitext(file.filename)[1].lower()
    allowed_exts = [".pdf", ".docx", ".doc", ".xlsx", ".xls"]
    if ext not in allowed_exts:
        raise HTTPException(status_code=400, detail=f"Unsupported file format '{ext}'. Allowed: {', '.join(allowed_exts)}")

    timestamp = int(datetime.utcnow().timestamp())
    safe_filename = f"{timestamp}_{file.filename.replace(' ', '_')}"
    file_path = os.path.join(UPLOAD_DIR, safe_filename)

    # Save file
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    file_size = os.path.getsize(file_path)

    # Extract text content for preview and RAG
    extracted_text = DocumentProcessor.extract_text(file_path)

    materials_col = get_collection("materials")
    material_doc = {
        "teacherId": user["id"],
        "teacherName": user.get("name", "Faculty Member"),
        "subject": subject.strip(),
        "title": title.strip(),
        "type": material_type.strip().lower(),
        "fileName": file.filename,
        "savedFileName": safe_filename,
        "filePath": file_path,
        "fileSize": file_size,
        "extractedText": extracted_text[:10000], # store text preview
        "uploadedAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M")
    }

    res = await materials_col.insert_one(material_doc)
    doc_id = str(res.inserted_id)

    return MaterialResponse(
        id=doc_id,
        teacherId=material_doc["teacherId"],
        teacherName=material_doc["teacherName"],
        subject=material_doc["subject"],
        title=material_doc["title"],
        type=material_doc["type"],
        fileName=material_doc["fileName"],
        fileUrl=f"/api/materials/{doc_id}/download",
        fileSize=material_doc["fileSize"],
        uploadedAt=material_doc["uploadedAt"]
    )

@router.get("", response_model=List[MaterialResponse])
async def list_materials(
    material_type: Optional[str] = None,
    subject: Optional[str] = None
):
    materials_col = get_collection("materials")
    query = {}
    if material_type:
        query["type"] = material_type.lower()
    if subject:
        query["subject"] = subject

    cursor = materials_col.find(query)
    docs = await cursor.to_list(length=100)

    result = []
    for d in docs:
        doc_id = str(d.get("_id", d.get("id", "")))
        result.append(MaterialResponse(
            id=doc_id,
            teacherId=d.get("teacherId", ""),
            teacherName=d.get("teacherName", "Faculty"),
            subject=d.get("subject", ""),
            title=d.get("title", ""),
            type=d.get("type", "textbook"),
            fileName=d.get("fileName", ""),
            fileUrl=f"/api/materials/{doc_id}/download",
            fileSize=d.get("fileSize", 0),
            uploadedAt=d.get("uploadedAt", "")
        ))
    return result

@router.get("/{material_id}/download")
async def download_material(material_id: str):
    materials_col = get_collection("materials")
    try:
        query = {"$or": [{"_id": material_id}, {"_id": ObjectId(material_id)}]}
    except Exception:
        query = {"_id": material_id}

    mat = await materials_col.find_one(query)
    if not mat:
        raise HTTPException(status_code=404, detail="Material not found")

    file_path = mat.get("filePath")
    if not file_path or not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Physical file not found on server")

    return FileResponse(file_path, filename=mat.get("fileName", "material.pdf"))

@router.get("/{material_id}/preview")
async def preview_material(material_id: str):
    materials_col = get_collection("materials")
    try:
        query = {"$or": [{"_id": material_id}, {"_id": ObjectId(material_id)}]}
    except Exception:
        query = {"_id": material_id}

    mat = await materials_col.find_one(query)
    if not mat:
        raise HTTPException(status_code=404, detail="Material not found")

    return {
        "id": material_id,
        "title": mat.get("title"),
        "subject": mat.get("subject"),
        "fileName": mat.get("fileName"),
        "type": mat.get("type"),
        "previewText": mat.get("extractedText", "No preview text available")[:3000]
    }

@router.delete("/{material_id}")
async def delete_material(material_id: str, user: dict = Depends(get_current_user)):
    if user.get("role") != "teacher":
        raise HTTPException(status_code=403, detail="Only teachers can delete materials.")

    materials_col = get_collection("materials")
    try:
        query = {"$or": [{"_id": material_id}, {"_id": ObjectId(material_id)}]}
    except Exception:
        query = {"_id": material_id}

    mat = await materials_col.find_one(query)
    if not mat:
        raise HTTPException(status_code=404, detail="Material not found")

    file_path = mat.get("filePath")
    if file_path and os.path.exists(file_path):
        try:
            os.remove(file_path)
        except Exception:
            pass

    await materials_col.delete_one(query)
    return {"message": "Material deleted successfully"}
