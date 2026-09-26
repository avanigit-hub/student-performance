import React from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Mail,
  Building,
  ShieldCheck,
  Sparkles,
  Briefcase
} from 'lucide-react';

export const TeacherProfile: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="p-6 sm:p-8 max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-red-50 text-red-700 text-xs font-semibold mb-2 border border-red-200">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Faculty Administration</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Faculty Profile
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Your account details for Structured Programming in C — Test 1 evaluation system.
        </p>
      </div>

      {/* Profile Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Banner */}
        <div className="p-6 sm:p-8 bg-gradient-to-r from-red-900 via-red-800 to-red-700 text-white flex flex-col sm:flex-row items-center gap-4">
          <div className="w-20 h-20 rounded-2xl bg-white/10 backdrop-blur-md text-white flex items-center justify-center font-black text-3xl border border-white/20 shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() || 'T'}
          </div>
          <div className="text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
              <h2 className="text-2xl font-bold">{user?.name || '—'}</h2>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20 text-white border border-white/30">
                <ShieldCheck className="w-3 h-3 mr-1 text-emerald-300" />
                Faculty Member
              </span>
            </div>
            <p className="text-sm text-red-200 font-mono">{user?.email || '—'}</p>
          </div>
        </div>

        {/* Details */}
        <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
              <Mail className="w-3.5 h-3.5" />
              <span>Institutional Email</span>
            </span>
            <div className="text-sm font-semibold text-slate-800 font-mono">
              {user?.email || '—'}
            </div>
            <p className="text-[11px] text-emerald-600 font-medium">Domain: @sit.ac.in</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
              <Building className="w-3.5 h-3.5" />
              <span>Institution</span>
            </span>
            <div className="text-sm font-semibold text-slate-800">
              Siddaganga Institute of Technology
            </div>
            <p className="text-[11px] text-slate-500 font-medium">Tumakuru, Karnataka</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
              <Briefcase className="w-3.5 h-3.5" />
              <span>Role</span>
            </span>
            <div className="text-sm font-semibold text-slate-800">Faculty / Teacher</div>
            <p className="text-[11px] text-slate-500 font-medium">Test-1 Resource Provider</p>
          </div>

          <div className="p-4 rounded-2xl bg-red-50 border border-red-100 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-red-400 flex items-center space-x-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Subject</span>
            </span>
            <div className="text-sm font-semibold text-slate-800">
              Structured Programming in C
            </div>
            <p className="text-[11px] text-slate-500 font-medium">Test 1 — AI Evaluation System</p>
          </div>
        </div>
      </div>
    </div>
  );
};
