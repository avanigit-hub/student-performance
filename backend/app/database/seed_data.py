import os
import logging
from datetime import datetime
import bcrypt as _bcrypt
from .mongodb import get_collection

logger = logging.getLogger("seed_data")

def _hash_pwd(password: str) -> str:
    return _bcrypt.hashpw(password.encode("utf-8"), _bcrypt.gensalt()).decode("utf-8")

async def seed_demo_database():
    """Populates MongoDB with realistic academic demo data if not already seeded."""
    users_col = get_collection("users")
    materials_col = get_collection("materials")
    evals_col = get_collection("evaluations")
    settings_col = get_collection("settings")

    # 1. Seed Threshold Settings
    thresh_existing = await settings_col.find_one({"type": "thresholds"})
    if not thresh_existing:
        await settings_col.insert_one({
            "type": "thresholds",
            "aboveAverage": 75.0,
            "average": 60.0,
            "belowAverage": 40.0,
            "poor": 40.0
        })
        logger.info("Default performance thresholds seeded.")

    # 2. Seed Demo Accounts
    teacher_email = "prof.sharma@sit.ac.in"
    teacher_user = await users_col.find_one({"email": teacher_email})
    if not teacher_user:
        res = await users_col.insert_one({
            "name": "Prof. Rajesh Sharma",
            "email": teacher_email,
            "passwordHash": _hash_pwd("Teacher@123"),
            "role": "teacher",
            "department": "Computer Science and Engineering",
            "createdAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M")
        })
        teacher_id = str(res.inserted_id)
        logger.info(f"Demo Teacher account created: {teacher_email}")
    else:
        teacher_id = str(teacher_user.get("_id", teacher_user.get("id", "")))

    student_email_1 = "1si23cs026@sit.ac.in"
    student_user_1 = await users_col.find_one({"email": student_email_1})
    if not student_user_1:
        await users_col.insert_one({
            "name": "Avani Sharma",
            "email": student_email_1,
            "passwordHash": _hash_pwd("Student@123"),
            "role": "student",
            "usn": "1SI23CS026",
            "studentId": "1SI23CS026",
            "branch": "Computer Science and Engineering",
            "semester": "V",
            "department": "Computer Science and Engineering",
            "createdAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M"),
            "updatedAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M")
        })
        logger.info(f"Demo Student 1 created: {student_email_1}")

    student_email_2 = "4si23cs001@sit.ac.in"
    student_user_2 = await users_col.find_one({"email": student_email_2})
    if not student_user_2:
        await users_col.insert_one({
            "name": "Rohan Verma",
            "email": student_email_2,
            "passwordHash": _hash_pwd("Student@123"),
            "role": "student",
            "usn": "4SI23CS001",
            "studentId": "4SI23CS001",
            "branch": "Computer Science and Engineering",
            "semester": "V",
            "department": "Computer Science and Engineering",
            "createdAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M"),
            "updatedAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M")
        })
        logger.info(f"Demo Student 2 created: {student_email_2}")

    # 3. Seed Reference Materials
    mat_count = await materials_col.count_documents({})
    if mat_count == 0:
        # Create physical dummy file samples so download and preview work seamlessly
        uploads_mat_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../uploads/materials"))
        os.makedirs(uploads_mat_dir, exist_ok=True)

        tb_file_path = os.path.join(uploads_mat_dir, "Database_System_Concepts_Silberschatz_Ch5.txt")
        with open(tb_file_path, "w", encoding="utf-8") as f:
            f.write(
                "Chapter 5: Relational Database Design & Normalization\n\n"
                "1. Data Redundancy and Anomalies:\n"
                "- Insertion Anomaly: Inability to record certain facts without recording other unrelated facts.\n"
                "- Deletion Anomaly: Unintended loss of data when a record is deleted.\n"
                "- Update/Modification Anomaly: Inconsistency caused by modifying redundant copies of data in multiple places.\n\n"
                "2. Functional Dependencies:\n"
                "A functional dependency alpha -> beta holds on R if in any legal relation r(R), "
                "all pairs of tuples with the same alpha values also share the same beta values.\n\n"
                "3. Normal Forms:\n"
                "- 1NF (First Normal Form): All attribute domains are atomic.\n"
                "- 2NF: 1NF and no non-prime attribute is functionally dependent on a proper subset of any candidate key.\n"
                "- 3NF: 2NF and no non-prime attribute is transitively dependent on candidate keys.\n"
                "- BCNF (Boyce-Codd Normal Form): For every alpha -> beta, alpha is a superkey.\n\n"
                "4. Advantages of Normalization:\n"
                "- Minimizes redundant data and conserves storage space.\n"
                "- Eliminates insertion, update, and deletion anomalies.\n"
                "- Enhances referential integrity and data consistency."
            )

        sc_file_path = os.path.join(uploads_mat_dir, "DBMS_MidTerm_Evaluation_Scheme_2026.txt")
        with open(sc_file_path, "w", encoding="utf-8") as f:
            f.write(
                "Siddaganga Institute of Technology - Department of CSE\n"
                "Scheme of Evaluation: DBMS Mid-Term Examination (18CS53)\n\n"
                "Question 1: Explain the OSI Model layers and their primary functions. [10 Marks]\n"
                "- Definition and 7-layer architecture diagram: 2 Marks\n"
                "- Upper Layers (Application, Presentation, Session) functions: 3 Marks\n"
                "- Lower Layers (Transport, Network, Data Link, Physical) functions & PDUs: 4 Marks\n"
                "- Protocol examples per layer: 1 Mark\n\n"
                "Question 2: Explain the advantages of normalization in DBMS and how it eliminates anomalies. [10 Marks]\n"
                "- Definition of Normalization: 1 Mark\n"
                "- Explanation of 3 anomalies (Insert, Delete, Update) with example: 3 Marks\n"
                "- Overview of Normal Forms (1NF, 2NF, 3NF, BCNF): 3 Marks\n"
                "- Core Advantages (Redundancy reduction, consistency, query optimization): 3 Marks\n"
                "* Note for evaluators: Award marks strictly based on normalization concepts. "
                "General SQL statements or ER diagram discussions are out of scope and do not receive marks."
            )

        mats = [
            {
                "teacherId": teacher_id,
                "teacherName": "Prof. Rajesh Sharma",
                "subject": "Database Management Systems",
                "title": "Reference Textbook - Silberschatz Chapter 5 (Normalization)",
                "type": "textbook",
                "fileName": "Database_System_Concepts_Silberschatz_Ch5.pdf",
                "savedFileName": "Database_System_Concepts_Silberschatz_Ch5.txt",
                "filePath": tb_file_path,
                "fileSize": os.path.getsize(tb_file_path),
                "extractedText": open(tb_file_path, "r", encoding="utf-8").read(),
                "uploadedAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M")
            },
            {
                "teacherId": teacher_id,
                "teacherName": "Prof. Rajesh Sharma",
                "subject": "Database Management Systems",
                "title": "Scheme of Evaluation & Marking Rubric (Mid-Term 2026)",
                "type": "scheme",
                "fileName": "DBMS_Scheme_Of_Evaluation_2026.xlsx",
                "savedFileName": "DBMS_MidTerm_Evaluation_Scheme_2026.txt",
                "filePath": sc_file_path,
                "fileSize": os.path.getsize(sc_file_path),
                "extractedText": open(sc_file_path, "r", encoding="utf-8").read(),
                "uploadedAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M")
            }
        ]
        for m in mats:
            await materials_col.insert_one(m)
        logger.info("Demo Reference Materials seeded.")

    # 4. Seed Initial Evaluation Records
    eval_count = await evals_col.count_documents({})
    if eval_count == 0:
        demo_eval = {
            "studentId": "1SI23CS026",
            "studentName": "Avani Sharma",
            "studentEmail": "1si23cs026@sit.ac.in",
            "subject": "Database Management Systems",
            "questionPaperName": "DBMS_MidTerm_QuestionPaper_2026.pdf",
            "textbookName": "Database_System_Concepts_Silberschatz_Ch5.pdf",
            "schemeName": "DBMS_Scheme_Of_Evaluation_2026.xlsx",
            "answerSheetName": "Evaluated_Answer_Sheet_1SI23CS026.pdf",
            "totalMarks": 7.0,
            "maximumMarks": 20.0,
            "percentage": 35.0,
            "performanceCategory": "Poor",
            "strengths": [
                "Clear handwriting and neat presentation.",
                "Good practical grasp of SQL syntax commands (SELECT, CREATE, INSERT).",
                "Accurate description of lower network layers (Physical and Data Link)."
            ],
            "areasForImprovement": [
                "Address what the question asks rather than writing unrelated DBMS SQL commands.",
                "Long answer misconception: Writing 10 pages on generic SQL and ER diagrams does not compensate for missing normalization concepts.",
                "Include all 7 layers of the OSI model rather than stopping at the Transport layer."
            ],
            "personalizedRecommendations": [
                "1. Study Chapter 5 of Silberschatz on Normalization anomalies and normal forms.",
                "2. Highlight key terms in the exam question before writing answers.",
                "3. Follow the 4-part structure for 10-mark questions: Definition, Anomalies, Normal Forms, Advantages.",
                "4. Remember: More pages do not necessarily mean more marks."
            ],
            "questions": [
                {
                    "questionNumber": 1,
                    "question": "Explain the OSI Model layers and their primary functions. [10 Marks]",
                    "maximumMarks": 10.0,
                    "teacherMarks": 4.0,
                    "studentAnswer": (
                        "The OSI model has layers used in computer networking. It was designed by ISO. "
                        "The layers described are Physical Layer, Data Link Layer, Network Layer, Transport Layer. "
                        "Physical layer transmits raw bits over cables and wires. "
                        "Data link layer handles MAC addresses and frames. Network layer uses IP addresses and routers. "
                        "Transport layer uses TCP protocol for reliable transmission."
                    ),
                    "relevance": "Partially Relevant",
                    "correctPoints": [
                        "Accurately defined Physical Layer bit transmission and cabling",
                        "Correctly described Data Link Layer framing and MAC addressing",
                        "Correctly mapped Network Layer to IP routing and Transport Layer to TCP"
                    ],
                    "incorrectPoints": [
                        "Omitted 3 of the 7 OSI layers entirely (Session Layer, Presentation Layer, Application Layer)",
                        "Did not specify Protocol Data Units (PDUs) for each layer"
                    ],
                    "missingPoints": [
                        "Session Layer: Dialog control, session synchronization, and token management",
                        "Presentation Layer: Data syntax translation, SSL/TLS encryption, and compression",
                        "Application Layer: User network interfaces (HTTP, SMTP, DNS, FTP)",
                        "Complete 7-layer architecture diagram illustrating data encapsulation"
                    ],
                    "irrelevantContent": None,
                    "reasonForLowMarks": (
                        "Based on the scheme of evaluation and the content detected in your answer, "
                        "the awarded 4/10 appears consistent with the omission of 3 full layers (Session, Presentation, Application) "
                        "which account for 5 marks in the marking scheme, and the absence of the 7-layer encapsulation diagram (1 mark)."
                    ),
                    "improvementSuggestions": [
                        "Always sketch the full 7-layer stack diagram from Application down to Physical first.",
                        "List Protocol Data Units (PDU) beside each layer (Bits, Frames, Packets, Segments, Data).",
                        "Provide at least 2 distinct protocols per layer to ensure maximum marks."
                    ],
                    "betterAnswerStructure": (
                        "1. Introduction to OSI Reference Model & 7-Layer Architecture Diagram (2 Marks)\n"
                        "2. Upper Layers (Application, Presentation, Session) Functions & Protocols (3 Marks)\n"
                        "3. Lower Layers (Transport, Network, Data Link, Physical) & PDUs (4 Marks)\n"
                        "4. Encapsulation / Decapsulation Summary (1 Mark)"
                    ),
                    "isLongWrongAnswer": False,
                    "longWrongAnswerExplanation": None
                },
                {
                    "questionNumber": 2,
                    "question": "Explain the advantages of normalization in DBMS and how it eliminates anomalies. [10 Marks]",
                    "maximumMarks": 10.0,
                    "teacherMarks": 3.0,
                    "studentAnswer": (
                        "Database Management System (DBMS) is software used to manage data efficiently. "
                        "In relational databases we write SQL queries such as: "
                        "CREATE TABLE Student (id INT PRIMARY KEY, name VARCHAR(50), dept VARCHAR(20)); "
                        "INSERT INTO Student VALUES (1, 'Avani', 'CSE'); "
                        "SELECT * FROM Student WHERE dept='CSE'; "
                        "We also use UPDATE Student SET dept='ECE' WHERE id=1; and DELETE FROM Student WHERE id=1; "
                        "There are many types of keys: Primary Key, Candidate Key, Super Key, Composite Key, and Foreign Key. "
                        "ER diagrams represent databases visually. Entities are drawn as rectangles, attributes as ovals, "
                        "and relationships as diamonds. Cardinality can be one-to-one, one-to-many, or many-to-many. "
                        "Joins are used to combine records: INNER JOIN, LEFT OUTER JOIN, RIGHT OUTER JOIN, and FULL OUTER JOIN. "
                        "Normalization is good because it makes the database clean and organized."
                    ),
                    "relevance": "Irrelevant",
                    "correctPoints": [
                        "Basic awareness that normalization organizes database tables"
                    ],
                    "incorrectPoints": [
                        "Confused normalization theory and anomaly elimination with SQL DDL/DML syntax and ER modeling"
                    ],
                    "missingPoints": [
                        "Detailed explanation of the 3 Data Anomalies: Insertion Anomaly, Deletion Anomaly, and Modification/Update Anomaly",
                        "Functional Dependency definitions (X -> Y) and how decomposition removes dependencies",
                        "Progression of Normal Forms (1NF atomicity, 2NF partial dependencies, 3NF transitive dependencies, BCNF)",
                        "Concrete advantages: Redundancy minimization, data consistency preservation, reduced storage overhead"
                    ],
                    "irrelevantContent": "Over 90% of the response was devoted to generic SQL statements (CREATE, SELECT, INSERT, UPDATE, DELETE), ER diagram notations, and relational join types, which were not asked in this question.",
                    "reasonForLowMarks": (
                        "Based on the scheme of evaluation and the content detected in your answer, "
                        "the awarded 3/10 appears consistent with answering almost entirely outside the scope of the question. "
                        "The question asked for normalization advantages and anomaly elimination, whereas the response wrote extensively on SQL commands and ER diagrams."
                    ),
                    "improvementSuggestions": [
                        "Focus strictly on answering the specific question asked rather than filling pages with general database topics.",
                        "Clearly define the 3 anomalies with a short sample table before and after normalization.",
                        "Categorize the 4 core advantages: 1. Minimizes Redundancy, 2. Prevents Anomalies, 3. Ensures Data Consistency, 4. Optimizes Storage.",
                        "Remember: More pages do not necessarily mean more marks. Quality and rubric alignment determine the score."
                    ],
                    "betterAnswerStructure": (
                        "1. Definition of Normalization (1 Mark)\n"
                        "2. The Three Anomalies (Insertion, Deletion, Update) with a short example table (3 Marks)\n"
                        "3. Step-by-Step Normal Forms Overview (1NF -> 2NF -> 3NF -> BCNF) (3 Marks)\n"
                        "4. Four Core Advantages of Normalized Schemas (3 Marks)"
                    ),
                    "isLongWrongAnswer": True,
                    "longWrongAnswerExplanation": (
                        "Although your answer is lengthy and covers multiple pages of DBMS and SQL commands, "
                        "most of the content does not directly address the asked question on Normalization and Anomalies. "
                        "Marks are awarded based on correctness, relevance, and coverage of expected concepts rather than the number of pages written. "
                        "More pages do not necessarily mean more marks."
                    )
                }
            ],
            "createdAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M")
        }
        res = await evals_col.insert_one(demo_eval)
        eval_id = str(res.inserted_id)

        # Also seed sample chat message for this evaluation
        chat_col = get_collection("chatHistory")
        await chat_col.insert_one({
            "studentId": "1SI23CS026",
            "evaluationId": eval_id,
            "messages": [
                {
                    "role": "user",
                    "content": "Why did I get only 3 marks on Question 2 when I wrote several pages of DBMS notes?",
                    "timestamp": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
                },
                {
                    "role": "assistant",
                    "content": (
                        "### ðŸ“„ Evaluation Analysis for Question 2\n\n"
                        "**Important Lesson:** *More pages do not necessarily mean more marks.*\n\n"
                        "Although your submission was lengthy, the content focused almost entirely on SQL DDL/DML commands "
                        "(`SELECT`, `CREATE TABLE`, `INSERT`, `UPDATE`, `DELETE`) and ER diagram symbols (rectangles, ovals, diamonds).\n\n"
                        "The exam question specifically asked for **Advantages of Normalization and Anomaly Prevention**.\n\n"
                        "- **Missing Rubric Criteria:**\n"
                        "  1. Explanation of Insertion, Deletion, and Update Anomalies.\n"
                        "  2. Functional Dependencies and Candidate Key relationships.\n"
                        "  3. Step-by-step normal form definitions (1NF, 2NF, 3NF, BCNF).\n\n"
                        "To score full marks, answers must directly target the scheme of evaluation rather than filling pages with tangential concepts."
                    ),
                    "timestamp": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
                }
            ],
            "createdAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S"),
            "updatedAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
        })
        logger.info("Demo Evaluation and Chat History seeded.")

    # Seed an evaluation for student 2 as well so teacher dashboard has rich analytics
    s2_evals = await evals_col.find_one({"studentId": "4SI23CS001"})
    if not s2_evals:
        await evals_col.insert_one({
            "studentId": "4SI23CS001",
            "studentName": "Rohan Verma",
            "studentEmail": "4si23cs001@sit.ac.in",
            "subject": "Database Management Systems",
            "questionPaperName": "DBMS_MidTerm_QuestionPaper_2026.pdf",
            "textbookName": "Database_System_Concepts_Silberschatz_Ch5.pdf",
            "schemeName": "DBMS_Scheme_Of_Evaluation_2026.xlsx",
            "answerSheetName": "Evaluated_Answer_Sheet_4SI23CS001.pdf",
            "totalMarks": 16.5,
            "maximumMarks": 20.0,
            "percentage": 82.5,
            "performanceCategory": "Above Average",
            "strengths": [
                "Excellent technical depth and precise diagrammatic representations.",
                "Accurate breakdown of 1NF through BCNF.",
                "Full diagram of 7-layer OSI model provided."
            ],
            "areasForImprovement": [
                "Add 2 more protocol examples for the Session layer."
            ],
            "personalizedRecommendations": [
                "Maintain structured presentation style for end-semester finals."
            ],
            "questions": [],
            "createdAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M")
        })
        logger.info("Student 2 evaluation seeded.")
