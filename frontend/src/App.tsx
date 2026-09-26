import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/common/Navbar';
import { Sidebar } from './components/common/Sidebar';

// Public pages
import { LandingPage } from './pages/public/LandingPage';
import { StudentLogin } from './pages/public/StudentLogin';
import { TeacherLogin } from './pages/public/TeacherLogin';
import { ResetPassword } from './pages/public/ResetPassword';

// Student pages
import { StudentDashboard } from './pages/student/StudentDashboard';
import { ReferenceMaterials } from './pages/student/ReferenceMaterials';
import { AnswerEvaluationWorkflow } from './pages/student/AnswerEvaluationWorkflow';
import { ProcessingScreen } from './pages/student/ProcessingScreen';
import { EvaluationResults } from './pages/student/EvaluationResults';
import { StudentAnalytics } from './pages/student/StudentAnalytics';
import { EvaluationHistory } from './pages/student/EvaluationHistory';
import { StudentProfile } from './pages/student/StudentProfile';

// Teacher pages
import { TeacherDashboard } from './pages/teacher/TeacherDashboard';
import { UploadMaterials } from './pages/teacher/UploadMaterials';
import { MaterialManagement } from './pages/teacher/MaterialManagement';
import { TeacherProfile } from './pages/teacher/TeacherProfile';

import { Evaluation } from './types';
import { evaluationApi } from './services/api';

const AppContent: React.FC = () => {
  const { user, role, loading } = useAuth();

  // Public navigation
  const [publicView, setPublicView] = useState<'landing' | 'student-login' | 'teacher-login' | 'reset-password'>('landing');
  const [resetToken, setResetToken] = useState<string | null>(null);

  // Authenticated tab navigation
  const [currentTab, setCurrentTab] = useState('dashboard');

  // Selected Evaluation for viewing
  const [selectedEvaluation, setSelectedEvaluation] = useState<Evaluation | null>(null);

  // Processing state for 5-step evaluation workflow
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingTrigger, setProcessingTrigger] = useState<(() => Promise<Evaluation>) | null>(null);

  // Check URL query parameters for password reset token
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('resetToken');
    if (token) {
      setResetToken(token);
      setPublicView('reset-password');
    }
  }, []);

  // Reset tab and state when role changes
  useEffect(() => {
    if (user) {
      setCurrentTab('dashboard');
      setSelectedEvaluation(null);
      setIsProcessing(false);
    }
  }, [role]);

  useEffect(() => {
    if (role === 'student' && currentTab === 'ai-evaluation' && !selectedEvaluation) {
      evaluationApi.getMyEvaluations().then((evals) => {
        if (evals && evals.length > 0) {
          setSelectedEvaluation(evals[evals.length - 1]);
        }
      }).catch(console.error);
    }
  }, [currentTab, role, selectedEvaluation, user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-semibold text-slate-600">Initializing SIT Feedback AI System...</p>
        </div>
      </div>
    );
  }

  // If not logged in, show Public pages
  if (!user) {
    if (publicView === 'reset-password' && resetToken) {
      return (
        <ResetPassword
          token={resetToken}
          onSuccess={() => {
            setResetToken(null);
            setPublicView('student-login');
            window.history.replaceState({}, '', window.location.pathname);
          }}
          onCancel={() => {
            setResetToken(null);
            setPublicView('student-login');
            window.history.replaceState({}, '', window.location.pathname);
          }}
        />
      );
    }
    if (publicView === 'student-login') {
      return (
        <StudentLogin
          onBack={() => setPublicView('landing')}
          onSwitchToTeacher={() => setPublicView('teacher-login')}
        />
      );
    }
    if (publicView === 'teacher-login') {
      return (
        <TeacherLogin
          onBack={() => setPublicView('landing')}
          onSwitchToStudent={() => setPublicView('student-login')}
        />
      );
    }
    return (
      <LandingPage
        onNavigateStudentLogin={() => setPublicView('student-login')}
        onNavigateTeacherLogin={() => setPublicView('teacher-login')}
      />
    );
  }

  // --- Student Workflow Handlers ---
  const handleStartProcessing = (trigger: () => Promise<Evaluation>) => {
    setProcessingTrigger(() => trigger);
    setIsProcessing(true);
  };

  const handleProcessingComplete = (completedEval: Evaluation) => {
    setIsProcessing(false);
    setSelectedEvaluation(completedEval);
    setCurrentTab('ai-evaluation');
  };

  const handleProcessingError = (errMsg: string) => {
    setIsProcessing(false);
    alert(errMsg);
  };

  const handleOpenEvaluation = async (evalId: string) => {
    try {
      const ev = await evaluationApi.getEvaluation(evalId);
      setSelectedEvaluation(ev);
      setCurrentTab('ai-evaluation');
    } catch {
      alert('Could not load evaluation');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
        />

        <main className="flex-1 overflow-y-auto">
          {/* STUDENT VIEWS */}
          {role === 'student' && (
            <>
              {isProcessing && processingTrigger ? (
                <ProcessingScreen
                  triggerPromise={processingTrigger}
                  onComplete={handleProcessingComplete}
                  onError={handleProcessingError}
                />
              ) : currentTab === 'dashboard' ? (
                <StudentDashboard
                  onNavigate={(tab, evalId) => {
                    if (evalId) {
                      handleOpenEvaluation(evalId);
                    } else {
                      setCurrentTab(tab);
                    }
                  }}
                />
              ) : currentTab === 'reference-materials' ? (
                <ReferenceMaterials />
              ) : currentTab === 'submit-answer-sheet' ? (
                <AnswerEvaluationWorkflow onStartProcessing={handleStartProcessing} />
              ) : currentTab === 'ai-evaluation' ? (
                selectedEvaluation ? (
                  <EvaluationResults
                    evaluation={selectedEvaluation}
                    onBackToDashboard={() => setCurrentTab('dashboard')}
                  />
                ) : (
                  <div className="p-12 text-center">
                    <p className="text-slate-500 mb-4">No evaluation selected.</p>
                    <button
                      onClick={() => setCurrentTab('submit-answer-sheet')}
                      className="px-4 py-2 bg-brand-600 text-white text-xs font-bold rounded-xl"
                    >
                      Submit Answer Sheet
                    </button>
                  </div>
                )
              ) : currentTab === 'performance' ? (
                <StudentAnalytics />
              ) : currentTab === 'feedback-history' ? (
                <EvaluationHistory onSelectEvaluation={handleOpenEvaluation} />
              ) : currentTab === 'profile' ? (
                <StudentProfile />
              ) : (
                <StudentDashboard onNavigate={setCurrentTab} />
              )}
            </>
          )}

          {/* TEACHER VIEWS */}
          {role === 'teacher' && (
            <>
              {currentTab === 'dashboard' ? (
                <TeacherDashboard onNavigate={setCurrentTab} />
              ) : currentTab === 'upload-materials' ? (
                <UploadMaterials onSuccess={() => setCurrentTab('material-management')} />
              ) : currentTab === 'material-management' ? (
                <MaterialManagement onNavigateUpload={() => setCurrentTab('upload-materials')} />
              ) : currentTab === 'profile' ? (
                <TeacherProfile />
              ) : (
                <TeacherDashboard onNavigate={setCurrentTab} />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
