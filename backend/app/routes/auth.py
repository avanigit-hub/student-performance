import os
import re
import secrets
import hashlib
import smtplib
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends, status, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import jwt
import bcrypt as _bcrypt
from ..database.mongodb import get_collection
from ..models.schemas import (
    StudentLoginRequest,
    TeacherLoginRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserResponse,
    GenericMessageResponse
)

logger = logging.getLogger("auth")
router = APIRouter(prefix="/api/auth", tags=["Authentication"])

SECRET_KEY = os.getenv("JWT_SECRET", "super-secret-sit-ai-academic-key-2026")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7 # 7 days
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")

# SMTP Configuration
SMTP_HOST = os.getenv("SMTP_HOST", "")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
EMAIL_FROM = os.getenv("EMAIL_FROM", "no-reply@sit.ac.in")

security = HTTPBearer(auto_error=False)

# Branch mapping for USN decoding
BRANCH_MAP = {
    "CS": "Computer Science and Engineering",
    "IS": "Information Science and Engineering",
    "EC": "Electronics and Communication Engineering",
    "EE": "Electrical and Electronics Engineering",
    "ME": "Mechanical Engineering",
    "CV": "Civil Engineering",
    "AI": "Artificial Intelligence and Machine Learning",
    "CD": "Computer Science and Design",
    "BT": "Biotechnology",
    "CH": "Chemical Engineering",
    "ET": "Electronics and Telecommunication Engineering",
    "IM": "Industrial Engineering and Management",
}

USN_PATTERN = re.compile(r'^[14][sS][iI]\d{2}[a-zA-Z]{2,3}\d{3}$')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        plain_bytes = plain_password.encode("utf-8")
        hashed_bytes = hashed_password.encode("utf-8") if isinstance(hashed_password, str) else hashed_password
        return _bcrypt.checkpw(plain_bytes, hashed_bytes)
    except Exception:
        return False

def get_password_hash(password: str) -> str:
    salt = _bcrypt.gensalt()
    return _bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def derive_branch_from_usn(usn: str) -> str:
    """Extracts branch from USN, e.g. 1SI23CS026 -> Computer Science and Engineering"""
    clean = usn.strip().upper()
    match = re.match(r'^[14]SI\d{2}([A-Z]{2,3})\d{3}$', clean)
    if match:
        code = match.group(1)
        return BRANCH_MAP.get(code, "Computer Science and Engineering")
    return "Computer Science and Engineering"

def derive_semester_from_usn(usn: str) -> str:
    """Derives current semester based on batch year in USN (e.g. 23 -> V)."""
    clean = usn.strip().upper()
    match = re.match(r'^[14]SI(\d{2})[A-Z]{2,3}\d{3}$', clean)
    if match:
        year_str = match.group(1)
        year_map = {
            "23": "V",
            "22": "VII",
            "24": "III",
            "25": "I",
            "21": "VIII"
        }
        return year_map.get(year_str, "V")
    return "V"

def validate_usn_format(usn: str) -> str:
    """Validates USN against SIT/VTU format and returns normalized uppercase USN."""
    if not usn or not isinstance(usn, str):
        raise HTTPException(
            status_code=400,
            detail="USN is required. Please provide a valid USN (e.g., 1SI23CS026 or 4SI23CS026)."
        )
    clean_usn = usn.strip().upper()
    if not USN_PATTERN.match(clean_usn):
        raise HTTPException(
            status_code=400,
            detail="Invalid USN format. Valid format examples: 1SI23CS026, 4SI23CS026 (both uppercase and lowercase accepted)."
        )
    return clean_usn

def validate_student_email(email: str) -> str:
    if not email or not isinstance(email, str):
        raise HTTPException(
            status_code=400,
            detail="Student email is required."
        )
    clean_email = email.strip().lower()
    if not clean_email.endswith("@sit.ac.in"):
        raise HTTPException(
            status_code=400,
            detail="Invalid email domain! Student email MUST end with @sit.ac.in (Gmail or other domains are strictly prohibited)."
        )
    return clean_email

