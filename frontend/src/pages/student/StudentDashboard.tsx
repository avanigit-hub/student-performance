import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { studentApi } from '../../services/api';
import { ConfidenceBadge } from '../../components/common/ConfidenceBadge';
import {
  Award,
  BookOpen,
  CheckCircle2,
  FileText,
  TrendingUp,
  ArrowRight,
  Sparkles,
  AlertTriangle,
  UploadCloud,
  Layers,
  GraduationCap,
  Building,
  Calendar,
  User as UserIcon
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

interface Props {
  onNavigate: (tab: string, evalId?: string) => void;
}

export const StudentDashboard: React.FC<Props> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await studentApi.getDashboard();
        setData(res);
      } catch (err) {
        console.error('Error loading dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-slate-500">Loading student performance overview...</p>
        </div>
      </div>
    );
  }

  const metrics = data?.metrics || {
    totalEvaluations: 0,
    averageMarks: 0,
    averagePercentage: 0,
    performanceCategory: 'Average',
  };

  const recent = data?.recentEvaluation;

  const studentName     = user?.name || data?.student?.name || '';
  const studentUsn      = user?.usn || user?.studentId || data?.student?.usn || '';
  const studentBranch   = user?.branch || data?.student?.branch || user?.department || '';
  const studentSemester = user?.semester || data?.student?.semester || '';

  // Build chart data from real evaluation data only
  const chartData = data?.recentEvaluation?.questionMarks || [];

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-brand-800 via-brand-700 to-red-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-brand-700/15 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/15 text-white text-xs font-semibold mb-3 border border-white/20">
              <Sparkles className="w-3.5 h-3.5 text-brand-200" />
              <span>Structured Programming in C · Test 1</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome, {studentName || 'Student'}!
            </h1>
            <p className="mt-1 text-sm text-red-100 font-mono">
              USN: <span className="font-bold text-white">{studentUsn || '—'}</span> &bull; {studentBranch || 'Branch Pending'} &bull; Semester {studentSemester || '—'}
            </p>
          </div>

          <button
            onClick={() => onNavigate('submit-answer-sheet')}
            className="px-5 py-3 rounded-xl bg-white text-brand-700 font-bold text-sm shadow-md hover:bg-brand-50 transition-all flex items-center space-x-2 shrink-0"
          >
            <UploadCloud className="w-4 h-4 text-brand-600" />
            <span>Submit New Answer Sheet</span>
          </button>
        </div>
      </div>

      {/* Student Academic Information Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center space-x-1.5">
          <GraduationCap className="w-4 h-4 text-brand-600" />
          <span>Student Academic Details</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide block">Name</span>
            <span className="text-sm font-bold text-slate-900">{studentName}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide block">USN</span>
            <span className="text-sm font-bold font-mono text-brand-700">{studentUsn}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide block">Branch</span>
            <span className="text-sm font-bold text-slate-900">{studentBranch}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide block">Semester</span>
            <span className="text-sm font-bold text-slate-900">{studentSemester}</span>
          </div>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Overall Score</span>
            <TrendingUp className="w-4 h-4 text-brand-600" />
          </div>
          <div className="text-3xl font-black text-slate-900">{metrics.averagePercentage}%</div>
          <div className="mt-2">
            <ConfidenceBadge type="category" value={metrics.performanceCategory} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Evaluations Analyzed</span>
            <FileText className="w-4 h-4 text-brand-700" />
          </div>
          <div className="text-3xl font-black text-slate-900">{metrics.totalEvaluations}</div>
          <p className="mt-2 text-xs text-slate-500">Exam papers verified by AI</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Recent Test Score</span>
            <Award className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-3xl font-black text-slate-900">
            {recent?.marks || 'N/A'}
          </div>
          <p className="mt-2 text-xs text-slate-500 truncate">{recent?.subject || 'Mid-Term Exam'}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Status</span>
            <Layers className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-slate-800 mt-1">
            {metrics.averagePercentage >= 60 ? 'Passing Standard' : 'Requires Focus'}
          </div>
          <p className="mt-2 text-xs text-slate-500">Based on Faculty Thresholds</p>
        </div>
      </div>

      {/* Main Split: Recent Evaluation & Quick Feedback */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Recent Evaluation Overview */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-card p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Latest Evaluation Summary</h2>
              <p className="text-xs text-slate-500">{recent?.subject || 'Structured Programming in C'}</p>
            </div>
            {recent?.id && (
              <button
                onClick={() => onNavigate('ai-evaluation', recent.id)}
                className="text-xs font-semibold text-brand-600 hover:text-brand-800 flex items-center space-x-1"
              >
                <span>View Full Feedback</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {recent?.id ? (
            <div>
              <div className="h-64 w-full">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} />
                      <YAxis tick={{ fill: '#64748b', fontSize: 12 }} domain={[0, 10]} />
                      <Tooltip
                        formatter={(val: any) => [`${val} Marks`, 'Score']}
                        contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}
                      />
                      <Bar dataKey="marks" fill="#b91c1c" radius={[6, 6, 0, 0]} name="Marks Awarded" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-sm text-slate-400">
                    Question-wise chart will appear after evaluation.
                  </div>
                )}
              </div>

              <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap gap-4 items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-slate-500 font-medium">Evaluation Date:</span>
                  <span className="text-xs font-semibold text-slate-800">{recent?.date || 'Today'}</span>
                </div>
                <button
                  onClick={() => onNavigate('ai-evaluation', recent.id)}
                  className="px-4 py-2 rounded-xl bg-brand-50 text-brand-700 font-semibold text-xs border border-brand-200 hover:bg-brand-100 transition-colors"
                >
                  Inspect Question-Wise Breakdown →
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500 text-sm">
              No evaluation submitted yet. Click below to start your first evaluation!
            </div>
          )}
        </div>

        {/* Right Col: AI Personalized Recommendations */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Key AI Recommendations</h2>
                <p className="text-xs text-slate-500">Personalized for exam success</p>
              </div>
            </div>

            <div className="space-y-3 mt-4">
              {(data?.improvementSuggestions || []).slice(0, 4).map((sugg: string, idx: number) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-xs text-slate-700 flex items-start space-x-2.5">
                  <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{sugg}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            <button
              onClick={() => onNavigate('reference-materials')}
              className="w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors flex items-center justify-center space-x-2"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Review Faculty Learning Materials</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
