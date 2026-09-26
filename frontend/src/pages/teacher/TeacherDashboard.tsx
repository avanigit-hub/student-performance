import React, { useState, useEffect } from 'react';
import { teacherApi } from '../../services/api';
import {
  UploadCloud,
  CheckCircle2,
  Clock,
  FileText,
  BookOpen,
  ClipboardList,
  RefreshCw,
} from 'lucide-react';

interface ResourceStatus {
  uploaded: boolean;
  filename: string | null;
  uploadedAt: string | null;
}

interface ResourcesStatus {
  questionPaper: ResourceStatus;
  answerScheme: ResourceStatus;
  textbook: ResourceStatus;
}

interface Props {
  onNavigate: (tab: string) => void;
}

export const TeacherDashboard: React.FC<Props> = ({ onNavigate }) => {
  const [status, setStatus] = useState<ResourcesStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await teacherApi.getResourceStatus();
      setStatus(res);
    } catch {
      setError('Could not load resource status. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStatus(); }, []);

  const resources = [
    {
      key: 'questionPaper',
      label: 'Test-1 Question Paper',
      icon: ClipboardList,
      data: status?.questionPaper,
      accept: 'PDF',
    },
    {
      key: 'answerScheme',
      label: 'Test-1 Answer Scheme',
      icon: FileText,
      data: status?.answerScheme,
      accept: 'PDF / Word',
    },
    {
      key: 'textbook',
      label: 'Structured Programming in C — Reference Textbook',
      icon: BookOpen,
      data: status?.textbook,
      accept: 'PDF',
    },
  ];

  const allUploaded = status
    ? status.questionPaper.uploaded && status.answerScheme.uploaded && status.textbook.uploaded
    : false;

  return (
    <div className="p-6 sm:p-8 max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-red-900 via-red-800 to-red-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-red-200 mb-1">
          Siddaganga Institute of Technology
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Teacher Dashboard
        </h1>
        <p className="mt-1 text-sm text-red-200">
          Structured Programming in C — Test 1 Resources
        </p>
      </div>

      {/* Resource Upload Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Test 1 Resources</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload the question paper, answer scheme, and reference textbook for students.
            </p>
          </div>
          <button
            onClick={fetchStatus}
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 transition-colors"
            title="Refresh status"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-7 h-7 border-3 border-red-600 border-t-transparent rounded-full animate-spin" />
            <span className="ml-3 text-sm text-slate-500">Loading resource status…</span>
          </div>
        ) : error ? (
          <div className="text-center py-10 text-rose-600 text-sm">{error}</div>
        ) : (
          <div className="space-y-4">
            {resources.map(({ key, label, icon: Icon, data, accept }) => (
              <div
                key={key}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50"
              >
                <div className="flex items-start sm:items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    data?.uploaded
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-200 text-slate-400'
                  }`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{label}</p>
                    {data?.uploaded ? (
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                        {data.filename}
                        {data.uploadedAt && (
                          <span className="ml-1 text-slate-400">· {data.uploadedAt}</span>
                        )}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Not uploaded yet · Accepts {accept}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => onNavigate('upload-materials')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors shrink-0 ${
                    data?.uploaded
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                      : 'bg-red-700 hover:bg-red-800 text-white shadow-sm'
                  }`}
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  {data?.uploaded ? 'Replace' : 'Upload'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Resource Status Summary */}
      {!loading && !error && status && (
        <div className={`rounded-2xl border p-5 ${
          allUploaded
            ? 'border-emerald-200 bg-emerald-50'
            : 'border-amber-200 bg-amber-50'
        }`}>
          <div className="flex items-center gap-3">
            {allUploaded ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <Clock className="w-5 h-5 text-amber-600 shrink-0" />
            )}
            <div>
              <p className={`text-sm font-bold ${allUploaded ? 'text-emerald-800' : 'text-amber-800'}`}>
                {allUploaded
                  ? 'All resources uploaded — students can now access Test 1 materials.'
                  : 'Some resources are missing — students cannot start evaluations until all three are uploaded.'}
              </p>
              <div className="flex gap-3 mt-2">
                {[
                  { label: 'Question Paper', ok: status.questionPaper.uploaded },
                  { label: 'Answer Scheme',  ok: status.answerScheme.uploaded },
                  { label: 'Textbook',       ok: status.textbook.uploaded },
                ].map(({ label, ok }) => (
                  <span
                    key={label}
                    className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                      ok
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {ok ? '✓' : '○'} {label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
