import React, { useState } from 'react';
import { Evaluation } from '../../types';
import { ConfidenceBadge } from '../../components/common/ConfidenceBadge';
import { QuestionWiseFeedback } from './QuestionWiseFeedback';
import { AIChatbot } from './AIChatbot';
import {
  Award,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  MessageSquare,
  FileSpreadsheet,
  ArrowLeft,
  Sparkles,
  Share2
} from 'lucide-react';

interface Props {
  evaluation: Evaluation;
  onBackToDashboard: () => void;
}

export const EvaluationResults: React.FC<Props> = ({ evaluation, onBackToDashboard }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'questions' | 'chatbot'>('overview');

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header with Back Button */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <button
            onClick={onBackToDashboard}
            className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-800 mb-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to Dashboard
          </button>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Evaluation Report: {evaluation.subject}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Student: <span className="font-semibold text-slate-800">{evaluation.studentName} ({evaluation.studentId})</span> • Exam Date: {evaluation.createdAt}
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center space-x-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'overview'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Summary & Insights
          </button>
          <button
            onClick={() => setActiveTab('questions')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'questions'
                ? 'bg-white text-brand-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Question Breakdown ({evaluation.questions.length})
          </button>
          <button
            onClick={() => setActiveTab('chatbot')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
              activeTab === 'chatbot'
                ? 'bg-brand-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>AI Tutor Chat</span>
          </button>
        </div>
      </div>

      {/* Hero Scorecard Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 p-6 sm:p-8 rounded-3xl text-white shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-400">Official Evaluation Summary</span>
            <ConfidenceBadge type="category" value={evaluation.performanceCategory} />
          </div>
          <div className="flex items-baseline space-x-3">
            <span className="text-4xl sm:text-5xl font-black">{evaluation.totalMarks}</span>
            <span className="text-xl text-slate-400 font-bold">/ {evaluation.maximumMarks} Marks</span>
            <span className="text-2xl font-bold text-brand-300">({evaluation.percentage}%)</span>
          </div>
          <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
            The AI analyzed your submitted answer sheet alongside the Question Paper, Structured Programming in C Textbook, and official Faculty Marking Scheme.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 shrink-0">
          <button
            onClick={() => setActiveTab('chatbot')}
            className="px-5 py-3 rounded-xl bg-brand-500 hover:bg-brand-400 text-white font-bold text-xs shadow-md transition-all flex items-center space-x-2"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Ask AI: Why Did I Get These Marks?</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Overview (Strengths, Improvements, Recommendations) */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Strengths */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card space-y-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Observed Strengths</h3>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-700">
                {evaluation.strengths.map((s, i) => (
                  <li key={i} className="flex items-start space-x-2">
                    <span className="text-emerald-600 font-bold">✓</span>
                    <span className="leading-relaxed">{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Areas for Improvement */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card space-y-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Areas for Improvement</h3>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-700">
                {evaluation.areasForImprovement.map((imp, i) => (
                  <li key={i} className="flex items-start space-x-2">
                    <span className="text-rose-600 font-bold">✕</span>
                    <span className="leading-relaxed">{imp}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Personalized Recommendations */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card space-y-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <Lightbulb className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Personalized Guidance</h3>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-700">
                {evaluation.personalizedRecommendations.map((rec, i) => (
                  <li key={i} className="flex items-start space-x-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span className="leading-relaxed">{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Quick Jump to Questions Button */}
          <div className="p-6 bg-brand-50 rounded-2xl border border-brand-200 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div>
              <h4 className="font-bold text-sm text-brand-900">Inspect Question-Wise Mark Deductions</h4>
              <p className="text-xs text-brand-700">
                See exactly which expected textbook points were missed for each question.
              </p>
            </div>
            <button
              onClick={() => setActiveTab('questions')}
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs transition-colors shrink-0 shadow-xs"
            >
              Open Question Breakdown →
            </button>
          </div>
        </div>
      )}

      {/* Tab 2: Question Wise Feedback */}
      {activeTab === 'questions' && (
        <QuestionWiseFeedback questions={evaluation.questions} />
      )}

      {/* Tab 3: Interactive AIChatbot */}
      {activeTab === 'chatbot' && (
        <AIChatbot evaluation={evaluation} />
      )}
    </div>
  );
};
