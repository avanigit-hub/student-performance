import React, { useState, useEffect } from 'react';
import { materialsApi } from '../../services/api';
import { Material } from '../../types';
import { FilePreviewModal } from '../../components/common/FilePreviewModal';
import {
  FileText,
  BookOpen,
  FileCheck,
  Download,
  Eye,
  Trash2,
  Search,
  Sparkles,
  Inbox
} from 'lucide-react';

interface Props {
  onNavigateUpload: () => void;
}

export const MaterialManagement: React.FC<Props> = ({ onNavigateUpload }) => {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Preview state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState<{
    id: string;
    title: string;
    subject: string;
    fileName: string;
    type: string;
    previewText: string;
  } | null>(null);

  const fetchMaterials = async () => {
    setLoading(true);
    try {
      const data = await materialsApi.getMaterials();
      setMaterials(data);
    } catch (err) {
      console.error('Error loading materials:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, []);

  const handlePreview = async (mat: Material) => {
    try {
      const p = await materialsApi.previewMaterial(mat.id);
      setPreviewData(p);
      setPreviewOpen(true);
    } catch (err) {
      alert('Could not preview document');
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;
    try {
      await materialsApi.deleteMaterial(id);
      setMaterials((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      alert('Failed to delete material');
    }
  };

  const filtered = materials.filter(
    (m) =>
      m.title.toLowerCase().includes(search.toLowerCase()) ||
      m.fileName.toLowerCase().includes(search.toLowerCase()) ||
      m.subject.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold mb-2 border border-indigo-200">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Curriculum Inventory</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Manage Reference Materials
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review, preview, download, or delete reference textbooks and marking schemes.
          </p>
        </div>

        <button
          onClick={onNavigateUpload}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-colors shadow-xs"
        >
          + Upload New Document
        </button>
      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-card max-w-md">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search material by title, subject, or filename..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs placeholder-slate-400 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-card overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-sm font-medium text-slate-500">Loading course materials...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Inbox className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">No Materials Uploaded</h3>
            <p className="text-xs text-slate-500 mt-1">Upload reference textbooks and schemes of evaluation to assist AI evaluation.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                  <th className="py-4 px-6">Document Details</th>
                  <th className="py-4 px-6">Subject</th>
                  <th className="py-4 px-6">Type</th>
                  <th className="py-4 px-6">File Size</th>
                  <th className="py-4 px-6">Upload Date</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((m) => {
                  const isTextbook = m.type === 'textbook';
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              isTextbook
                                ? 'bg-brand-100 text-brand-700'
                                : 'bg-indigo-100 text-indigo-700'
                            }`}
                          >
                            {isTextbook ? <BookOpen className="w-4 h-4" /> : <FileCheck className="w-4 h-4" />}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 text-sm">{m.title}</div>
                            <div className="text-[11px] font-mono text-slate-500">{m.fileName}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 font-medium text-slate-700">{m.subject}</td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isTextbook
                              ? 'bg-brand-50 text-brand-700 border border-brand-200'
                              : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          }`}
                        >
                          {isTextbook ? 'Textbook' : 'Scheme'}
                        </span>
                      </td>
                      <td className="py-4 px-6 font-mono text-slate-500">{(m.fileSize / 1024).toFixed(1)} KB</td>
                      <td className="py-4 px-6 text-slate-500">{m.uploadedAt}</td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => handlePreview(m)}
                            title="Preview Content"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <a
                            href={materialsApi.getDownloadUrl(m.id)}
                            target="_blank"
                            rel="noreferrer"
                            title="Download"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                          <button
                            onClick={() => handleDelete(m.id, m.title)}
                            title="Delete"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {previewData && (
        <FilePreviewModal
          isOpen={previewOpen}
          onClose={() => setPreviewOpen(false)}
          title={previewData.title}
          subject={previewData.subject}
          fileName={previewData.fileName}
          type={previewData.type}
          materialId={previewData.id}
          previewText={previewData.previewText}
        />
      )}
    </div>
  );
};
