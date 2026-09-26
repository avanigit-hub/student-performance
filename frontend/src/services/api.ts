import axios from 'axios';
import {
  User,
  Material,
  Evaluation,
  ChatMessage,
} from '../types';

const API_BASE = 'http://127.0.0.1:8000/api';

export const apiClient = axios.create({
  baseURL: API_BASE,
});

// Interceptor to inject JWT Bearer token
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('sit_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authApi = {
  loginStudent: async (name: string, usn: string, email: string, password: string) => {
    const res = await apiClient.post<{ access_token: string; user: User }>('/auth/student/login', {
      name, usn, email, password,
    });
    return res.data;
  },
  loginTeacher: async (email: string, password: string) => {
    const res = await apiClient.post<{ access_token: string; user: User }>('/auth/teacher/login', {
      email, password,
    });
    return res.data;
  },
  registerStudent: async (name: string, usn: string, email: string, branch: string, semester: string, password: string) => {
    const res = await apiClient.post<{ access_token: string; user: User }>('/auth/student/register', {
      name, usn, email, branch, semester, password,
    });
    return res.data;
  },
  registerTeacher: async (name: string, email: string, password: string) => {
    const res = await apiClient.post<{ access_token: string; user: User }>('/auth/teacher/register', {
      name, email, password,
    });
    return res.data;
  },
  forgotPassword: async (email: string) => {
    const res = await apiClient.post<{ message: string; success: boolean }>('/auth/forgot-password', {
      email,
    });
    return res.data;
  },
  resetPassword: async (token: string, newPassword: string, confirmPassword: string) => {
    const res = await apiClient.post<{ message: string; success: boolean }>('/auth/reset-password', {
      token, newPassword, confirmPassword,
    });
    return res.data;
  },
  getMe: async () => {
    const res = await apiClient.get<User>('/auth/me');
    return res.data;
  },
};

// Materials API
export const materialsApi = {
  getMaterials: async (type?: string, subject?: string) => {
    const params: Record<string, string> = {};
    if (type) params.material_type = type;
    if (subject) params.subject = subject;
    const res = await apiClient.get<Material[]>('/materials', { params });
    return res.data;
  },
  uploadMaterial: async (formData: FormData) => {
    const res = await apiClient.post<Material>('/materials/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  previewMaterial: async (id: string) => {
    const res = await apiClient.get<{
      id: string;
      title: string;
      subject: string;
      fileName: string;
      type: string;
      previewText: string;
    }>(`/materials/${id}/preview`);
    return res.data;
  },
  deleteMaterial: async (id: string) => {
    const res = await apiClient.delete(`/materials/${id}`);
    return res.data;
  },
  getDownloadUrl: (id: string) => `${API_BASE}/materials/${id}/download`,
};

// Evaluation API
export const evaluationApi = {
  extractOcr: async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await apiClient.post<{
      filename: string;
      pageCount: number;
      extractedText: string;
      hasText: boolean;
    }>('/evaluation/ocr-extract', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  analyzeEvaluation: async (formData: FormData) => {
    const res = await apiClient.post<Evaluation>('/evaluation/analyze', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  getEvaluation: async (id: string) => {
    const res = await apiClient.get<Evaluation>(`/evaluation/${id}`);
    return res.data;
  },
  // Always fetches the logged-in student's own evaluations — no studentId param needed
  getMyEvaluations: async () => {
    const res = await apiClient.get<Evaluation[]>('/evaluation/my/all');
    return res.data;
  },
};

// Tests & Resources API
export interface Test1ResourceItem {
  uploaded: boolean;
  filename: string | null;
  originalName: string | null;
  uploadedAt: string | null;
  viewUrl: string | null;
  downloadUrl: string | null;
}

export interface Test1ResourcesResponse {
  testId: string;
  subject: string;
  questionPaper: Test1ResourceItem;
  answerScheme: Test1ResourceItem;
  textbook: Test1ResourceItem;
}

export const testsApi = {
  getTest1Resources: async (): Promise<Test1ResourcesResponse> => {
    const res = await apiClient.get<Test1ResourcesResponse>('/tests/test-1/resources');
    return res.data;
  },
  getViewUrl: (resourceType: string) => `${API_BASE}/tests/test-1/resources/${resourceType}/view`,
  getDownloadUrl: (resourceType: string) => `${API_BASE}/tests/test-1/resources/${resourceType}/download`,
};

// Chatbot API
export const chatApi = {
  sendMessage: async (evaluationId: string, message: string) => {
    const res = await apiClient.post<{
      role: 'assistant';
      content: string;
      evaluationId: string;
      timestamp: string;
    }>('/chat', { evaluationId, message });
    return res.data;
  },
  getHistory: async (evaluationId: string) => {
    const res = await apiClient.get<ChatMessage[]>(`/chat/${evaluationId}`);
    return res.data;
  },
};

// Teacher API — resource management only, no student data
export const teacherApi = {
  getResourceStatus: async () => {
    const res = await apiClient.get<{
      questionPaper: { uploaded: boolean; filename: string | null; uploadedAt: string | null };
      answerScheme:  { uploaded: boolean; filename: string | null; uploadedAt: string | null };
      textbook:      { uploaded: boolean; filename: string | null; uploadedAt: string | null };
    }>('/teacher/resources/status');
    return res.data;
  },
  uploadQuestionPaper: async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await apiClient.post('/teacher/resources/question-paper', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  uploadAnswerScheme: async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await apiClient.post('/teacher/resources/answer-scheme', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  uploadTextbook: async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await apiClient.post('/teacher/resources/textbook', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
};

// Student API
export const studentApi = {
  getDashboard: async () => {
    const res = await apiClient.get<{
      student: { name: string; studentId: string; email: string; department: string };
      metrics: {
        totalEvaluations: number;
        averageMarks: number;
        averagePercentage: number;
        performanceCategory: string;
        thresholds: { aboveAverage: number; average: number; belowAverage: number; poor: number };
      };
      recentEvaluation: {
        id: string | null;
        subject: string;
        marks: string;
        percentage: number;
        category: string;
        date: string;
      };
      improvementSuggestions: string[];
    }>('/student/dashboard');
    return res.data;
  },
  getPerformance: async () => {
    const res = await apiClient.get<{
      overallPercentage: number;
      performanceCategory: string;
      totalEvaluations: number;
      questionsAttempted: number;
      questionsWithLowMarks: number;
      questionsWithHighMarks: number;
      marksByQuestion: Array<{ question: string; teacherMarks: number; maximumMarks: number; relevance: string }>;
      subjectPerformance: Array<{ subject: string; score: number; marks: string }>;
      performanceTrend: Array<{ date: string; percentage: number; subject: string }>;
      conceptAccuracyRatio: { correctConcepts: number; incorrectConcepts: number; missingConcepts: number };
    }>('/student/performance');
    return res.data;
  },
};
