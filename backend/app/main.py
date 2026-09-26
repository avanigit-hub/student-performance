import os
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .database.mongodb import init_db, close_db
from .routes import auth, materials, evaluation, chat, teacher, student, tests

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("main")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Initializing database connection...")
    await init_db()
    yield
    # Shutdown
    logger.info("Closing database connection...")
    await close_db()

app = FastAPI(
    title="AI-Based Student Performance Prediction and Personalized Feedback System",
    description="Full-stack AI academic evaluation and personalized feedback system with RAG pipeline and LLM guidance.",
    version="1.0.0",
    lifespan=lifespan
)

# Configure CORS
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "*"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount uploads directory
uploads_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../uploads"))
os.makedirs(uploads_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")

# Include routers
app.include_router(auth.router)
app.include_router(materials.router)
app.include_router(evaluation.router)
app.include_router(chat.router)
app.include_router(teacher.router)
app.include_router(student.router)
app.include_router(tests.router)

@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "AI-Based Student Performance Prediction System API",
        "version": "1.0.0"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host="127.0.0.1", port=8000, reload=True)
