import React from 'react';
import {
  Sparkles,
  ArrowRight,
  ShieldAlert,
  Brain,
  MessageSquare,
} from 'lucide-react';

interface Props {
  onNavigateStudentLogin: () => void;
  onNavigateTeacherLogin: () => void;
}

export const LandingPage: React.FC<Props> = ({
  onNavigateStudentLogin,
  onNavigateTeacherLogin,
}) => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between selection:bg-brand-500 selection:text-white">
      {/* Top Navbar */}
      <header className="bg-white/90 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-xl bg-white p-1 border border-slate-200 shadow-xs flex items-center justify-center">
              <img
                src="/sit-logo.png"
                alt="SIT Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <span className="font-bold text-lg text-slate-900 tracking-tight">SIT Feedback AI</span>
              <span className="text-xs text-slate-500 block">Siddaganga Institute of Technology</span>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={onNavigateStudentLogin}
              className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-brand-700 transition-colors"
            >
              Student Portal
            </button>
            <button
              onClick={onNavigateTeacherLogin}
              className="px-4 py-2 text-sm font-semibold bg-brand-600 hover:bg-brand-700 text-white rounded-xl shadow-xs transition-all"
            >
              Faculty Portal
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-semibold mb-6 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-brand-600" />
            <span>Siddaganga Institute of Technology · Test 1 Evaluation</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Structured Programming in C
          </h1>

          <p className="mt-5 text-lg text-slate-600 leading-relaxed">
            AI-powered Test  evaluation system. Upload your scanned answer sheet and receive
            question-by-question feedback, mistake analysis and improvement suggestions.
          </p>

          {/* Core CTAs */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={onNavigateStudentLogin}
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-base shadow-lg shadow-brand-500/25 transition-all flex items-center justify-center space-x-2"
            >
              <span>Student Login (@sit.ac.in)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={onNavigateTeacherLogin}
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-semibold text-base shadow-xs transition-all flex items-center justify-center space-x-2"
            >
              <span>Faculty Login</span>
            </button>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-card hover:shadow-card-hover transition-all">
            <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center mb-5">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Mistake Detection</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Identifies exactly where your answer went wrong — wrong loop condition, missing semicolons, incorrect logic — with clear explanations tailored to C programming.
            </p>
          </div>

          <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-card hover:shadow-card-hover transition-all">
            <div className="w-12 h-12 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center mb-5">
              <Brain className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Concept-Based Feedback</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Explains the underlying C concepts — pointers, loops, functions, arrays — that you need to understand, referenced against the course textbook and answer scheme.
            </p>
          </div>

          <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-card hover:shadow-card-hover transition-all">
            <div className="w-12 h-12 rounded-xl bg-red-100 text-brand-700 flex items-center justify-center mb-5">
              <MessageSquare className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">AI Chat Support</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Ask follow-up questions about your evaluation. Get step-by-step improvement guidance specific to Structured Programming in C topics.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-8 text-center text-xs text-slate-500">
        <p>© 2026 Siddaganga Institute of Technology (SIT) · Structured Programming in C — Test 1 AI Evaluation System</p>
      </footer>
    </div>
  );
};
