import React from 'react';

interface Props {
  type: 'category' | 'relevance';
  value: string;
}

export const ConfidenceBadge: React.FC<Props> = ({ type, value }) => {
  if (type === 'category') {
    switch (value) {
      case 'Above Average':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <span className="w-1.5 h-1.5 mr-1.5 bg-emerald-500 rounded-full"></span>
            Above Average
          </span>
        );
      case 'Average':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
            <span className="w-1.5 h-1.5 mr-1.5 bg-blue-500 rounded-full"></span>
            Average
          </span>
        );
      case 'Below Average':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            <span className="w-1.5 h-1.5 mr-1.5 bg-amber-500 rounded-full"></span>
            Below Average
          </span>
        );
      case 'Poor':
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">
            <span className="w-1.5 h-1.5 mr-1.5 bg-rose-500 rounded-full"></span>
            Poor
          </span>
        );
    }
  }

  // Relevance
  switch (value) {
    case 'Relevant':
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-300">
          ✓ Relevant
        </span>
      );
    case 'Partially Relevant':
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-300">
          ⚠ Partially Relevant
        </span>
      );
    case 'Irrelevant':
    default:
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-300">
          ✕ Irrelevant Content
        </span>
      );
  }
};
