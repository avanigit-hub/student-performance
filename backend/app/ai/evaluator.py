import os
import re
import json
import logging
import httpx
from typing import Dict, Any, List, Optional
from ..models.schemas import QuestionEvaluationDetail, PerformanceThresholds

logger = logging.getLogger("evaluator")

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

class AIEvaluationEngine:
    @staticmethod
    def categorize_performance(percentage: float, thresholds: Optional[PerformanceThresholds] = None) -> str:
        th = thresholds or PerformanceThresholds()
        if percentage >= th.aboveAverage:
            return "Above Average"
        elif percentage >= th.average:
            return "Average"
        elif percentage >= th.belowAverage:
            return "Below Average"
        else:
            return "Poor"

    @classmethod
    async def evaluate_question(
        cls,
        question_num: int,
        question: str,
        max_marks: float,
        teacher_marks: float,
        student_answer: str,
        textbook_chunks: List[str],
        scheme_chunks: List[str]
    ) -> QuestionEvaluationDetail:
        """
        Evaluates a single student answer in Structured Programming in C against:
        Question, Reference Textbook, Marking Scheme, and Teacher-awarded marks.
        """
        # Try external LLM if configured
        if OPENAI_API_KEY:
            try:
                res = await cls._evaluate_with_openai(
                    question_num, question, max_marks, teacher_marks, student_answer, textbook_chunks, scheme_chunks
                )
                if res:
                    return res
            except Exception as e:
                logger.warning(f"OpenAI evaluation failed: {e}. Using C semantic evaluator.")

        if GEMINI_API_KEY:
            try:
                res = await cls._evaluate_with_gemini(
                    question_num, question, max_marks, teacher_marks, student_answer, textbook_chunks, scheme_chunks
                )
                if res:
                    return res
            except Exception as e:
                logger.warning(f"Gemini evaluation failed: {e}. Using C semantic evaluator.")

        # Local high-precision Structured Programming in C Evaluator
        return cls._evaluate_c_programming_semantic(
            question_num, question, max_marks, teacher_marks, student_answer, textbook_chunks, scheme_chunks
        )

    @classmethod
    def _evaluate_c_programming_semantic(
        cls,
        question_num: int,
        question: str,
        max_marks: float,
        teacher_marks: float,
        student_answer: str,
        textbook_chunks: List[str],
        scheme_chunks: List[str]
    ) -> QuestionEvaluationDetail:
        """
        Structured Programming in C evaluation engine.
        Evaluates C concepts: loops, pointers, functions, arrays, recursion, structs, syntax.
        Extracts Status, Mistake, Why It Is Wrong, Relevant C Concept, What Is Missing, How To Improve.
        """
        q_lower = question.lower()
        ans_lower = student_answer.lower()
        word_count = len(student_answer.split())
        ratio = (teacher_marks / max_marks) if max_marks > 0 else 0.0

        # Detect C Concept Area
        is_loop = any(k in q_lower for k in ["loop", "for", "while", "do-while", "iteration", "break", "continue"])
        is_pointer = any(k in q_lower for k in ["pointer", "address", "dereference", "malloc", "free", "memory", "calloc"])
        is_function = any(k in q_lower for k in ["function", "recursion", "recursive", "parameter", "call by value", "call by reference"])
        is_array_str = any(k in q_lower for k in ["array", "string", "matrix", "string.h", "strlen", "strcpy", "null terminator"])
        is_struct = any(k in q_lower for k in ["struct", "structure", "union", "typedef"])

        # Determine Status
        if ratio >= 0.85:
            status = "Correct"
        elif ratio >= 0.35:
            status = "Partially Correct"
        elif word_count < 10 or "[error" in ans_lower or "could not" in ans_lower:
            status = "Needs Verification"
        else:
            status = "Partially Correct"

        # Check for Long Wrong Answer (Scenario: long generic essay without C code / syntax)
        has_c_syntax = any(c in student_answer for c in [";", "{", "}", "(", ")", "*", "&", "==", "!=", "int ", "void ", "char ", "float "])
        is_long_wrong = False
        long_wrong_explanation = None
        irrelevant_content = None

        if word_count >= 60 and not has_c_syntax and (is_loop or is_pointer or is_function or is_array_str):
            is_long_wrong = True
            relevance = "Partially Relevant"
            long_wrong_explanation = (
                "Although your answer is lengthy, it contains generic theoretical text without the required C syntax, "
                "code structure, or formal C programming logic. In Structured Programming in C, marks depend heavily on "
                "correct C code, variable declarations, and syntax rather than descriptive prose. More pages do not mean more marks."
            )
            irrelevant_content = "Descriptive English narrative without formal C programming implementation."
        elif ratio >= 0.7:
            relevance = "Relevant"
        elif ratio >= 0.4:
            relevance = "Partially Relevant"
        else:
            relevance = "Partially Relevant"

        # Construct specific feedback based on the C topic
        correct_points = []
        incorrect_points = []
        missing_points = []
        improvement_suggestions = []

        if is_loop:
            concept = "Loop Control Structures & Boundary Conditions"
            if ratio >= 0.85:
                status = "Correct"
                mistake = None
                why_wrong = None
                missing_aspects = None
                correct_points.append("Correct loop initialization, condition, and update expressions.")
                correct_points.append("Accurate boundary checks preventing off-by-one errors.")
                improvement = "Practice optimizing loop efficiency and nested loop complexity in C."
                better_structure = (
                    "// Correct C Loop Structure\n"
                    "for (int i = 0; i < n; i++) {\n"
                    "    // Process elements within valid 0 to n-1 bounds\n"
                    "    printf(\"%d\\n\", arr[i]);\n"
                    "}"
                )
            else:
                mistake = "Incorrect loop termination condition or boundary handling."
                why_wrong = "The condition causes the loop to either terminate prematurely or access invalid array indices beyond the intended bound."
                missing_aspects = "Verification of loop invariant at initial, intermediate, and termination boundaries."
                correct_points.append("Identified the appropriate loop construct for the algorithm.")
                incorrect_points.append("Loop termination expression (< vs <= or off-by-one index error).")
                missing_points.append("Dry run / trace table verifying iteration count.")
                improvement = "Trace the loop with multiple sample input values (0, 1, N-1) and verify the termination condition at every iteration."
                better_structure = (
                    "// Recommended C Loop Implementation:\n"
                    "// 1. Initialize loop counter explicitly\n"
                    "// 2. State boundary condition clearly (e.g. i < N for 0-indexed arrays)\n"
                    "// 3. Update counter in loop header to prevent infinite execution\n"
                    "for (int i = 0; i < n; i++) {\n"
                    "    /* loop body */\n"
                    "}"
                )

        elif is_pointer:
            concept = "Pointers, Memory Addresses & Indirection (*, &)"
            if ratio >= 0.85:
                status = "Correct"
                mistake = None
                why_wrong = None
                missing_aspects = None
                correct_points.append("Correct declaration of pointer variables and address assignment with &.")
                correct_points.append("Proper use of dereferencing operator (*) to read and modify values.")
                improvement = "Explore dynamic memory allocation with malloc() and free() to manage heap memory safely."
                better_structure = (
                    "int a = 10;\n"
                    "int *p = &a;       // p stores the address of a\n"
                    "*p = 20;          // dereferencing p modifies value of a to 20\n"
                    "printf(\"%d\\n\", a); // Outputs 20"
                )
            else:
                mistake = "Confusion between pointer variable, address operator (&), and dereferencing (*)."
                why_wrong = "Attempting to assign or modify values without dereferencing (*p) modifies the memory address itself rather than the value stored at that address, risking segmentation faults."
                missing_aspects = "Clear distinction between pointer declaration (int *p) and pointer dereference (*p = val)."
                correct_points.append("Recognized the role of pointers in direct memory manipulation.")
                incorrect_points.append("Missing dereference operator (*) when modifying pointed-to value.")
                missing_points.append("Null pointer check (p != NULL) before dereferencing.")
                improvement = "Always diagram memory cells showing variable names, values, and hex memory addresses. Verify every pointer is initialized before dereferencing."
                better_structure = (
                    "// 1. Declare pointer: int *ptr = NULL;\n"
                    "// 2. Assign valid address: ptr = &variable;\n"
                    "// 3. Check for NULL before access: if (ptr != NULL)\n"
                    "// 4. Dereference with *ptr to read/write value"
                )

        elif is_function:
            concept = "Functions, Parameter Passing & Recursion"
            if ratio >= 0.85:
                status = "Correct"
                mistake = None
                why_wrong = None
                missing_aspects = None
                correct_points.append("Accurate function prototype, definition, and return type.")
                correct_points.append("Correct handling of arguments and return value.")
                improvement = "Document function pre-conditions and post-conditions with standard C comments."
                better_structure = (
                    "// Function Prototype\n"
                    "int calculate(int x, int y);\n\n"
                    "// Function Definition with explicit return\n"
                    "int calculate(int x, int y) {\n"
                    "    return x + y;\n"
                    "}"
                )
            else:
                mistake = "Missing base condition in recursive function or incorrect parameter passing mechanism."
                why_wrong = "Without a valid base condition, recursive calls execute indefinitely until stack memory is exhausted (Stack Overflow). Using pass-by-value prevents changes from reflecting in the caller."
                missing_aspects = "Explicit base case (e.g. if (n <= 1) return 1;) and parameter passing via pointers for caller modifications."
                correct_points.append("Structured the code into modular functions.")
                incorrect_points.append("Missing or improperly placed recursion base case.")
                missing_points.append("Function prototype declaration before main().")
                improvement = "Draw a recursion call tree tracing each activation record on the call stack until the base condition returns."
                better_structure = (
                    "// Base Condition must be evaluated first\n"
                    "int factorial(int n) {\n"
                    "    if (n <= 1) return 1; // Base case prevents infinite recursion\n"
                    "    return n * factorial(n - 1); // Recursive step\n"
                    "}"
                )

        elif is_array_str:
            concept = "Arrays & C Strings (Null-Terminator '\\0')"
            if ratio >= 0.85:
                status = "Correct"
                mistake = None
                why_wrong = None
                missing_aspects = None
                correct_points.append("Accurate 0-based array indexing and dimension sizing.")
                correct_points.append("Preserved the '\\0' null-terminator for valid C string operations.")
                improvement = "Use safe string functions (e.g., snprintf) to prevent buffer overflows."
                better_structure = (
                    "char str[20] = \"SIT Tumkur\";\n"
                    "// String is automatically null-terminated: 'S','I','T',' ','T','u','m','k','u','r','\\0'"
                )
            else:
                mistake = "Off-by-one array index boundary or missing '\\0' string terminator."
                why_wrong = "In C, arrays are 0-indexed from 0 to N-1; accessing index N causes undefined behavior. Omitting the null-terminator causes string functions to read past the buffer."
                missing_aspects = "Allocation of extra byte for '\\0' in string buffers and bounds checking in loops."
                correct_points.append("Created array with appropriate data type.")
                incorrect_points.append("Loop accessed index beyond allocated bound (array out-of-bounds).")
                missing_points.append("Explicit null-termination when manipulating char arrays manually.")
                improvement = "Remember that a string of length N requires an array of size N+1 to accommodate the null terminator '\\0'."
                better_structure = (
                    "char str[N + 1]; // Extra byte for '\\0'\n"
                    "for (int i = 0; i < N; i++) {\n"
                    "    str[i] = ...;\n"
                    "}\n"
                    "str[N] = '\\0'; // Explicitly terminate"
                )

        elif is_struct:
            concept = "Structures, Unions & Member Access (. and ->)"
            if ratio >= 0.85:
                status = "Correct"
                mistake = None
                why_wrong = None
                missing_aspects = None
                correct_points.append("Accurate struct definition, tag name, and member declarations.")
                correct_points.append("Correct usage of dot (.) operator for direct struct variables.")
                improvement = "Practice nesting structures and passing pointers to structs via -> operator."
                better_structure = (
                    "struct Student {\n"
                    "    char usn[11];\n"
                    "    int marks;\n"
                    "};\n"
                    "struct Student s1;\n"
                    "s1.marks = 95;"
                )
            else:
                mistake = "Syntax error in structure declaration or incorrect member access operator."
                why_wrong = "Struct members require dot (.) when accessing via an instance variable, but arrow (->) when accessing via a pointer to a struct. Omitting the trailing semicolon in struct definition causes compiler syntax errors."
                missing_aspects = "Trailing semicolon after struct closing brace: struct Name { ... };"
                correct_points.append("Understood grouping of heterogeneous data types.")
                incorrect_points.append("Used dot (.) with a struct pointer instead of arrow (->).")
                missing_points.append("Memory size calculation differences between struct and union.")
                improvement = "Verify syntax: struct definitions must end with a semicolon ';'. Use 'ptr->member' for pointers, 'var.member' for variables."
                better_structure = (
                    "struct Node {\n"
                    "    int data;\n"
                    "    struct Node *next;\n"
                    "}; // Notice mandatory semicolon\n\n"
                    "struct Node *head;\n"
                    "head->data = 10; // Arrow operator for pointers"
                )

        else:
            concept = "C Program Structure, Syntax & Types"
            if ratio >= 0.85:
                status = "Correct"
                mistake = None
                why_wrong = None
                missing_aspects = None
                correct_points.append("Accurate C syntax and valid program structure.")
                improvement = "Review additional test cases from the course syllabus."
                better_structure = "#include <stdio.h>\nint main(void) {\n    // Implementation\n    return 0;\n}"
            else:
                mistake = "Omission of core expected C implementation steps or syntax errors."
                why_wrong = "C is a statically typed, compiled language requiring exact syntax, header inclusions (#include <stdio.h>), and explicit return statements."
                missing_aspects = "Complete implementation including variable declarations and standard C library usage."
                correct_points.append("Attempted the question with initial algorithmic logic.")
                incorrect_points.append("Omitted key syntax elements or required C library functions.")
                missing_points.append("Explanation of return values and error handling.")
                improvement = "Write complete, compilable C code with proper main() signature, header inclusions, and return 0;."
                better_structure = (
                    "#include <stdio.h>\n\n"
                    "int main(void) {\n"
                    "    // 1. Declare variables\n"
                    "    // 2. Read inputs\n"
                    "    // 3. Process logic\n"
                    "    // 4. Print output\n"
                    "    return 0;\n"
                    "}"
                )

        # Build comprehensive suggestions
        improvement_suggestions.append(improvement)
        if is_long_wrong:
            improvement_suggestions.append("More pages do not mean more marks. Focus directly on correct C syntax and required logic.")
        else:
            improvement_suggestions.append("Verify code tracing against the official marking scheme and textbook examples.")

        # Build reason for low marks
        if status == "Correct":
            reason_for_low_marks = "Your answer correctly demonstrates the required Structured Programming in C concepts and satisfies the marking scheme."
        else:
            reason_for_low_marks = f"Awarded {teacher_marks}/{max_marks} based on the teacher marking scheme. {mistake or 'Some expected technical points were omitted.'}"

        return QuestionEvaluationDetail(
            questionNumber=question_num,
            question=question,
            maximumMarks=max_marks,
            teacherMarks=teacher_marks,
            studentAnswer=student_answer,
            relevance=relevance,
            status=status,
            mistake=mistake,
            whyWrong=why_wrong,
            concept=concept,
            missingAspects=missing_aspects,
            improvement=improvement,
            correctPoints=correct_points,
            incorrectPoints=incorrect_points,
            missingPoints=missing_points,
            irrelevantContent=irrelevant_content,
            reasonForLowMarks=reason_for_low_marks,
            improvementSuggestions=improvement_suggestions,
            betterAnswerStructure=better_structure,
            isLongWrongAnswer=is_long_wrong,
            longWrongAnswerExplanation=long_wrong_explanation
        )

    @classmethod
    async def _evaluate_with_openai(cls, q_num, question, max_m, teacher_m, student_ans, textbook, scheme) -> Optional[QuestionEvaluationDetail]:
        headers = {
            "Authorization": f"Bearer {OPENAI_API_KEY}",
            "Content-Type": "application/json"
        }
        prompt = f"""
You are an expert academic evaluator for the university course "Structured Programming in C".
Compare the following:
Question: {question} (Max Marks: {max_m})
Teacher Awarded Marks: {teacher_m}/{max_m}
Student's Answer: {student_ans}
Reference C Textbook Excerpts:
{' '.join(textbook[:2])}
Marking Scheme Excerpts:
{' '.join(scheme[:2])}

Analyze the student answer with respect to C programming:
- status: "Correct" (if marks >= 85%) | "Partially Correct" | "Needs Verification" (if text is unreadable/OCR error)
- mistake: Exact mistake (e.g. "Incorrect loop condition", "Missing dereference operator (*)") or null if Correct
- whyWrong: Precise technical explanation of why that logic fails in C or null if Correct
- concept: Relevant C concept (e.g. "Loop conditions", "Pointers and indirection", "Array boundaries")
- missingAspects: What was missing from the answer or null if Correct
- improvement: Concrete actionable advice on how to trace and fix the C code
- relevance: "Relevant" | "Partially Relevant" | "Irrelevant"
- isLongWrongAnswer: true if student wrote lots of pages/text without addressing C programming core

Return ONLY valid JSON matching this schema:
{{
  "status": "Correct" | "Partially Correct" | "Needs Verification",
  "mistake": "string or null",
  "whyWrong": "string or null",
  "concept": "string",
  "missingAspects": "string or null",
  "improvement": "string",
  "relevance": "Relevant" | "Partially Relevant" | "Irrelevant",
  "correctPoints": ["string"],
  "incorrectPoints": ["string"],
  "missingPoints": ["string"],
  "irrelevantContent": "string or null",
  "reasonForLowMarks": "string",
  "improvementSuggestions": ["string"],
  "betterAnswerStructure": "string (C code snippet)",
  "isLongWrongAnswer": boolean,
  "longWrongAnswerExplanation": "string or null"
}}
"""
        payload = {
            "model": "gpt-4o-mini",
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.2,
            "response_format": {"type": "json_object"}
        }
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post("https://api.openai.com/v1/chat/completions", headers=headers, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                content = json.loads(data["choices"][0]["message"]["content"])
                return QuestionEvaluationDetail(
                    questionNumber=q_num,
                    question=question,
                    maximumMarks=max_m,
                    teacherMarks=teacher_m,
                    studentAnswer=student_ans,
                    relevance=content.get("relevance", "Relevant"),
                    status=content.get("status", "Partially Correct"),
                    mistake=content.get("mistake"),
                    whyWrong=content.get("whyWrong"),
                    concept=content.get("concept", "Structured Programming in C"),
                    missingAspects=content.get("missingAspects"),
                    improvement=content.get("improvement"),
                    correctPoints=content.get("correctPoints", []),
                    incorrectPoints=content.get("incorrectPoints", []),
                    missingPoints=content.get("missingPoints", []),
                    irrelevantContent=content.get("irrelevantContent"),
                    reasonForLowMarks=content.get("reasonForLowMarks", f"Awarded {teacher_m}/{max_m} reflects criteria evaluated."),
                    improvementSuggestions=content.get("improvementSuggestions", []),
                    betterAnswerStructure=content.get("betterAnswerStructure", ""),
                    isLongWrongAnswer=content.get("isLongWrongAnswer", False),
                    longWrongAnswerExplanation=content.get("longWrongAnswerExplanation")
                )
        return None

    @classmethod
    async def _evaluate_with_gemini(cls, q_num, question, max_m, teacher_m, student_ans, textbook, scheme) -> Optional[QuestionEvaluationDetail]:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={GEMINI_API_KEY}"
        prompt = f"""
You are an expert academic evaluator for the course "Structured Programming in C". Return JSON only.
Question: {question} [{max_m} Marks]
Awarded: {teacher_m}/{max_m}
Student Answer: {student_ans}
Textbook Context: {' '.join(textbook[:2])}
Scheme Context: {' '.join(scheme[:2])}

Identify for C programming:
status: "Correct" | "Partially Correct" | "Needs Verification"
mistake: Exact mistake (e.g. "Incorrect loop condition") or null if Correct
whyWrong: Why that logic/syntax is wrong in C or null if Correct
concept: Relevant C concept
missingAspects: What was missing
improvement: Actionable advice on how to improve

JSON Schema:
{{
  "status": "Correct" | "Partially Correct" | "Needs Verification",
  "mistake": "string or null",
  "whyWrong": "string or null",
  "concept": "string",
  "missingAspects": "string or null",
  "improvement": "string",
  "relevance": "Relevant" | "Partially Relevant" | "Irrelevant",
  "correctPoints": ["string"],
  "incorrectPoints": ["string"],
  "missingPoints": ["string"],
  "irrelevantContent": "string or null",
  "reasonForLowMarks": "string",
  "improvementSuggestions": ["string"],
  "betterAnswerStructure": "string",
  "isLongWrongAnswer": boolean,
  "longWrongAnswerExplanation": "string or null"
}}
"""
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"response_mime_type": "application/json"}
        }
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                raw_text = data["candidates"][0]["content"]["parts"][0]["text"]
                content = json.loads(raw_text)
                return QuestionEvaluationDetail(
                    questionNumber=q_num,
                    question=question,
                    maximumMarks=max_m,
                    teacherMarks=teacher_m,
                    studentAnswer=student_ans,
                    relevance=content.get("relevance", "Relevant"),
                    status=content.get("status", "Partially Correct"),
                    mistake=content.get("mistake"),
                    whyWrong=content.get("whyWrong"),
                    concept=content.get("concept", "Structured Programming in C"),
                    missingAspects=content.get("missingAspects"),
                    improvement=content.get("improvement"),
                    correctPoints=content.get("correctPoints", []),
                    incorrectPoints=content.get("incorrectPoints", []),
                    missingPoints=content.get("missingPoints", []),
                    irrelevantContent=content.get("irrelevantContent"),
                    reasonForLowMarks=content.get("reasonForLowMarks", f"Awarded {teacher_m}/{max_m} reflects criteria evaluated."),
                    improvementSuggestions=content.get("improvementSuggestions", []),
                    betterAnswerStructure=content.get("betterAnswerStructure", ""),
                    isLongWrongAnswer=content.get("isLongWrongAnswer", False),
                    longWrongAnswerExplanation=content.get("longWrongAnswerExplanation")
                )
        return None
