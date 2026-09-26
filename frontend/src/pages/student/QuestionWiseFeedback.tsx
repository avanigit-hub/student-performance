import React, { useState } from 'react';
import { QuestionEvaluation } from '../../types';
import { ConfidenceBadge } from '../../components/common/ConfidenceBadge';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  HelpCircle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  FileText,
  Lightbulb,
  CornerDownRight,
  Code2,
  AlertOctagon,
} from 'lucide-react';

interface Props {
  questions: QuestionEvaluation[];
}

export const QuestionWiseFeedback: React.FC<Props> = ({ questions }) => {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);

  const toggleExpand = (idx: number) => {
    setExpandedIndex(expandedIndex === idx ? null : idx);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Question-Wise Detailed Feedback</h2>
          <p className="text-xs text-slate-500">
            Structured Programming in C — Evaluated against Question Paper, Marking Scheme, and C Textbook.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {questions.map((q, idx) => {
          const isExpanded = expandedIndex === idx;
          const scorePct = Math.round((q.teacherMarks / q.maximumMarks) * 100);

          // Status Badge styling
          const qStatus = q.status || (scorePct >= 85 ? 'Correct' : scorePct >= 35 ? 'Partially Correct' : 'Partially Correct');

          return (
            <div
              key={q.questionNumber}
              className={`bg-white rounded-2xl border transition-all duration-200 shadow-card overflow-hidden ${
                q.isLongWrongAnswer
                  ? 'border-amber-300 ring-2 ring-amber-100'
                  : 'border-slate-200'
              }`}
            >
              {/* Question Header Accordion Bar */}
              <button
                onClick={() => toggleExpand(idx)}
                className="w-full p-5 sm:p-6 text-left flex items-start justify-between gap-4 bg-slate-50/40 hover:bg-slate-50 transition-colors"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="w-7 h-7 rounded-xl bg-red-100 text-red-700 font-bold text-xs flex items-center justify-center shrink-0">
                      Q{q.questionNumber}
                    </span>

                    {/* Status Badge */}
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                        qStatus === 'Correct'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : qStatus === 'Needs Verification'
                          ? 'bg-blue-50 text-blue-800 border-blue-300'
                          : 'bg-amber-50 text-amber-900 border-amber-300'
                      }`}
                    >
                      {qStatus === 'Correct' && <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />}
                      {qStatus === 'Partially Correct' && <AlertTriangle className="w-3.5 h-3.5 mr-1 text-amber-600" />}
                      {qStatus === 'Needs Verification' && <AlertOctagon className="w-3.5 h-3.5 mr-1 text-blue-600" />}
                      {qStatus}
                    </span>

                    {/* C Concept Badge */}
                    {q.concept && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                        <Code2 className="w-3 h-3 mr-1 text-slate-500" />
                        {q.concept}
                      </span>
                    )}

                    {q.isLongWrongAnswer && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                        <ShieldAlert className="w-3.5 h-3.5 mr-1 text-amber-700" />
                        Long Answer Detected
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-slate-900 leading-snug">
                    {q.question}
                  </h3>
                </div>

                {/* Score & Toggle */}
                <div className="flex items-center space-x-4 shrink-0">
                  <div className="text-right">
                    <div className="text-lg font-black text-slate-900">
                      {q.teacherMarks} <span className="text-xs text-slate-400 font-normal">/ {q.maximumMarks}</span>
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      Teacher Marks ({scorePct}%)
                    </div>
                  </div>
                  <div className="p-1 rounded-lg bg-slate-100 text-slate-500">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </div>
              </button>

              {/* Accordion Expanded Content */}
              {isExpanded && (
                <div className="p-6 border-t border-slate-200 space-y-6">
                  {/* Long Wrong Answer Banner */}
                  {q.isLongWrongAnswer && (
                    <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 text-amber-950 space-y-2 shadow-xs">
                      <div className="flex items-center space-x-2 font-bold text-sm text-amber-900">
                        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0" />
                        <span>Crucial Academic Note: "More pages do not necessarily mean more marks."</span>
                      </div>
                      <p className="text-xs leading-relaxed text-amber-900">
                        {q.longWrongAnswerExplanation ||
                          'Although your answer is lengthy, most of the content does not directly address the asked question. In C programming, marks are awarded based on correct C syntax, code structure, and logical accuracy rather than the volume of text written.'}
                      </p>
                    </div>
                  )}

                  {/* Core Diagnostic Box: Mistake, Why It Is Wrong, Concept, Improvement */}
                  {(q.mistake || q.whyWrong || q.improvement || q.missingAspects) && (
                    <div className="bg-slate-50/80 rounded-2xl p-5 border border-slate-200 space-y-3.5">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5 pb-2 border-b border-slate-200">
                        <Code2 className="w-4 h-4 text-red-600" />
                        <span>Structured Programming in C — Diagnostic Breakdown</span>
                      </div>

                      {q.status && (
                        <div className="text-xs">
                          <span className="font-bold text-slate-700">Status: </span>
                          <span className={`font-semibold ${qStatus === 'Correct' ? 'text-emerald-700' : 'text-amber-800'}`}>
                            {qStatus}
                          </span>
                        </div>
                      )}

                      {q.mistake && (
                        <div className="text-xs bg-rose-50/60 p-3 rounded-xl border border-rose-200">
                          <span className="font-bold text-rose-900">Mistake: </span>
                          <span className="text-rose-800">{q.mistake}</span>
                        </div>
                      )}

                      {q.whyWrong && (
                        <div className="text-xs bg-amber-50/60 p-3 rounded-xl border border-amber-200">
                          <span className="font-bold text-amber-900">Why it is wrong: </span>
                          <span className="text-amber-800 leading-relaxed">{q.whyWrong}</span>
                        </div>
                      )}

                      {q.concept && (
                        <div className="text-xs text-slate-700">
                          <span className="font-bold text-slate-800">Relevant C Concept: </span>
                          <span className="font-semibold text-red-700">{q.concept}</span>
                        </div>
                      )}

                      {q.missingAspects && (
                        <div className="text-xs text-slate-700">
                          <span className="font-bold text-slate-800">What is missing: </span>
                          <span className="text-slate-600">{q.missingAspects}</span>
                        </div>
                      )}

                      {q.improvement && (
                        <div className="text-xs bg-emerald-50/60 p-3 rounded-xl border border-emerald-200">
                          <span className="font-bold text-emerald-900">How to improve: </span>
                          <span className="text-emerald-800 leading-relaxed">{q.improvement}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Student Submission Detected */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1 flex items-center space-x-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-400" />
                      <span>Extracted Answer Content (from student submission)</span>
                    </div>
                    <p className="text-xs font-mono text-slate-800 italic leading-relaxed whitespace-pre-wrap">
                      {q.studentAnswer}
                    </p>
                  </div>

                  {/* Conceptual Accuracy Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Correct Concepts */}
                    <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200 space-y-2">
                      <div className="flex items-center space-x-1.5 text-emerald-800 text-xs font-bold uppercase tracking-wider">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>✅ Correct Aspects</span>
                      </div>
                      <ul className="space-y-1.5 text-xs text-emerald-900">
                        {q.correctPoints.map((pt, i) => (
                          <li key={i} className="flex items-start space-x-1.5">
                            <span className="text-emerald-600">•</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Incorrect Concepts */}
                    <div className="bg-rose-50/60 p-4 rounded-xl border border-rose-200 space-y-2">
                      <div className="flex items-center space-x-1.5 text-rose-800 text-xs font-bold uppercase tracking-wider">
                        <XCircle className="w-4 h-4 text-rose-600" />
                        <span>❌ Inaccuracies & Errors</span>
                      </div>
                      <ul className="space-y-1.5 text-xs text-rose-900">
                        {q.incorrectPoints.length > 0 ? (
                          q.incorrectPoints.map((pt, i) => (
                            <li key={i} className="flex items-start space-x-1.5">
                              <span className="text-rose-600">•</span>
                              <span>{pt}</span>
                            </li>
                          ))
                        ) : (
                          <li className="text-slate-400 italic">No explicit syntax or logic errors identified.</li>
                        )}
                      </ul>
                    </div>

                    {/* Missing Concepts */}
                    <div className="bg-amber-50/60 p-4 rounded-xl border border-amber-200 space-y-2">
                      <div className="flex items-center space-x-1.5 text-amber-800 text-xs font-bold uppercase tracking-wider">
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                        <span>⚠️ Missing Scheme Points</span>
                      </div>
                      <ul className="space-y-1.5 text-xs text-amber-900">
                        {q.missingPoints.map((pt, i) => (
                          <li key={i} className="flex items-start space-x-1.5">
                            <span className="text-amber-600">•</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Irrelevant Content Alert if present */}
                  {q.irrelevantContent && (
                    <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start space-x-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="font-bold">Irrelevant Content Detected: </strong>
                        {q.irrelevantContent}
                      </div>
                    </div>
                  )}

                  {/* Why Marks May Be Low */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
                      <HelpCircle className="w-4 h-4 text-red-600" />
                      <span>Reason for Marks Awarded</span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed font-medium">
                      {q.reasonForLowMarks}
                    </p>
                  </div>

                  {/* How to Improve & Recommended C Answer Structure */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200 space-y-2">
                      <div className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center space-x-1.5">
                        <Lightbulb className="w-4 h-4 text-blue-600" />
                        <span>How to Improve This C Answer</span>
                      </div>
                      <ul className="space-y-1.5 text-xs text-blue-950">
                        {q.improvementSuggestions.map((s, i) => (
                          <li key={i} className="flex items-start space-x-1.5">
                            <CornerDownRight className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-white space-y-2">
                      <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center space-x-1.5">
                        <Code2 className="w-4 h-4 text-emerald-400" />
                        <span>Recommended C Program Structure</span>
                      </div>
                      <pre className="text-[11px] font-mono text-emerald-200 bg-black/40 p-3 rounded-lg border border-slate-800 whitespace-pre-wrap leading-relaxed overflow-x-auto">
                        {q.betterAnswerStructure}
                      </pre>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
