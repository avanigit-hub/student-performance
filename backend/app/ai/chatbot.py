import os
import re
import json
import logging
import httpx
from typing import Dict, Any, List, Optional
from datetime import datetime

logger = logging.getLogger("chatbot")

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

class AIChatbot:
    @classmethod
    async def answer_query(
        cls,
        user_message: str,
        evaluation: Dict[str, Any],
        history: List[Dict[str, Any]]
    ) -> str:
        """
        Answers student queries specifically grounded in their evaluation results,
        reference textbook, scheme of evaluation, and teacher marks.
        """
        # Try OpenAI if available
        if OPENAI_API_KEY:
            try:
                ans = await cls._chat_with_openai(user_message, evaluation, history)
                if ans:
                    return ans
            except Exception as e:
                logger.warning(f"OpenAI chat failed: {e}. Using contextual response generator.")

        # Try Gemini if available
        if GEMINI_API_KEY:
            try:
                ans = await cls._chat_with_gemini(user_message, evaluation, history)
                if ans:
                    return ans
            except Exception as e:
                logger.warning(f"Gemini chat failed: {e}. Using contextual response generator.")

        # Smart contextual response generator
        return cls._chat_contextual_fallback(user_message, evaluation, history)

    @classmethod
    def _chat_contextual_fallback(
        cls,
        user_msg: str,
        evaluation: Dict[str, Any],
        history: List[Dict[str, Any]]
    ) -> str:
        msg_lower = user_msg.lower()
        questions = evaluation.get("questions", [])

        # Detect specific question reference e.g. "q1", "q2", "question 1"
        target_q = None
        q_match = re.search(r'\b(?:q|question)\s*(\d+)\b', msg_lower)
        if q_match:
            q_num = int(q_match.group(1))
            for q in questions:
                if q.get("questionNumber") == q_num:
                    target_q = q
                    break
        
        # If no specific question identified, pick the one with lowest marks or first
        if not target_q and questions:
            target_q = min(questions, key=lambda x: x.get("teacherMarks", 0) / max(x.get("maximumMarks", 1), 1))

        if not target_q:
            return "I have reviewed your evaluated answer sheet. Please let me know which question (e.g., Question 1 or Question 2) you would like to explore!"

        q_num = target_q.get("questionNumber", 1)
        q_text = target_q.get("question", "")
        max_m = target_q.get("maximumMarks", 10)
        t_marks = target_q.get("teacherMarks", 0)
        relevance = target_q.get("relevance", "Relevant")
        missing = target_q.get("missingPoints", [])
        correct = target_q.get("correctPoints", [])
        incorrect = target_q.get("incorrectPoints", [])
        suggestions = target_q.get("improvementSuggestions", [])
        is_long_wrong = target_q.get("isLongWrongAnswer", False)

        # Match specific student intents:
        # 1. "Why did writing 10 pages not help?" or "Why did pages not give marks?"
        if any(w in msg_lower for w in ["page", "length", "long", "so much", "wrote 10", "wrote a lot"]):
            return (
                f"### 📄 Page Count vs. Quality (Question {q_num}: {q_text})\n\n"
                f"**The Golden Rule:** *More pages do not necessarily mean more marks.*\n\n"
                f"In Question {q_num}, although your answer spanned substantial length, "
                f"evaluations in technical university exams are graded against a strict **Scheme of Evaluation**.\n\n"
                f"- **What happened:** A substantial portion of your writing went off-topic (e.g. discussing tangential concepts rather than the exact criteria requested).\n"
                f"- **Why marks were awarded as {t_marks}/{max_m}:** Marks are strictly allocated per expected technical point (definitions, anomalies, formulas, or standard diagrams).\n"
                f"- **Advice:** In future examinations, focus on concise, structured technical points with headings and diagrams rather than expanding with generic prose."
            )

        # 2. "Why did I get only 4 marks?" or "Why was my score low?"
        if any(w in msg_lower for w in ["why did i get", "only", "marks", "low", "lose", "lost"]):
            missing_bullets = "\n".join([f"- {m}" for m in missing]) if missing else "- Required technical depth was incomplete."
            incorrect_bullets = "\n".join([f"- {i}" for i in incorrect]) if incorrect else "- General inaccuracies compared to standard textbook definition."
            return (
                f"### 🎯 Marks Breakdown for Question {q_num} ({t_marks}/{max_m} Marks)\n\n"
                f"**Question:** *{q_text}*\n\n"
                f"Based on the official Scheme of Evaluation and the textbook reference material, the awarded score of **{t_marks}/{max_m}** was primarily due to:\n\n"
                f"**Key Missing Concepts:**\n{missing_bullets}\n\n"
                f"**Identified Inaccuracies:**\n{incorrect_bullets}\n\n"
                f"*(Note: Based on the scheme of evaluation and the content detected in your answer, the awarded score appears consistent with these omissions.)*"
            )

        # 3. "Which points did I miss?" or "What should I have written?"
        if any(w in msg_lower for w in ["miss", "missing", "should i have written", "expected"]):
            missing_bullets = "\n".join([f"- **{m}**" for m in missing])
            struct = target_q.get("betterAnswerStructure", "")
            return (
                f"### 📋 Expected Points for Question {q_num}\n\n"
                f"Here are the key points from the Scheme of Evaluation that were missing from your submission:\n\n"
                f"{missing_bullets}\n\n"
                f"#### Recommended Answer Structure to Score Full Marks:\n```\n{struct}\n```"
            )

        # 4. "Was my answer relevant?"
        if any(w in msg_lower for w in ["relevant", "relevance", "topic", "on track"]):
            return (
                f"### 🔍 Answer Relevance Assessment (Question {q_num})\n\n"
                f"Your answer was classified as **{relevance}**.\n\n"
                + (f"⚠️ **Irrelevant Content Detected:** {target_q.get('irrelevantContent')}\n\n" if target_q.get('irrelevantContent') else "")
                + f"**Recommendation:** Always underline or highlight key question keywords before writing. Make sure every paragraph directly addresses the question prompt."
            )

        # 5. "How can I improve?"
        if any(w in msg_lower for w in ["improve", "better", "next time", "tips", "suggestion"]):
            sugg_bullets = "\n".join([f"{i+1}. {s}" for i, s in enumerate(suggestions)])
            return (
                f"### 🚀 Actionable Improvement Tips for Question {q_num}\n\n"
                f"{sugg_bullets}\n\n"
                f"**Pro Tip:** Spend 2 minutes drafting an outline of headings before writing long technical answers."
            )

        # Default helpful response
        return (
            f"Hello! I am your AI Academic Tutor for **{evaluation.get('subject', 'your subject')}**.\n\n"
            f"In your recent evaluation, you scored **{evaluation.get('totalMarks')}/{evaluation.get('maximumMarks')} ({evaluation.get('percentage')}%)**.\n\n"
            f"You can ask me questions such as:\n"
            f"- *'Why did I get {t_marks}/{max_m} in Question {q_num}?'*\n"
            f"- *'Which concepts did I miss in Question {q_num}?'*\n"
            f"- *'Why did writing multiple pages not get me full marks?'*\n"
            f"- *'Show me the ideal answer structure for Question {q_num}.'*"
        )

    @classmethod
    async def _chat_with_openai(cls, msg: str, eval_data: Dict[str, Any], history: List[Dict[str, Any]]) -> Optional[str]:
        headers = {"Authorization": f"Bearer {OPENAI_API_KEY}", "Content-Type": "application/json"}
        system_prompt = (
            "You are an empathetic, precise academic tutor analyzing an evaluated student exam sheet. "
            f"Evaluation details: Subject: {eval_data.get('subject')}, Total: {eval_data.get('totalMarks')}/{eval_data.get('maximumMarks')}. "
            f"Questions: {json.dumps(eval_data.get('questions', []), indent=2)}. "
            "Explain exactly why marks were lost grounded in the marking scheme. "
            "Never claim to read the teacher's mind; phrase as 'Based on the scheme of evaluation and content detected...'. "
            "If asked about writing lots of pages, explain that more pages do not mean more marks."
        )
        messages = [{"role": "system", "content": system_prompt}]
        for h in history[-4:]:
            messages.append({"role": h.get("role", "user"), "content": h.get("content", "")})
        messages.append({"role": "user", "content": msg})

        payload = {"model": "gpt-4o-mini", "messages": messages, "temperature": 0.3}
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post("https://api.openai.com/v1/chat/completions", headers=headers, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                return data["choices"][0]["message"]["content"]
        return None

    @classmethod
    async def _chat_with_gemini(cls, msg: str, eval_data: Dict[str, Any], history: List[Dict[str, Any]]) -> Optional[str]:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={GEMINI_API_KEY}"
        system_context = (
            f"Academic evaluation context:\nSubject: {eval_data.get('subject')}, Score: {eval_data.get('totalMarks')}/{eval_data.get('maximumMarks')}.\n"
            f"Question evaluations: {json.dumps(eval_data.get('questions', []))}\n"
            "Answer the student's query politely, clearly, and grounded in the scheme. Teach that more pages do not mean more marks if asked."
        )
        payload = {
            "contents": [
                {"parts": [{"text": f"{system_context}\n\nStudent Question: {msg}"}]}
            ]
        }
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                return data["candidates"][0]["content"]["parts"][0]["text"]
        return None
