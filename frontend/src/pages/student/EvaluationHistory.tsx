import React, { useState, useEffect } from 'react';
import { evaluationApi } from '../../services/api';
import { Evaluation } from '../../types';
import { ConfidenceBadge } from '../../components/common/ConfidenceBadge';
import {
  FileText,
  Calendar,
  ArrowRight,
  Sparkles,
  Search,
  BookOpen,
  Award
} from 'lucide-react';

interface Props {
  onSelectEvaluation: (evalId: string) => void;
}

export const EvaluationHistory: React.FC<Props> = ({ onSelectEvaluation }) => {
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await evaluationApi.getMyEvaluations();
        setEvaluations(data);
      } catch (err) {
        console.error('Error fetching evaluation history:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const filtered = evaluations.filter((e) =>
    e.subject.toLowerCase().includes(search.toLowerCase()) ||
    e.questionPaperName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold mb-2 border border-brand-200">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Evaluation Records</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Feedback & Evaluation History
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Review all your evaluated answer sheets, feedback reports, and tutor conversations.
        </p>
      </div>

      {/* Search Filter */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-card max-w-md">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search evaluation by subject or paper..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs placeholder-slate-400 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="p-12 text-center">
          <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-sm font-medium text-slate-500">Loading your evaluation history...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-card">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Evaluations Found</h3>
          <p className="text-xs text-slate-500 mt-1">Submit an answer sheet to see your evaluation records here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card hover:shadow-card-hover transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">{item.subject}</span>
                  <ConfidenceBadge type="category" value={item.performanceCategory} />
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center space-x-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>{item.createdAt}</span>
                  </span>
                  <span>•</span>
                  <span>Paper: <strong className="text-slate-700 font-mono">{item.questionPaperName}</strong></span>
                  <span>•</span>
                  <span>Questions: <strong className="text-slate-700">{item.questions.length}</strong></span>
                </div>
              </div>

              <div className="flex items-center space-x-6 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-4 md:pt-0 border-slate-100">
                <div className="text-right">
                  <div className="text-xl font-black text-slate-900">
                    {item.totalMarks} <span className="text-xs font-normal text-slate-400">/ {item.maximumMarks}</span>
                  </div>
                  <div className="text-xs font-bold text-brand-600">{item.percentage}%</div>
                </div>

                <button
                  onClick={() => onSelectEvaluation(item.id)}
                  className="px-4 py-2.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-semibold border border-brand-200 transition-colors flex items-center space-x-1.5"
                >
                  <span>View Feedback Report</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
