import React from 'react';
import { Lock } from 'lucide-react';

// This page is no longer accessible to teachers.
// Student performance data is private to each student.
export const StudentPerformance: React.FC<{ onSelectStudent?: (_: string) => void }> = () => {
  return (
    <div className="p-12 text-center">
      <Lock className="w-12 h-12 text-slate-300 mx-auto mb-3" />
      <h3 className="text-base font-bold text-slate-800">Access Restricted</h3>
      <p className="text-xs text-slate-500 mt-1">
        Student performance data is private to each student.
      </p>
    </div>
  );
};
