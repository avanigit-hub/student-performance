import React from 'react';
import { X, Download, FileText, BookOpen } from 'lucide-react';
import { materialsApi } from '../../services/api';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subject: string;
  fileName: string;
  type: string;
  materialId?: string;
  previewText?: string;
}

export const FilePreviewModal: React.FC<Props> = ({
  isOpen,
  onClose,
  title,
  subject,
  fileName,
  type,
  materialId,
  previewText,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200 transform transition-all">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/80">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
              {type === 'textbook' ? <BookOpen className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 text-base">{title}</h3>
              <p className="text-xs text-slate-500">{subject} • {fileName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 max-h-[60vh] overflow-y-auto">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Document Text Preview
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-sm text-slate-700 font-mono whitespace-pre-wrap leading-relaxed">
            {previewText || 'No preview text extracted yet for this document.'}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
          <span className="text-xs text-slate-500">Structured Programming in C Resource</span>
          <div className="flex space-x-2">
            {materialId && (
              <a
                href={materialsApi.getDownloadUrl(materialId)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors shadow-xs"
              >
                <Download className="w-3.5 h-3.5 mr-1.5" />
                Download Document
              </a>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-brand-600 text-white hover:bg-brand-700 transition-colors shadow-xs"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
