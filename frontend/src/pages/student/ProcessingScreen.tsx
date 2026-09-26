import React, { useEffect, useState } from 'react';
import { Evaluation } from '../../types';
import { CheckCircle2, Loader2, Sparkles, ArrowRight } from 'lucide-react';

interface Props {
  triggerPromise: () => Promise<Evaluation>;
  onComplete: (evaluation: Evaluation) => void;
  onError: (errMsg: string) => void;
}

export const ProcessingScreen: React.FC<Props> = ({ triggerPromise, onComplete, onError }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [completedEvaluation, setCompletedEvaluation] = useState<Evaluation | null>(null);

  const steps = [
    { label: 'Question paper processed', sub: 'Extracted questions and maximum marks' },
    { label: 'Reference textbook processed', sub: 'Semantic chunking & vector indexing' },
    { label: 'Evaluation scheme processed', sub: 'Indexed criteria & rubric guidelines' },
    { label: 'Answer sheet processed', sub: 'Extracted student answers & teacher marks' },
    { label: 'Comparing answers', sub: 'Evaluating answers against C syllabus and marking scheme' },
    { label: 'Generating personalized feedback', sub: 'Identifying missing points & recommendations' },
  ];

  useEffect(() => {
    let timer1: any;
    let timer2: any;
    let timer3: any;
    let timer4: any;
    let timer5: any;

    // Step-by-step progress simulation for fluid UX
    timer1 = setTimeout(() => setCurrentStep(1), 600);
    timer2 = setTimeout(() => setCurrentStep(2), 1400);
    timer3 = setTimeout(() => setCurrentStep(3), 2200);
    timer4 = setTimeout(() => setCurrentStep(4), 3000);
    timer5 = setTimeout(() => setCurrentStep(5), 3800);

    // Run the actual API trigger
    triggerPromise()
      .then((evalResult) => {
        setTimeout(() => {
          setCurrentStep(6);
          setCompletedEvaluation(evalResult);
        }, 4500);
      })
      .catch((err: any) => {
        onError(err.response?.data?.detail || 'Evaluation failed. Please try again.');
      });

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
      clearTimeout(timer5);
    };
  }, []);

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-8 sm:p-12 max-w-lg w-full text-center space-y-8">
        {/* Animated Icon */}
        <div className="relative mx-auto w-20 h-20">
          <div className="w-20 h-20 rounded-3xl bg-brand-50 text-brand-600 flex items-center justify-center border border-brand-200">
            {currentStep === 6 ? (
              <CheckCircle2 className="w-10 h-10 text-emerald-600 animate-bounce" />
            ) : (
              <Sparkles className="w-10 h-10 text-brand-600 animate-pulse" />
            )}
          </div>
        </div>

        {/* Title */}
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            {currentStep === 6 ? 'Analysis Complete!' : 'Analyzing your answer...'}
          </h2>
          <p className="mt-1.5 text-xs text-slate-500">
            {currentStep === 6
              ? 'Your personalized feedback and question evaluation report is ready.'
              : 'Our AI engine is comparing your submission against official academic benchmarks.'}
          </p>
        </div>

        {/* Progressive Steps Checklist */}
        <div className="space-y-3.5 text-left border-y border-slate-100 py-6">
          {steps.map((step, index) => {
            const isDone = currentStep > index;
            const isCurrent = currentStep === index;

            return (
              <div
                key={index}
                className={`flex items-center space-x-3 transition-opacity duration-300 ${
                  isDone || isCurrent ? 'opacity-100' : 'opacity-40'
                }`}
              >
                <div className="shrink-0">
                  {isDone ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : isCurrent ? (
                    <Loader2 className="w-5 h-5 text-brand-600 animate-spin" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-slate-300" />
                  )}
                </div>
                <div>
                  <div className={`text-xs font-bold ${isDone ? 'text-slate-900' : isCurrent ? 'text-brand-700' : 'text-slate-400'}`}>
                    {step.label}
                  </div>
                  <div className="text-[11px] text-slate-400">{step.sub}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* View Results Action Button */}
        {currentStep === 6 && completedEvaluation && (
          <button
            onClick={() => onComplete(completedEvaluation)}
            className="w-full py-3.5 px-6 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-lg shadow-brand-500/25 transition-all flex items-center justify-center space-x-2"
          >
            <span>View Evaluation Results</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
