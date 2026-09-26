import React, { useState, useEffect } from 'react';
import { testsApi, evaluationApi, Test1ResourcesResponse } from '../../services/api';
import { Evaluation } from '../../types';
import {
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  FileText,
  BookOpen,
  FileCheck,
  Loader2,
  RefreshCw,
  Edit3,
  Check,
} from 'lucide-react';

interface Props {
  onStartProcessing: (triggerPromise: () => Promise<Evaluation>) => void;
}

export const AnswerEvaluationWorkflow: React.FC<Props> = ({ onStartProcessing }) => {
  const [answerSheet, setAnswerSheet] = useState<File | null>(null);
  const [resources, setResources] = useState<Test1ResourcesResponse | null>(null);
  const [resourcesLoading, setResourcesLoading] = useState(true);

  // OCR Extraction State
  const [extractingOcr, setExtractingOcr] = useState(false);
  const [ocrCompleted, setOcrCompleted] = useState(false);
  const [extractedText, setExtractedText] = useState<string>('');
  const [pageCount, setPageCount] = useState<number>(1);
  const [ocrError, setOcrError] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);

  const fetchResources = async () => {
    setResourcesLoading(true);
    try {
      const data = await testsApi.getTest1Resources();
      setResources(data);
    } catch {
      setResources(null);
    } finally {
      setResourcesLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, []);

  const allResourcesReady = Boolean(
    resources?.questionPaper?.uploaded &&
    resources?.answerScheme?.uploaded &&
    resources?.textbook?.uploaded
  );

  // Handle Answer Sheet Selection & Trigger OCR extraction
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    setAnswerSheet(file);
    setError(null);
    setOcrError(null);
    setOcrCompleted(false);

    // Run OCR extraction
    setExtractingOcr(true);
    try {
      const res = await evaluationApi.extractOcr(file);
      setExtractedText(res.extractedText || '');
      setPageCount(res.pageCount || 1);
      setOcrCompleted(true);
    } catch (err: any) {
      setOcrError(
        'Could not automatically perform OCR on this file. You can enter or paste your answer text directly in the box below.'
      );
      setExtractedText('');
      setOcrCompleted(true);
    } finally {
      setExtractingOcr(false);
    }
  };

  // Submit Answer Sheet + Verified Text to Evaluation Pipeline
  const handleConfirmAndAnalyze = () => {
    if (!answerSheet) {
      setError('Please upload your scanned answer sheet (PDF) first.');
      return;
    }
    if (!allResourcesReady) {
      setError('Test-1 resources (Question Paper, Answer Scheme, Textbook) have not all been uploaded by the teacher yet.');
      return;
    }
    if (!extractedText.trim()) {
      setError('Answer text cannot be empty. Please verify or type your answer content before submitting.');
      return;
    }

    setError(null);

    const formData = new FormData();
    formData.append('subject', 'Structured Programming in C');
    formData.append('answer_sheet', answerSheet);
    formData.append('verified_text', extractedText.trim());

    onStartProcessing(() => evaluationApi.analyzeEvaluation(formData));
  };

  return (
    <div className="p-6 sm:p-8 max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-red-50 text-red-700 text-xs font-semibold mb-2 border border-red-200">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Structured Programming in C · Test 1</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Submit Answer Sheet
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Upload your scanned answer paper. The system will extract your answers via OCR, allow you to verify C programming syntax, and evaluate them against the teacher's Test 1 materials.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center space-x-3 text-xs text-rose-800 font-medium">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Test-1 Teacher Resources Status */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-800">Test 1 Resources (Faculty Uploaded)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              These are loaded from MongoDB and used directly during evaluation.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchResources}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            title="Refresh resource status"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {resourcesLoading ? (
          <div className="flex items-center gap-2 text-xs text-slate-500 py-3">
            <Loader2 className="w-4 h-4 animate-spin text-red-700" />
            Verifying resource availability from backend…
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <FileText className="w-4 h-4 text-slate-500" />
                <span className="text-xs font-semibold text-slate-800">Question Paper</span>
              </div>
              {resources?.questionPaper?.uploaded ? (
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Check className="w-3 h-3" /> Ready
                </span>
              ) : (
                <span className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                  Missing
                </span>
              )}
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <FileCheck className="w-4 h-4 text-slate-500" />
                <span className="text-xs font-semibold text-slate-800">Answer Scheme</span>
              </div>
              {resources?.answerScheme?.uploaded ? (
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Check className="w-3 h-3" /> Ready
                </span>
              ) : (
                <span className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                  Missing
                </span>
              )}
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <BookOpen className="w-4 h-4 text-slate-500" />
                <span className="text-xs font-semibold text-slate-800">C Textbook</span>
              </div>
              {resources?.textbook?.uploaded ? (
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Check className="w-3 h-3" /> Ready
                </span>
              ) : (
                <span className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                  Missing
                </span>
              )}
            </div>
          </div>
        )}

        {!resourcesLoading && !allResourcesReady && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Teacher has not finished uploading all Test-1 resources. You can still upload and inspect your answer paper, but evaluation requires all resources.
            </span>
          </div>
        )}
      </div>

      {/* Step 1: Upload Answer Sheet File */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="w-6 h-6 rounded-full bg-red-100 text-red-700 font-bold text-xs flex items-center justify-center">
              1
            </span>
            <h2 className="text-sm font-bold text-slate-900">Upload Scanned Answer Sheet (PDF / Image)</h2>
          </div>
          {answerSheet && (
            <span className="text-xs text-emerald-700 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> File Selected
            </span>
          )}
        </div>

        <label className="border-2 border-dashed border-slate-300 hover:border-red-500 bg-slate-50/60 hover:bg-red-50/20 rounded-xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center">
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handleFileChange}
            className="hidden"
          />
          {answerSheet ? (
            <div className="space-y-1">
              <div className="flex items-center justify-center space-x-2 text-sm font-semibold text-red-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span className="font-mono">{answerSheet.name}</span>
              </div>
              <p className="text-xs text-slate-400">Click to choose a different file</p>
            </div>
          ) : (
            <div className="space-y-1">
              <UploadCloud className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">
                Click to browse or drop your scanned answer sheet
              </p>
              <p className="text-xs text-slate-400">
                PDF format (scanned handwritten pages accepted)
              </p>
            </div>
          )}
        </label>
      </div>

      {/* Step 2: OCR Extraction & Verification Text Area */}
      {extractingOcr && (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-red-700 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">
            Processing scanned PDF and running OCR extraction…
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Detecting page markers and preserving C programming symbols (; {'{}'} () [] * & == != ++ -- #)
          </p>
        </div>
      )}

      {ocrCompleted && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="w-6 h-6 rounded-full bg-red-100 text-red-700 font-bold text-xs flex items-center justify-center">
                2
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Verify & Correct Extracted Answer Text
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Handwritten C programs may have OCR uncertainties. Verify syntax (semicolons, braces, pointer asterisks) below.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg border border-slate-200">
              {pageCount} Page{pageCount > 1 ? 's' : ''} Detected
            </span>
          </div>

          {ocrError && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
              {ocrError}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
              <span className="font-semibold flex items-center gap-1 text-slate-700">
                <Edit3 className="w-3.5 h-3.5" /> Extracted Answer (Editable)
              </span>
              <span className="text-[11px] text-slate-400">
                Preserves C symbols: ; {'{}'} () [] * & == != &lt; &gt; ++ -- #
              </span>
            </div>

            <textarea
              rows={12}
              value={extractedText}
              onChange={(e) => setExtractedText(e.target.value)}
              placeholder="Paste or type your handwritten answer text here if not automatically detected from the scan..."
              className="w-full p-4 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500 transition-all leading-relaxed"
            />
          </div>

          <p className="text-xs text-slate-400 italic">
            Tip: You can edit or re-format any question numbers (e.g. Q1, Q2) to ensure the AI evaluates each question accurately against the Question Paper.
          </p>
        </div>
      )}

      {/* Step 3: Confirm & Analyze Button */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-red-950 p-6 sm:p-8 rounded-3xl text-white shadow-xl flex flex-col sm:flex-row justify-between items-center gap-6">
        <div className="space-y-1 text-center sm:text-left">
          <span className="text-xs font-bold uppercase tracking-wider text-red-400">Final Step</span>
          <h2 className="text-xl sm:text-2xl font-black">Ready to Evaluate My Answer Sheet</h2>
          <p className="text-xs text-slate-300 max-w-xl">
            The AI will evaluate each question against the teacher's Question Paper, Answer Scheme, and Structured Programming in C Textbook.
          </p>
        </div>

        <button
          onClick={handleConfirmAndAnalyze}
          disabled={!answerSheet || !ocrCompleted || !allResourcesReady}
          className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-base shadow-lg shadow-red-600/30 transition-all flex items-center justify-center space-x-2 shrink-0"
        >
          <span>Confirm & Analyze</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
