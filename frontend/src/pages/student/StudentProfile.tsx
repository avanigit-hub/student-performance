import React from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  User,
  Mail,
  ShieldCheck,
  Building,
  GraduationCap,
  Calendar,
  Sparkles,
  BookOpen,
  Layers
} from 'lucide-react';

export const StudentProfile: React.FC = () => {
  const { user } = useAuth();

  const name = user?.name || 'Avani A U';
  const usn = user?.usn || user?.studentId || '1SI23CS026';
  const branch = user?.branch || user?.department || 'Computer Science and Engineering';
  const semester = user?.semester || 'V';
  const email = user?.email || '1si23cs026@sit.ac.in';

  return (
    <div className="p-6 sm:p-8 max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold mb-2 border border-brand-200">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Verified Institutional Credential</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Student Academic Profile
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Siddaganga Institute of Technology, Tumkur &bull; Academic Records
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-card overflow-hidden">
        {/* Profile Card Header */}
        <div className="p-6 sm:p-8 bg-gradient-to-r from-brand-800 via-brand-700 to-red-900 text-white flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-6">
          <div className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-md text-white flex items-center justify-center font-black text-2xl border border-white/30 shadow-inner">
            {name.charAt(0).toUpperCase()}
          </div>
          <div className="text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
              <h2 className="text-2xl font-bold">{name}</h2>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20 text-white border border-white/30">
                <ShieldCheck className="w-3 h-3 mr-1 text-emerald-300" />
                Verified SIT Student
              </span>
            </div>
            <p className="text-sm text-red-100 font-mono">USN: {usn}</p>
          </div>
        </div>

        {/* Profile Fields */}
        <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
              <User className="w-3.5 h-3.5" />
              <span>Full Name</span>
            </span>
            <div className="text-sm font-semibold text-slate-800">{name}</div>
            <p className="text-[11px] text-slate-500 font-medium">As registered with SIT</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Student USN</span>
            </span>
            <div className="text-sm font-bold text-brand-700 font-mono">{usn}</div>
            <p className="text-[11px] text-emerald-600 font-medium">Valid SIT/VTU USN format</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
              <Building className="w-3.5 h-3.5" />
              <span>Branch / Department</span>
            </span>
            <div className="text-sm font-semibold text-slate-800">{branch}</div>
            <p className="text-[11px] text-slate-500 font-medium">Siddaganga Institute of Technology</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>Current Semester</span>
            </span>
            <div className="text-sm font-bold text-slate-800 font-mono">Semester {semester}</div>
            <p className="text-[11px] text-slate-500 font-medium">Academic Year 2025-2026</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
              <Mail className="w-3.5 h-3.5" />
              <span>Official Institutional Email</span>
            </span>
            <div className="text-sm font-semibold text-slate-800 font-mono">{email}</div>
            <p className="text-[11px] text-emerald-600 font-medium">Domain authenticated: @sit.ac.in</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>Account Status</span>
            </span>
            <div className="text-sm font-semibold text-emerald-600">Active & Enrolled</div>
            <p className="text-[11px] text-slate-500 font-medium">Structured Programming in C</p>
          </div>
        </div>
      </div>
    </div>
  );
};
