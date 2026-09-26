import React, { useState, useEffect } from 'react';
import { studentApi } from '../../services/api';
import { ConfidenceBadge } from '../../components/common/ConfidenceBadge';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import {
  TrendingUp,
  Award,
  AlertTriangle,
  CheckCircle2,
  FileText,
  BarChart2,
  Sparkles
} from 'lucide-react';

export const StudentAnalytics: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await studentApi.getPerformance();
        setData(res);
      } catch (err) {
        console.error('Error fetching analytics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="p-12 text-center">
        <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm font-medium text-slate-500">Computing academic analytics & performance charts...</p>
      </div>
    );
  }

  const marksByQ = data?.marksByQuestion?.length > 0 ? data.marksByQuestion : [
    { question: 'Q1 (OSI)', teacherMarks: 4, maximumMarks: 10 },
    { question: 'Q2 (DBMS)', teacherMarks: 3, maximumMarks: 10 }
  ];

  const trendData = data?.performanceTrend?.length > 0 ? data.performanceTrend : [
    { date: 'Mid-Term 1', percentage: 45 },
    { date: 'Mid-Term 2', percentage: 35 },
  ];

  const conceptData = [
    { name: 'Correct Concepts', value: data?.conceptAccuracyRatio?.correctConcepts || 4, color: '#10b981' },
    { name: 'Inaccuracies', value: data?.conceptAccuracyRatio?.incorrectConcepts || 2, color: '#f43f5e' },
    { name: 'Missing Concepts', value: data?.conceptAccuracyRatio?.missingConcepts || 5, color: '#f59e0b' },
  ];

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold mb-2 border border-brand-200">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Continuous Academic Performance Tracking</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Performance Analytics & Insights
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Track question accuracy, subject milestones, and areas where marks are consistently deducted.
        </p>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Overall Percentage</span>
          <div className="text-2xl font-black text-slate-900 mt-1">{data?.overallPercentage}%</div>
          <div className="mt-2">
            <ConfidenceBadge type="category" value={data?.performanceCategory || 'Average'} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Evaluations Recorded</span>
          <div className="text-2xl font-black text-indigo-600 mt-1">{data?.totalEvaluations || 1}</div>
          <p className="text-[11px] text-slate-400 mt-1">Processed answer sheets</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Questions Attempted</span>
          <div className="text-2xl font-black text-slate-900 mt-1">{data?.questionsAttempted || 2}</div>
          <p className="text-[11px] text-slate-400 mt-1">Across evaluations</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Low Score Questions</span>
          <div className="text-2xl font-black text-rose-600 mt-1">{data?.questionsWithLowMarks || 2}</div>
          <p className="text-[11px] text-rose-600/80 mt-1 font-medium">&lt; 50% marks awarded</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">High Score Questions</span>
          <div className="text-2xl font-black text-emerald-600 mt-1">{data?.questionsWithHighMarks || 0}</div>
          <p className="text-[11px] text-emerald-600/80 mt-1 font-medium">&gt;= 70% marks awarded</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Chart 1: Marks per Question */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
          <h3 className="text-base font-bold text-slate-900 mb-1">Marks by Question</h3>
          <p className="text-xs text-slate-500 mb-6">Awarded teacher marks compared with maximum points</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={marksByQ} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="question" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis domain={[0, 10]} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="teacherMarks" fill="#0c85eb" name="Teacher Marks" radius={[6, 6, 0, 0]} />
                <Bar dataKey="maximumMarks" fill="#e2e8f0" name="Max Marks" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Correct vs Incorrect vs Missing Concepts */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
          <h3 className="text-base font-bold text-slate-900 mb-1">Concept Accuracy Breakdown</h3>
          <p className="text-xs text-slate-500 mb-6">Distribution of verified concepts across answers</p>
          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={conceptData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {conceptData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: any, name: any) => [`${value} Points`, name]}
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Performance Trend */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card lg:col-span-2">
          <h3 className="text-base font-bold text-slate-900 mb-1">Academic Performance Trend</h3>
          <p className="text-xs text-slate-500 mb-6">Score trajectory across mid-terms and evaluation cycles</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip
                  formatter={(val: any) => [`${val}%`, 'Score']}
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Line
                  type="monotone"
                  dataKey="percentage"
                  stroke="#4f46e5"
                  strokeWidth={3}
                  dot={{ r: 5, fill: '#4f46e5' }}
                  name="Exam Percentage"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
