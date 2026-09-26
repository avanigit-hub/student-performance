import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/api';
import {
  ArrowLeft, AlertCircle, CheckCircle, Lock, Mail,
  User as UserIcon, UserPlus, LogIn
} from 'lucide-react';

interface Props {
  onBack: () => void;
  onSwitchToStudent: () => void;
}

type Mode = 'login' | 'register';

export const TeacherLogin: React.FC<Props> = ({ onBack, onSwitchToStudent }) => {
  const { loginTeacher } = useAuth();
  const [mode, setMode] = useState<Mode>('login');

  const [name, setName]       = useState('');
  const [email, setEmail]     = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');

  const [error, setError]     = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const trimmedEmail    = email.trim().toLowerCase();
  const hasSitDomain    = trimmedEmail.endsWith('@sit.ac.in');
  const localPart       = trimmedEmail.split('@')[0] || '';
  const isStudentFormat = localPart.startsWith('1si') || localPart.startsWith('4si');

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!hasSitDomain) {
      setError("Teacher email must end with @sit.ac.in (e.g. prof.sharma@sit.ac.in).");
      return;
    }
    if (isStudentFormat) {
      setError("Student USN format detected. Please use the Student Portal to log in.");
      return;
    }
    if (localPart.length < 2) {
      setError("Please enter a valid faculty email prefix before @sit.ac.in.");
      return;
    }
    if (mode === 'register' && password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (mode === 'register' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        await authApi.registerTeacher(name.trim(), trimmedEmail, password);
        await loginTeacher(trimmedEmail, password);
        setSuccess('Account created! Welcome to the Faculty Portal.');
      } else {
        await loginTeacher(trimmedEmail, password);
      }
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      if (detail?.includes('already exists') || err.response?.status === 409) {
        setError(detail || 'An account with this email already exists. Please login instead.');
      } else {
        setError(detail || (mode === 'login'
          ? 'Invalid credentials. Please check your email and password.'
          : 'Registration failed. Please check your details.'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <button
          onClick={onBack}
          className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-800 mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Home
        </button>

        <div className="flex flex-col items-center justify-center text-center">
          <div className="w-20 h-20 bg-white p-2 rounded-2xl shadow-md border border-slate-200 flex items-center justify-center mb-3">
            <img src="/sit-logo.png" alt="SIT Tumkur Logo" className="w-full h-full object-contain" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {mode === 'login' ? 'Faculty Portal Login' : 'Create Faculty Account'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Siddaganga Institute of Technology, Tumkur
          </p>
        </div>

        {/* Mode switcher */}
        <div className="mt-5 flex rounded-xl border border-slate-200 overflow-hidden bg-white">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`flex-1 py-2.5 text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
              mode === 'login' ? 'bg-red-700 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <LogIn className="w-4 h-4" /> Login
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`flex-1 py-2.5 text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
              mode === 'register' ? 'bg-red-700 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <UserPlus className="w-4 h-4" /> Register Account
          </button>
        </div>
      </div>

      <div className="mt-4 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-7 px-5 sm:px-8 shadow-sm rounded-2xl border border-slate-200">
          {error && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-800 font-medium">{error}</div>
            </div>
          )}
          {success && (
            <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start space-x-3">
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-800 font-medium">{success}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name — register only */}
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Prof. A. Sharma"
                    required
                    className="block w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500 transition-all"
                  />
                </div>
              </div>
            )}

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Faculty Email <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="prof.sharma@sit.ac.in"
                  required
                  className="block w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500 font-mono transition-all"
                />
              </div>
              {email.length > 0 && (
                <div className="mt-1.5 space-y-1">
                  <p className={`text-xs flex items-center gap-1 ${hasSitDomain ? 'text-emerald-600' : 'text-slate-400'}`}>
                    <CheckCircle className="w-3.5 h-3.5" /> Ends with @sit.ac.in
                  </p>
                  <p className={`text-xs flex items-center gap-1 ${!isStudentFormat ? 'text-emerald-600' : 'text-rose-600'}`}>
                    <CheckCircle className="w-3.5 h-3.5" /> Faculty format (not student USN)
                  </p>
                </div>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                  required
                  className="block w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500 transition-all"
                />
              </div>
            </div>

            {/* Confirm — register only */}
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Confirm Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Re-enter password"
                    required
                    className="block w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500 transition-all"
                  />
                </div>
                {confirm.length > 0 && (
                  <p className={`mt-1 text-xs flex items-center gap-1 ${password === confirm ? 'text-emerald-600' : 'text-rose-600'}`}>
                    <CheckCircle className="w-3.5 h-3.5" />
                    {password === confirm ? 'Passwords match' : 'Passwords do not match'}
                  </p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-red-700 hover:bg-red-800 shadow-md transition-all disabled:opacity-60"
            >
              {loading
                ? (mode === 'login' ? 'Logging in...' : 'Creating account...')
                : (mode === 'login' ? 'Sign In to Faculty Portal' : 'Create Faculty Account')}
            </button>
          </form>

          <div className="mt-5 text-center border-t border-slate-100 pt-4">
            <button
              onClick={onSwitchToStudent}
              className="text-xs text-slate-500 hover:text-slate-800 transition-colors"
            >
              Are you a student?{' '}
              <span className="font-semibold text-red-700">Student Sign In →</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
