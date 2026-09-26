import React, { useState, useEffect } from 'react';
import { testsApi, Test1ResourcesResponse, Test1ResourceItem } from '../../services/api';
import {
  FileText,
  FileCheck,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Eye,
  Download,
  Loader2,
  Sparkles,
  RefreshCw,
} from 'lucide-react';

export const ReferenceMaterials: React.FC = () => {
  const [resources, setResources] = useState<Test1ResourcesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchResources = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await testsApi.getTest1Resources();
      setResources(data);
    } catch (err: any) {
      console.error('Error fetching Test-1 resources:', err);
      setError('Could not connect to backend to verify resource status.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, []);

  const ResourceCard: React.FC<{
    title: string;
    description: string;
    icon: React.ReactNode;
    item: Test1ResourceItem | undefined;
    resourceType: 'question_paper' | 'answer_scheme' | 'textbook';
  }> = ({ title, description, icon, item, resourceType }) => {
    const isUploaded = Boolean(item?.uploaded);

    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between space-y-5 transition-all hover:shadow-md">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-11 h-11 rounded-xl bg-red-50 text-red-700 flex items-center justify-center shrink-0">
                {icon}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">{title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{description}</p>
              </div>
            </div>

            {isUploaded ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" /> Available
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full shrink-0">
                Not uploaded yet
              </span>
            )}
          </div>

          {/* Details if uploaded */}
          {isUploaded && item ? (
            <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
              <div>
                <span className="text-slate-500 font-medium">File: </span>
                <span className="font-semibold text-slate-800 font-mono">{item.filename || item.originalName}</span>
              </div>
              {item.uploadedAt && (
                <div>
                  <span className="text-slate-500 font-medium">Uploaded: </span>
                  <span className="text-slate-700">{item.uploadedAt}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-4 p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/60 text-xs text-amber-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Not uploaded by teacher yet.</span>
            </div>
          )}
        </div>

        {/* Action buttons */}
        {isUploaded ? (
          <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
            <a
              href={testsApi.getViewUrl(resourceType)}
              target="_blank"
              rel="noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View</span>
            </a>
            <a
              href={testsApi.getDownloadUrl(resourceType)}
              download
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </a>
          </div>
        ) : (
          <div className="text-xs text-slate-400 italic pt-2 border-t border-slate-100 text-center">
            Resource will become viewable once uploaded by your teacher.
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="p-6 sm:p-8 max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-red-50 text-red-700 text-xs font-semibold mb-2 border border-red-200">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Structured Programming in C</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Test 1 Resources
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Access official Test-1 materials uploaded by your faculty for exam preparation and answer sheet evaluation.
          </p>
        </div>

        <button
          onClick={fetchResources}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 transition-colors self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Status
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-xs text-rose-800 font-medium">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-red-700 mx-auto" />
          <p className="text-sm font-medium text-slate-500">Checking Test 1 resources availability...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <ResourceCard
            title="Question Paper"
            description="Test-1 official examination questions"
            icon={<FileText className="w-5 h-5" />}
            item={resources?.questionPaper}
            resourceType="question_paper"
          />
          <ResourceCard
            title="Answer Scheme"
            description="Teacher-provided rubric & expected points"
            icon={<FileCheck className="w-5 h-5" />}
            item={resources?.answerScheme}
            resourceType="answer_scheme"
          />
          <ResourceCard
            title="Reference Textbook"
            description="Structured Programming in C concepts"
            icon={<BookOpen className="w-5 h-5" />}
            item={resources?.textbook}
            resourceType="textbook"
          />
        </div>
      )}
    </div>
  );
};
