# SIT Evaluation System — Structured Programming in C
## Setup & Installation Guide

This system is exclusively built for **Structured Programming in C** Test 1 evaluation at Siddaganga Institute of Technology (SIT), Tumkur.

---

### Prerequisites
1. **Python**: 3.10+
2. **Node.js**: 18+ & npm
3. **MongoDB**: Local MongoDB instance running on port `27017` (e.g. `mongodb://localhost:27017/`)
4. **Tesseract OCR (Optional for enhanced image OCR)**:
   - **Windows**: Download installer from [UB-Mannheim Tesseract OCR](https://github.com/UB-Mannheim/tesseract/wiki). Install to `C:\Program Files\Tesseract-OCR` and add to your system `PATH`.
   - **Linux (Ubuntu/Debian)**: `sudo apt update && sudo apt install -y tesseract-ocr`
   - *Note*: Selectable text PDFs are processed directly via `pypdf`. For scanned handwritten papers, OCR extraction is provided with a student verification and correction step.

---

### 1. Environment Configuration
Create or update `.env` in the project root (`C:/major_pro/.env`):

```env
# MongoDB Connection
MONGO_URI=mongodb://localhost:27017/
DB_NAME=sit_structured_c

# JWT Secret
JWT_SECRET=super-secret-sit-ai-academic-key-2026
FRONTEND_URL=http://localhost:5173

# Email Service (SMTP for Password Reset)
# If left blank, the reset link is printed to the backend console logs.
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@sit.ac.in
SMTP_PASSWORD=your-app-password
EMAIL_FROM=no-reply@sit.ac.in

# Optional AI Keys (Leave blank to use the built-in C semantic evaluation engine)
OPENAI_API_KEY=
GEMINI_API_KEY=
```

---

### 2. Backend Setup & Local Run
From the project root:

```bash
# Install backend dependencies
pip install -r backend/requirements.txt

# Start FastAPI backend server
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```
The backend API documentation is available at: `http://127.0.0.1:8000/docs`

---

### 3. Frontend Setup & Local Run
In a new terminal:

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start Vite development server
npm run dev
```
The frontend portal is available at: `http://localhost:5173/`

---

### 4. User Roles & Privacy Model
- **Faculty / Teacher**:
  - Uploads Test 1 materials:
    1. Test-1 Question Paper
    2. Test-1 Answer Scheme
    3. Structured Programming in C Reference Textbook
  - Replaces materials when needed.
  - Faculty can never see student answer papers, evaluations, or student chat history.
- **Student**:
  - Registers with Name, USN (`1SI23CS026` or `4SI23CS026`), `@sit.ac.in` email, explicit Branch dropdown, and explicit Semester dropdown.
  - Views uploaded Test 1 resources (Question Paper, Answer Scheme, Textbook).
  - Submits scanned answer paper PDF.
  - Verifies extracted text and C symbols (`;`, `{}`, `()`, `[]`, `*`, `&`, `==`, `!=`, `++`, `--`, `#`) in editable review box.
  - Receives question-by-question breakdown: Status, Mistake, Why Wrong, Relevant C Concept, What is Missing, and How to Improve.
