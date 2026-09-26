import React, { useState, useEffect } from 'react';
import { teacherApi } from '../../services/api';
import {
  UploadCloud,
  FileCheck,
  BookOpen,
  FileText,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Loader2,
} from 'lucide-react';

interface ResourceStatus {
  uploaded: boolean;
  filename: string | null;
  uploadedAt: string | null;
}

interface Resources {
  questionPaper: ResourceStatus;
  answerScheme: ResourceStatus;
  textbook: ResourceStatus;
}

export const UploadMaterials: React.FC<{ onSuccess?: () => void }> = ({ onSuccess }) => {
  const [resources, setResources] = useState<Resources | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = async () => {
    try {
      const status = await teacherApi.getResourceStatus();
      setResources(status);
    } catch {
      setError('Failed to load resource status. Please refresh.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStatus(); }, []);

  const handleUpload = async (
    type: 'questionPaper' | 'answerScheme' | 'textbook',
    file: File
  ) => {
    setUploading(type);
    setError(null);
    setSuccessMsg(null);
    try {
      if (type === 'questionPaper') await teacherApi.uploadQuestionPaper(file);
      else if (type === 'answerScheme') await teacherApi.uploadAnswerScheme(file);
      else await teacherApi.uploadTextbook(file);

      const labels: Record<string, string> = {
        questionPaper: 'Question Paper',
        answerScheme: 'Answer Scheme',
        textbook: 'Textbook',
      };
      setSuccessMsg(`${labels[type]} uploaded successfully!`);
      await fetchStatus();
      onSuccess?.();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Upload failed. Please try again.');
    } finally {
      setUploading(null);
    }
  };

  const UploadCard: React.FC<{
    id: 'questionPaper' | 'answerScheme' | 'textbook';
    label: string;
    icon: React.ReactNode;
    accept: string;
    hint: string;
    status: ResourceStatus | undefined;
  }> = ({ id, label, icon, accept, hint, status }) => {
    const isUploading = uploading === id;
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-red-700 flex items-center justify-center">
              {icon}
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">{label}</h3>
              <p className="text-xs text-slate-500">{hint}</p>
            </div>
          </div>
          {status?.uploaded ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" /> Uploaded
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full shrink-0">
              Not uploaded
            </span>
          )}
        </div>

        {status?.uploaded && (
          <div className="text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
            <span className="font-medium text-slate-700">{status.filename}</span>
            {status.uploadedAt && <span className="ml-2 text-slate-400">· {status.uploadedAt}</span>}
          </div>
        )}

        <label className={`flex items-center justify-center gap-2 w-full py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all
          ${isUploading
            ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
            : status?.uploaded
              ? 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100'
              : 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100'
          }`}
        >
          <input
            type="file"
            accept={accept}
            className="hidden"
            disabled={isUploading}
            onChange={(e) => {
              if (e.target.files?.[0]) handleUpload(id, e.target.files[0]);
            }}
          />
          {isUploading ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Uploading…</>
          ) : status?.uploaded ? (
            <><RefreshCw className="w-4 h-4" /> Replace File</>
          ) : (
            <><UploadCloud className="w-4 h-4" /> Upload {label}</>
          )}
        </label>
      </div>
    );
  };

  return (
    <div className="p-6 sm:p-8 max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Test 1 Resources
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Upload the Test-1 materials for <strong>Structured Programming in C</strong>. Students can submit their answer sheets only after all three resources are available.
        </p>
      </div>

      {/* Feedback messages */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-xs text-rose-800 font-medium">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          {error}
        </div>
      )}
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-xs text-emerald-800 font-medium">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          {successMsg}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-3 py-8 text-sm text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-brand-600" />
          Loading resource status…
        </div>
      ) : (
        <div className="space-y-4">
          <UploadCard
            id="questionPaper"
            label="Question Paper"
            icon={<FileText className="w-5 h-5" />}
            accept=".pdf,.doc,.docx"
            hint="Test-1 question paper (PDF or Word)"
            status={resources?.questionPaper}
          />
          <UploadCard
            id="answerScheme"
            label="Answer Scheme"
            icon={<FileCheck className="w-5 h-5" />}
            accept=".pdf,.doc,.docx"
            hint="Marking scheme / evaluation rubric (PDF or Word)"
            status={resources?.answerScheme}
          />
          <UploadCard
            id="textbook"
            label="Structured Programming in C — Textbook"
            icon={<BookOpen className="w-5 h-5" />}
            accept=".pdf,.doc,.docx"
            hint="Reference textbook for conceptual evaluation (PDFor Word)"
            status={resources?.textbook}
          />
        </div>
      )}
    </div>
  );
};
