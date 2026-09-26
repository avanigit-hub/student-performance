import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/api';
import {
  ArrowLeft, AlertCircle, CheckCircle, Lock, Mail,
  User as UserIcon, CreditCard, UserPlus, LogIn, GraduationCap, Building
} from 'lucide-react';
import { ForgotPasswordModal } from './ForgotPasswordModal';

interface Props {
  onBack: () => void;
  onSwitchToTeacher: () => void;
}

type Mode = 'login' | 'register';

const BRANCH_OPTIONS = [
  'Computer Science and Engineering',
  'Information Science and Engineering',
  'Electronics and Communication Engineering',
  'Electrical and Electronics Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Artificial Intelligence and Machine Learning',
  'Computer Science and Design',
  'Biotechnology',
  'Chemical Engineering',
  'Electronics and Telecommunication Engineering',
  'Industrial Engineering and Management',
];

const SEMESTER_OPTIONS = ['1', '2', '3', '4', '5', '6', '7', '8'];

export const StudentLogin: React.FC<Props> = ({ onBack, onSwitchToTeacher }) => {
  const { loginStudent } = useAuth();
  const [mode, setMode] = useState<Mode>('login');

  // Registration & Login Fields
  const [name, setName]         = useState('');
  const [usn, setUsn]           = useState('');
  const [email, setEmail]       = useState('');
  const [branch, setBranch]     = useState('');
  const [semester, setSemester] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');

  const [error, setError]       = useState<string | null>(null);
  const [success, setSuccess]   = useState<string | null>(null);
  const [loading, setLoading]   = useState(false);
  const [isForgotOpen, setIsForgotOpen] = useState(false);

  // Real-time validation
  const trimmedUsn   = usn.trim().toUpperCase();
  const usnRegex     = /^[14]SI\d{2}[A-Z]{2,3}\d{3}$/;
  const isValidUsn   = usnRegex.test(trimmedUsn);
  const trimmedEmail = email.trim().toLowerCase();
  const hasSitDomain = trimmedEmail.endsWith('@sit.ac.in');

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isValidUsn) {
      setError('Invalid USN format. Use: 1SI23CS026 or 4SI23CS026 (case-insensitive).');
      return;
    }
    if (!hasSitDomain) {
      setError("Email must end with @sit.ac.in. Personal email accounts are not permitted.");
      return;
    }

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (!branch || branch === 'Select Branch') {
        setError('Please select your branch.');
        return;
      }
      if (!semester || semester === 'Select Semester') {
        setError('Please select your semester.');
        return;
      }
      if (password !== confirm) {
        setError('Passwords do not match.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        const data = await authApi.registerStudent(
          name.trim(),
          trimmedUsn,
          trimmedEmail,
          branch,
          semester,
          password
        );
        await loginStudent(name.trim(), trimmedUsn, trimmedEmail, password);
        setSuccess(`Account created successfully! Welcome, ${data.user.name}.`);
      } else {
        await loginStudent(name.trim(), trimmedUsn, trimmedEmail, password);
      }
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      if (detail?.includes('already exists') || err.response?.status === 409) {
        setError(detail || 'An account with this email/USN already exists. Please login instead.');
      } else {
        setError(detail || (mode === 'login'
          ? 'Invalid credentials. Please check your email, USN, and password.'
          : 'Registration failed. Please check your details and try again.'));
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
            {mode === 'login' ? 'Student Portal Login' : 'Create Student Account'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-xs">
            Structured Programming in C · SIT Tumkur
          </p>
        </div>

        {/* Login / Register tab switcher */}
        <div className="mt-5 flex rounded-xl border border-slate-200 overflow-hidden bg-white">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`flex-1 py-2.5 text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
              mode === 'login'
                ? 'bg-red-700 text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <LogIn className="w-4 h-4" /> Login
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`flex-1 py-2.5 text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
              mode === 'register'
                ? 'bg-red-700 text-white'
                : 'text-slate-600 hover:bg-slate-50'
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
              <div className="text-xs text-rose-800 leading-relaxed font-medium">{error}</div>
            </div>
          )}
          {success && (
            <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start space-x-3">
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-800 font-medium">{success}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name — required for registration */}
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
                    placeholder="e.g. Avani A U"
                    required
                    className="block w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500 transition-all"
                  />
                </div>
              </div>
            )}

            {/* USN */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Student USN <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <CreditCard className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={usn}
                  onChange={(e) => setUsn(e.target.value)}
                  placeholder="e.g. 1SI23CS026 or 4SI23CS026"
                  required
                  className="block w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500 font-mono uppercase transition-all"
                />
              </div>
              {usn.length > 0 && (
                <p className={`mt-1 text-xs flex items-center gap-1 ${isValidUsn ? 'text-emerald-600' : 'text-amber-600'}`}>
                  <CheckCircle className="w-3.5 h-3.5" />
                  {isValidUsn ? 'Valid USN format' : 'Format: 1SI23CS026 or 4SI23CS026'}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                SIT Email (@sit.ac.in) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="1si23cs026@sit.ac.in"
                  required
                  className="block w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500 font-mono transition-all"
                />
              </div>
              {email.length > 0 && (
                <p className={`mt-1 text-xs flex items-center gap-1 ${hasSitDomain ? 'text-emerald-600' : 'text-rose-600'}`}>
                  <CheckCircle className="w-3.5 h-3.5" />
                  {hasSitDomain ? 'Valid @sit.ac.in domain' : '⚠️ Must end with @sit.ac.in'}
                </p>
              )}
            </div>

            {/* Branch Dropdown — register only */}
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Branch <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <select
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    required
                    className="block w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500 transition-all text-slate-800"
                  >
                    <option value="">Select Branch</option>
                    {BRANCH_OPTIONS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Semester Dropdown — register only */}
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Semester <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <GraduationCap className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    required
                    className="block w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500 transition-all text-slate-800"
                  >
                    <option value="">Select Semester</option>
                    {SEMESTER_OPTIONS.map((sem) => (
                      <option key={sem} value={sem}>
                        Semester {sem}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Password <span className="text-red-500">*</span>
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => setIsForgotOpen(true)}
                    className="text-xs font-semibold text-red-700 hover:underline"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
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

            {/* Confirm Password — register only */}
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
                : (mode === 'login' ? 'Login' : 'Create Account')}
            </button>
          </form>

          <div className="mt-5 text-center border-t border-slate-100 pt-4">
            <button
              onClick={onSwitchToTeacher}
              className="text-xs text-slate-500 hover:text-slate-800 transition-colors"
            >
              Are you a faculty member?{' '}
              <span className="font-semibold text-red-700">Faculty Sign In →</span>
            </button>
          </div>
        </div>
      </div>

      <ForgotPasswordModal
        isOpen={isForgotOpen}
        onClose={() => setIsForgotOpen(false)}
        initialEmail={email}
      />
    </div>
  );
};
