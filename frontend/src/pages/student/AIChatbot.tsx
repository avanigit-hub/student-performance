import React, { useState, useEffect, useRef } from 'react';
import { chatApi } from '../../services/api';
import { ChatMessage, Evaluation } from '../../types';
import {
  Send,
  Bot,
  User,
  Sparkles,
  HelpCircle,
  Clock,
  BookOpen,
  ArrowRight
} from 'lucide-react';

interface Props {
  evaluation: Evaluation;
}

export const AIChatbot: React.FC<Props> = ({ evaluation }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const quickPrompts = [
    'Why did I get only 4 marks on Question 1?',
    'Why did writing 10 pages on Question 2 not help?',
    'Which specific points did I miss in Q1?',
    'Was my answer relevant to Question 2?',
    'Show me the ideal answer structure for Question 1.',
    'How can I improve my answers for final exams?'
  ];

  // Fetch past conversation for this evaluation
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const history = await chatApi.getHistory(evaluation.id);
        if (history.length > 0) {
          setMessages(history);
        } else {
          // Default greeting
          setMessages([
            {
              role: 'assistant',
              content: `Hello ${evaluation.studentName}! I am your AI Academic Tutor for **${evaluation.subject}**.\n\nI have thoroughly analyzed your evaluated answer sheet, the question paper, the course textbook, and the official scheme of evaluation.\n\nYou scored **${evaluation.totalMarks}/${evaluation.maximumMarks} (${evaluation.percentage}%)**.\n\nAsk me anything about why marks were awarded, missing rubric points, or why lengthy answers did not yield higher marks!`,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }
          ]);
        }
      } catch (err) {
        console.error('Error fetching chat history:', err);
      }
    };
    fetchHistory();
  }, [evaluation.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (messageText?: string) => {
    const textToSend = messageText || inputMessage;
    if (!textToSend.trim() || loading) return;

    const userMsg: ChatMessage = {
      role: 'user',
      content: textToSend.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setLoading(true);

    try {
      const res = await chatApi.sendMessage(evaluation.id, textToSend.trim());
      const botMsg: ChatMessage = {
        role: 'assistant',
        content: res.content,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Sorry, I encountered an issue accessing the evaluation memory. Please try again.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-card flex flex-col h-[700px] overflow-hidden">
      {/* Chat Header */}
      <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-brand-500/20">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-base font-bold text-slate-900">AI Academic Evaluation Assistant</h3>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            </div>
            <p className="text-xs text-slate-500">
              Grounded in {evaluation.subject} • Paper #{evaluation.id.slice(-6)}
            </p>
          </div>
        </div>

        <div className="text-right hidden sm:block">
          <div className="text-xs font-semibold text-slate-700">Exam Score</div>
          <div className="text-sm font-black text-brand-600">
            {evaluation.totalMarks} / {evaluation.maximumMarks} ({evaluation.percentage}%)
          </div>
        </div>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 bg-slate-50/30">
        {messages.map((m, idx) => {
          const isBot = m.role === 'assistant';
          return (
            <div
              key={idx}
              className={`flex items-start gap-3 ${isBot ? 'justify-start' : 'justify-end'}`}
            >
              {isBot && (
                <div className="w-8 h-8 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center shrink-0 mt-1 border border-brand-200">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                  isBot
                    ? 'bg-white border border-slate-200/80 text-slate-800 shadow-xs'
                    : 'bg-brand-600 text-white shadow-md shadow-brand-600/15'
                }`}
              >
                <div className="whitespace-pre-wrap font-sans">{m.content}</div>
                {m.timestamp && (
                  <div
                    className={`text-[10px] mt-2 flex items-center space-x-1 ${
                      isBot ? 'text-slate-400' : 'text-brand-100'
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    <span>{m.timestamp}</span>
                  </div>
                )}
              </div>

              {!isBot && (
                <div className="w-8 h-8 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-1">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          );
        })}
        {loading && (
          <div className="flex items-center space-x-2 text-xs text-slate-500 bg-white p-3 rounded-2xl border border-slate-200 max-w-[200px]">
            <div className="w-4 h-4 border-2 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
            <span>Evaluating document rubric...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Prompt Pills */}
      <div className="p-3 bg-white border-t border-slate-100 overflow-x-auto flex space-x-2 no-scrollbar">
        {quickPrompts.map((p, i) => (
          <button
            key={i}
            onClick={() => handleSend(p)}
            className="px-3 py-1.5 rounded-full text-xs font-medium bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 whitespace-nowrap transition-colors border border-slate-200/60"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Chat Input Bar */}
      <div className="p-4 bg-white border-t border-slate-200">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center space-x-3"
        >
          <input
            type="text"
            placeholder="Ask AI Tutor about your evaluation, missing marks, or how to write better..."
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            className="flex-1 px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-xs sm:text-sm focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-brand-500 transition-all"
          />
          <button
            type="submit"
            disabled={!inputMessage.trim() || loading}
            className="p-3 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl shadow-md shadow-brand-500/20 disabled:opacity-50 transition-all"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};
