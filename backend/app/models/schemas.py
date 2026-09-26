from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime

# --- Auth Schemas ---
class StudentLoginRequest(BaseModel):
    name: Optional[str] = None
    usn: Optional[str] = None
    email: str
    password: str
    branch: Optional[str] = None
    semester: Optional[str] = None

class TeacherLoginRequest(BaseModel):
    email: str
    password: str

class ForgotPasswordRequest(BaseModel):
    email: str

class ResetPasswordRequest(BaseModel):
    token: str
    newPassword: str
    confirmPassword: str

class UserRegisterRequest(BaseModel):
    name: str
    usn: Optional[str] = None
    email: str
    password: str
    role: str # "student" | "teacher"
    branch: Optional[str] = None
    semester: Optional[str] = None
    department: Optional[str] = "Computer Science and Engineering"

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    usn: Optional[str] = None
    studentId: Optional[str] = None
    branch: Optional[str] = None
    semester: Optional[str] = None
    department: Optional[str] = None
    createdAt: Optional[str] = None
    updatedAt: Optional[str] = None

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class GenericMessageResponse(BaseModel):
    message: str
    success: bool = True

# --- Material Schemas ---
class MaterialCreate(BaseModel):
    subject: str
    title: str
    type: str # "textbook" | "scheme"

class MaterialResponse(BaseModel):
    id: str
    teacherId: str
    teacherName: str
    subject: str
    title: str
    type: str # "textbook" | "scheme"
    fileName: str
    fileUrl: str
    fileSize: int
    uploadedAt: str

# --- Evaluation Schemas ---
class QuestionEvaluationDetail(BaseModel):
    questionNumber: int
    question: str
    maximumMarks: float
    teacherMarks: float
    studentAnswer: str
    relevance: str # "Relevant" | "Partially Relevant" | "Irrelevant"
    status: Optional[str] = "Partially Correct" # "Correct" | "Partially Correct" | "Needs Verification"
    mistake: Optional[str] = None
    whyWrong: Optional[str] = None
    concept: Optional[str] = None
    missingAspects: Optional[str] = None
    improvement: Optional[str] = None
    correctPoints: List[str] = []
    incorrectPoints: List[str] = []
    missingPoints: List[str] = []
    irrelevantContent: Optional[str] = None
    reasonForLowMarks: str = ""
    improvementSuggestions: List[str] = []
    betterAnswerStructure: str = ""
    isLongWrongAnswer: bool = False
    longWrongAnswerExplanation: Optional[str] = None

class EvaluationResponse(BaseModel):
    id: str
    studentId: str
    studentName: str
    studentEmail: str
    subject: str
    questionPaperName: str
    textbookName: str
    schemeName: str
    answerSheetName: str
    totalMarks: float
    maximumMarks: float
    percentage: float
    performanceCategory: str # "Above Average" | "Average" | "Below Average" | "Poor"
    strengths: List[str]
    areasForImprovement: List[str]
    personalizedRecommendations: List[str]
    questions: List[QuestionEvaluationDetail]
    createdAt: str

# --- Chatbot Schemas ---
class ChatMessage(BaseModel):
    role: str # "user" | "assistant"
    content: str
    timestamp: Optional[str] = None

class ChatRequest(BaseModel):
    evaluationId: str
    message: str

class ChatResponse(BaseModel):
    role: str = "assistant"
    content: str
    evaluationId: str
    timestamp: str

# --- Teacher Settings & Analytics ---
class PerformanceThresholds(BaseModel):
    aboveAverage: float = 75.0 # >= 75%
    average: float = 60.0      # 60 - 74%
    belowAverage: float = 40.0 # 40 - 59%
    poor: float = 40.0         # < 40%

class TeacherDashboardMetrics(BaseModel):
    totalStudents: int
    studentsAboveAverage: int
    studentsAverage: int
    studentsBelowAverage: int
    studentsPoor: int
    totalEvaluations: int
    uploadedMaterialsCount: int
    averageClassPercentage: float
    performanceDistribution: Dict[str, int]
    thresholds: PerformanceThresholds

class StudentPerformanceSummary(BaseModel):
    studentId: str
    studentName: str
    studentEmail: str
    totalEvaluations: int
    averageMarks: float
    averagePercentage: float
    category: str
    recentSubject: Optional[str] = None
    recentMarks: Optional[str] = None
    recentDate: Optional[str] = None
