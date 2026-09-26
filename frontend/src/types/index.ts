export type UserRole = 'student' | 'teacher';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  usn?: string;
  studentId?: string;
  branch?: string;
  semester?: string;
  department?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Material {
  id: string;
  teacherId: string;
  teacherName: string;
  subject: string;
  title: string;
  type: 'textbook' | 'scheme';
  fileName: string;
  fileUrl: string;
  fileSize: number;
  uploadedAt: string;
}

export interface QuestionEvaluation {
  questionNumber: number;
  question: string;
  maximumMarks: number;
  teacherMarks: number;
  studentAnswer: string;
  relevance: 'Relevant' | 'Partially Relevant' | 'Irrelevant';
  status?: 'Correct' | 'Partially Correct' | 'Needs Verification';
  mistake?: string | null;
  whyWrong?: string | null;
  concept?: string | null;
  missingAspects?: string | null;
  improvement?: string | null;
  correctPoints: string[];
  incorrectPoints: string[];
  missingPoints: string[];
  irrelevantContent?: string | null;
  reasonForLowMarks: string;
  improvementSuggestions: string[];
  betterAnswerStructure: string;
  isLongWrongAnswer: boolean;
  longWrongAnswerExplanation?: string | null;
}

export interface Evaluation {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  subject: string;
  questionPaperName: string;
  textbookName: string;
  schemeName: string;
  answerSheetName: string;
  totalMarks: number;
  maximumMarks: number;
  percentage: number;
  performanceCategory: 'Above Average' | 'Average' | 'Below Average' | 'Poor';
  strengths: string[];
  areasForImprovement: string[];
  personalizedRecommendations: string[];
  questions: QuestionEvaluation[];
  createdAt: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
}

export interface PerformanceThresholds {
  aboveAverage: number;
  average: number;
  belowAverage: number;
  poor: number;
}

export interface TeacherDashboardMetrics {
  totalStudents: number;
  studentsAboveAverage: number;
  studentsAverage: number;
  studentsBelowAverage: number;
  studentsPoor: number;
  totalEvaluations: number;
  uploadedMaterialsCount: number;
  averageClassPercentage: number;
  performanceDistribution: Record<string, number>;
  thresholds: PerformanceThresholds;
}

export interface StudentPerformanceSummary {
  studentId: string;
  studentName: string;
  studentEmail: string;
  totalEvaluations: number;
  averageMarks: number;
  averagePercentage: number;
  category: string;
  recentSubject?: string;
  recentMarks?: string;
  recentDate?: string;
}
