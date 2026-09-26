import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogOut, Sparkles } from 'lucide-react';

interface Props {
  onToggleSidebar?: () => void;
}

export const Navbar: React.FC<Props> = () => {
  const { user, role, logout } = useAuth();

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Brand Logo & Name */}
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-xl bg-white p-1 border border-slate-200 shadow-xs flex items-center justify-center">
              <img
                src="/sit-logo.png"
                alt="SIT Tumkur Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg text-slate-900 tracking-tight">SIT Evaluation System</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                  <Sparkles className="w-3 h-3 mr-1 text-red-600" />
                  Structured Programming in C
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">Siddaganga Institute of Technology</p>
            </div>
          </div>

          {/* User Profile & Actions */}
          {user && (
            <div className="flex items-center space-x-4">
              <div className="text-right hidden sm:block">
                <div className="text-sm font-semibold text-slate-800">{user.name}</div>
                <div className="text-xs text-slate-500 flex items-center justify-end space-x-1">
                  <span className="capitalize font-medium text-brand-700">[{role}]</span>
                  {(user.usn || user.studentId) && <span>• <strong className="font-mono text-slate-700">{user.usn || user.studentId}</strong></span>}
                  {user.branch && <span className="hidden md:inline text-slate-400">• {user.branch}</span>}
                </div>
              </div>

              <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-sm border border-brand-200 shadow-xs">
                {user.name.charAt(0).toUpperCase()}
              </div>

              <button
                onClick={logout}
                title="Logout"
                className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