def validate_teacher_email(email: str) -> str:
    clean_email = email.strip().lower()
    if not clean_email.endswith("@sit.ac.in"):
        raise HTTPException(
            status_code=400,
            detail="Invalid email domain! Teacher email MUST end with @sit.ac.in."
        )
    local_part = clean_email.split("@")[0]
    if not local_part or len(local_part) < 2:
        raise HTTPException(
            status_code=400,
            detail="Teacher email must have a valid faculty name prefix before @sit.ac.in."
        )
    if local_part.startswith("1si") or local_part.startswith("4si"):
        raise HTTPException(
            status_code=400,
            detail="Teacher email must NOT follow the student ID format (cannot start with 1si or 4si)."
        )
    return local_part

async def send_reset_email(to_email: str, reset_link: str):
    """Sends password reset email via SMTP if configured, or logs it cleanly."""
    if SMTP_HOST and SMTP_USER and SMTP_PASSWORD:
        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = "SIT Portal - Password Reset Request"
            msg["From"] = EMAIL_FROM
            msg["To"] = to_email

            text_content = f"""Hello,

We received a request to reset your SIT Portal password.
Please click the link below to set a new password:

{reset_link}

This link is valid for 15 minutes and can only be used once.
If you did not request this, please ignore this email.

Best regards,
Siddaganga Institute of Technology, Tumkur
"""

            html_content = f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; }}
    .container {{ max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }}
    .header {{ background: linear-gradient(135deg, #991b1b, #7f1d1d); padding: 24px; text-align: center; color: #ffffff; }}
    .header h2 {{ margin: 0; font-size: 20px; font-weight: 700; }}
    .content {{ padding: 32px 24px; color: #334155; line-height: 1.6; }}
    .btn {{ display: inline-block; background-color: #b91c1c; color: #ffffff !important; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-weight: 600; font-size: 14px; margin: 20px 0; }}
    .footer {{ background: #f1f5f9; padding: 16px; text-align: center; font-size: 12px; color: #64748b; }}
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>Siddaganga Institute of Technology</h2>
      <p style="margin:4px 0 0; font-size:12px; opacity:0.9;">Student Portal Password Reset</p>
    </div>
    <div class="content">
      <p>Hello,</p>
      <p>We received a request to reset the password for your official SIT student account (<strong>{to_email}</strong>).</p>
      <div style="text-align:center;">
        <a href="{reset_link}" class="btn">Reset Your Password</a>
      </div>
      <p style="font-size:13px; color:#64748b;">Or copy and paste this link into your browser:<br><span style="word-break:break-all; color:#b91c1c;">{reset_link}</span></p>
      <p style="font-size:12px; color:#94a3b8; margin-top:24px;">Note: This link will expire in 15 minutes and can only be used once.</p>
    </div>
    <div class="footer">
      Siddaganga Institute of Technology, Tumkur &bull; Academic Portal
    </div>
  </div>
</body>
</html>"""

            msg.attach(MIMEText(text_content, "plain"))
            msg.attach(MIMEText(html_content, "html"))

            server = smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10)
            server.starttls()
            server.login(SMTP_USER, SMTP_PASSWORD)
            server.sendmail(EMAIL_FROM, to_email, msg.as_string())
            server.quit()
            logger.info(f"Password reset email sent successfully to {to_email}")
        except Exception as e:
            logger.error(f"Failed to send password reset email via SMTP: {e}")
    else:
        logger.info(f"[DEV NOTIFICATION] Password reset link for {to_email}: {reset_link}")

async def get_current_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> dict:
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials not provided",
            headers={"WWW-Authenticate": "Bearer"}
        )
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        role: str = payload.get("role")
        if email is None:
            raise HTTPException(status_code=401, detail="Invalid token payload")
        
        users_col = get_collection("users")
        user = await users_col.find_one({"email": email})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["id"] = str(user.get("_id", ""))
        return user
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Could not validate credentials")

# ── Student Registration ───────────────────────────────────────────────────────
@router.post("/student/register", response_model=TokenResponse)
async def student_register(req: StudentLoginRequest):
    email_clean = validate_student_email(req.email)
    if req.usn and req.usn.strip():
        usn_clean = validate_usn_format(req.usn)
    else:
        local_part = email_clean.split("@")[0]
        usn_clean = validate_usn_format(local_part)

    if not req.password or len(req.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")

    # Use student-supplied branch and semester; fall back to USN-derived only if absent
    branch = (req.branch.strip() if req.branch and req.branch.strip() else None) or derive_branch_from_usn(usn_clean)
    semester = (req.semester.strip() if req.semester and req.semester.strip() else None) or derive_semester_from_usn(usn_clean)
    users_col = get_collection("users")

    if await users_col.find_one({"email": email_clean}):
        raise HTTPException(status_code=409, detail="An account with this email already exists. Please login instead.")
    if await users_col.find_one({"usn": usn_clean, "role": "student"}):
        raise HTTPException(status_code=409, detail="This USN is already registered. Please login instead.")

    student_name = req.name.strip() if (req.name and req.name.strip()) else f"Student {usn_clean}"
    now_iso = datetime.utcnow().isoformat()
    new_user = {
        "name": student_name, "usn": usn_clean, "studentId": usn_clean,
        "email": email_clean, "branch": branch, "semester": semester, "department": branch,
        "passwordHash": get_password_hash(req.password), "role": "student",
        "createdAt": now_iso, "updatedAt": now_iso,
    }
    res = await users_col.insert_one(new_user)
    uid = str(res.inserted_id)
    token = create_access_token({"sub": email_clean, "role": "student", "studentId": usn_clean, "usn": usn_clean})
    return TokenResponse(
        access_token=token,
        user=UserResponse(id=uid, name=student_name, email=email_clean, role="student",
                          usn=usn_clean, studentId=usn_clean, branch=branch, semester=semester,
                          department=branch, createdAt=now_iso, updatedAt=now_iso)
    )


# ── Teacher Registration ───────────────────────────────────────────────────────
@router.post("/teacher/register", response_model=TokenResponse)
async def teacher_register(req: TeacherLoginRequest):
    validate_teacher_email(req.email)
    clean_email = req.email.strip().lower()
    if not req.password or len(req.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")

    users_col = get_collection("users")
    if await users_col.find_one({"email": clean_email}):
        raise HTTPException(status_code=409, detail="An account with this email already exists. Please login instead.")

    faculty_name = clean_email.split("@")[0]
    teacher_name = getattr(req, "name", None)
    teacher_name = teacher_name.strip() if teacher_name and teacher_name.strip() else f"Prof. {faculty_name.capitalize()}"
    now_iso = datetime.utcnow().isoformat()
    new_user = {
        "name": teacher_name, "email": clean_email,
        "passwordHash": get_password_hash(req.password), "role": "teacher",
        "department": "Computer Science and Engineering",
        "createdAt": now_iso, "updatedAt": now_iso,
    }
    res = await users_col.insert_one(new_user)
    uid = str(res.inserted_id)
    token = create_access_token({"sub": clean_email, "role": "teacher"})
    return TokenResponse(
        access_token=token,
        user=UserResponse(id=uid, name=teacher_name, email=clean_email, role="teacher",
                          department="Computer Science and Engineering", createdAt=now_iso, updatedAt=now_iso)
    )


# ── Student Login ──────────────────────────────────────────────────────────────
@router.post("/student/login", response_model=TokenResponse)
@router.post("/login", response_model=TokenResponse)
async def student_login(req: StudentLoginRequest):
    email_clean = validate_student_email(req.email)
    if req.usn and req.usn.strip():
        usn_clean = validate_usn_format(req.usn)
    else:
        local_part = email_clean.split("@")[0]
        usn_clean = validate_usn_format(local_part)

    branch = derive_branch_from_usn(usn_clean)
    semester = derive_semester_from_usn(usn_clean)
    users_col = get_collection("users")

    user = await users_col.find_one({
        "role": "student",
        "$or": [{"usn": usn_clean}, {"email": email_clean}]
    })
    if not user:
        raise HTTPException(status_code=401, detail="No account found with this email/USN. Please create an account first.")
    if not verify_password(req.password, user.get("passwordHash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    user["id"] = str(user.get("_id", user.get("id", "")))
    token = create_access_token({
        "sub": user["email"], "role": "student",
        "studentId": user.get("usn", usn_clean), "usn": user.get("usn", usn_clean)
    })
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user["id"], name=user["name"], email=user["email"], role="student",
            usn=user.get("usn", usn_clean), studentId=user.get("usn", usn_clean),
            branch=user.get("branch", branch), semester=user.get("semester", semester),
            department=user.get("department", branch),
            createdAt=user.get("createdAt"), updatedAt=user.get("updatedAt")
        )
    )


# ── Teacher Login ──────────────────────────────────────────────────────────────
@router.post("/teacher/login", response_model=TokenResponse)
async def teacher_login(req: TeacherLoginRequest):
    validate_teacher_email(req.email)
    clean_email = req.email.strip().lower()
    users_col = get_collection("users")
    user = await users_col.find_one({"email": clean_email, "role": "teacher"})

    if not user:
        raise HTTPException(status_code=401, detail="No teacher account found with this email. Please create an account first.")
    if not verify_password(req.password, user.get("passwordHash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    user["id"] = str(user.get("_id", user.get("id", "")))
    token = create_access_token({"sub": user["email"], "role": "teacher"})
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user["id"], name=user["name"], email=user["email"], role="teacher",
            department=user.get("department", "Computer Science and Engineering"),
            createdAt=user.get("createdAt"), updatedAt=user.get("updatedAt")
        )
    )

# ── Forgot Password ───────────────────────────────────────────────────────────
@router.post("/forgot-password", response_model=GenericMessageResponse)
async def forgot_password(req: ForgotPasswordRequest, background_tasks: BackgroundTasks):
    clean_email = req.email.strip().lower()
    
    # Generic safe response message to prevent account enumeration
    safe_response = GenericMessageResponse(
        message="If an account exists for this email, a password reset link has been sent.",
        success=True
    )

    if not clean_email.endswith("@sit.ac.in"):
        # For SIT domain compliance
        return safe_response

    users_col = get_collection("users")
    user = await users_col.find_one({"email": clean_email})

    if user:
        # Generate cryptographically secure token
        raw_token = secrets.token_urlsafe(32)
        token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
        expires_at = datetime.utcnow() + timedelta(minutes=15)

        await users_col.update_one(
            {"_id": user["_id"]},
            {
                "$set": {
                    "resetTokenHash": token_hash,
                    "resetTokenExpires": expires_at.isoformat(),
                    "resetTokenUsed": False,
                    "updatedAt": datetime.utcnow().isoformat()
                }
            }
        )

        reset_link = f"{FRONTEND_URL}/?resetToken={raw_token}"
        background_tasks.add_task(send_reset_email, clean_email, reset_link)

    return safe_response

# ── Reset Password ────────────────────────────────────────────────────────────
@router.post("/reset-password", response_model=GenericMessageResponse)
async def reset_password(req: ResetPasswordRequest):
    if not req.token or not req.token.strip():
        raise HTTPException(status_code=400, detail="Invalid reset link.")

    if req.newPassword != req.confirmPassword:
        raise HTTPException(status_code=400, detail="Passwords do not match.")

    if len(req.newPassword) < 6:
        raise HTTPException(
            status_code=400,
            detail="Password does not satisfy security requirements. It must be at least 6 characters."
        )

    token_hash = hashlib.sha256(req.token.strip().encode("utf-8")).hexdigest()
    users_col = get_collection("users")

    user = await users_col.find_one({
        "resetTokenHash": token_hash,
        "resetTokenUsed": False
    })

    if not user:
        raise HTTPException(status_code=400, detail="Invalid reset link.")

    # Check expiration
    expires_str = user.get("resetTokenExpires")
    if not expires_str:
        raise HTTPException(status_code=400, detail="Invalid reset link.")

    try:
        expires_dt = datetime.fromisoformat(expires_str)
        if datetime.utcnow() > expires_dt:
            raise HTTPException(status_code=400, detail="Expired reset link. Please request a new password reset.")
    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail="Invalid reset link.")

    # Securely update password and invalidate token
    new_hash = get_password_hash(req.newPassword)
    await users_col.update_one(
        {"_id": user["_id"]},
        {
            "$set": {
                "passwordHash": new_hash,
                "resetTokenUsed": True,
                "resetTokenHash": None,
                "resetTokenExpires": None,
                "updatedAt": datetime.utcnow().isoformat()
            }
        }
    )

    return GenericMessageResponse(
        message="Successfully reset password. You can now log in with your new password.",
        success=True
    )

# ── Current User Profile ──────────────────────────────────────────────────────
@router.get("/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)):
    usn = user.get("usn") or user.get("studentId")
    branch = user.get("branch") or (derive_branch_from_usn(usn) if usn else None)
    semester = user.get("semester") or (derive_semester_from_usn(usn) if usn else None)

    return UserResponse(
        id=user["id"],
        name=user["name"],
        email=user["email"],
        role=user["role"],
        usn=usn,
        studentId=user.get("studentId", usn),
        branch=branch,
        semester=semester,
        department=user.get("department", branch or "Computer Science and Engineering"),
        createdAt=user.get("createdAt"),
        updatedAt=user.get("updatedAt")
    )
