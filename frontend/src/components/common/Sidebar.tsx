import React from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  UploadCloud,
  FileText,
  BarChart3,
  Bot,
  UserCheck,
  History,
  Sliders,
  LogOut,
  FolderOpen
} from 'lucide-react';

interface Props {
  currentTab: string;
  onSelectTab: (tab: string) => void;
}

export const Sidebar: React.FC<Props> = ({ currentTab, onSelectTab }) => {
  const { role, logout } = useAuth();

  const teacherNav = [
    { id: 'dashboard',           label: 'Dashboard',         icon: LayoutDashboard },
    { id: 'upload-materials',    label: 'Upload Resources',  icon: UploadCloud },
    { id: 'material-management', label: 'Manage Resources',  icon: FolderOpen },
    { id: 'profile',             label: 'Profile & Settings', icon: Sliders },
  ];

  const studentNav = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'reference-materials', label: 'Test 1 Resources', icon: FileText },
    { id: 'submit-answer-sheet', label: 'Submit Answer Sheet', icon: UploadCloud },
    { id: 'ai-evaluation', label: 'AI Evaluation & Feedback', icon: Bot },
    { id: 'performance', label: 'Performance', icon: BarChart3 },
    { id: 'feedback-history', label: 'Feedback History', icon: History },
    { id: 'profile', label: 'Profile', icon: UserCheck },
  ];

  const navItems = role === 'teacher' ? teacherNav : studentNav;

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between min-h-[calc(100vh-4rem)] p-4 shrink-0">
      <div>
        <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          {role === 'teacher' ? 'Faculty Portal' : 'Student Portal'}
        </div>
        <nav className="mt-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all text-left ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 font-semibold shadow-xs border border-brand-200/60'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-brand-600' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Logout button at bottom */}
      <div className="pt-4 border-t border-slate-100">
        <button
          onClick={logout}
          className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl font-medium text-sm text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors text-left"
        >
          <LogOut className="w-4 h-4 text-slate-400 group-hover:text-rose-600" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};
