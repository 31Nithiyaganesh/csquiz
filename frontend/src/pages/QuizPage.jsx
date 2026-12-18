import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { Clock, CheckCircle2, ArrowRight, Send, AlertCircle, Lock } from 'lucide-react';
import Logo from '../components/Logo';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

function formatTimer(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function QuizPage() {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { student } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [room, setRoom] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState(
    location.state?.alreadySubmitted ? { submittedAt: new Date().toISOString() } : null
  );

  const submittedRef = useRef(false);
  const answersRef = useRef(selectedAnswers);
  answersRef.current = selectedAnswers;

  const handleSubmitQuiz = useCallback(
    async (isAuto = false) => {
      if (submittedRef.current || submitting) return;
      submittedRef.current = true;
      setSubmitting(true);
      try {
        const res = await api.submitQuiz(roomCode, {
          selectedAnswers: answersRef.current,
          autoSubmitted: isAuto,
        });
        setSubmittedInfo({
          submittedAt: res.submittedAt,
          totalQuestions: res.totalQuestions,
        });
      } catch (err) {
        if (err.status === 409) {
          setSubmittedInfo({ submittedAt: new Date().toISOString() });
        } else {
          submittedRef.current = false;
          setError(err.message || 'Failed to submit quiz. Please try again.');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [roomCode, submitting]
  );

  useEffect(() => {
    let active = true;
    async function loadQuiz() {
      try {
        const data = await api.getQuiz(roomCode);
        if (!active) return;

        setRoom(data.room);
        if (data.alreadySubmitted) {
          submittedRef.current = true;
          setSubmittedInfo({
            submittedAt: data.submittedAt,
            totalQuestions: data.room?.totalQuestions,
          });
          setLoading(false);
          return;
        }

        setQuestions(data.questions || []);
        setSelectedAnswers(data.selectedAnswers || {});
        setCurrentIndex(data.currentIndex || 0);

        const durationSec = (data.room?.duration || 30) * 60;
        const startMs = data.startedAt ? new Date(data.startedAt).getTime() : Date.now();
        const elapsedSec = Math.floor((Date.now() - startMs) / 1000);
        setTimeLeft(Math.max(0, durationSec - elapsedSec));
      } catch (err) {
        if (!active) return;
        if (err.status === 409) {
          navigate(`/waiting/${roomCode}`, { replace: true });
          return;
        }
        setError(err.message || 'Unable to load quiz.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadQuiz();
    return () => {
      active = false;
    };
  }, [roomCode, navigate]);

  // Countdown timer
  useEffect(() => {
    if (timeLeft === null || submittedInfo || loading) return;
    if (timeLeft <= 0) {
      handleSubmitQuiz(true);
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, submittedInfo, loading, handleSubmitQuiz]);

  const handleSelectOption = (optionKey) => {
    if (!questions[currentIndex]) return;
    const qId = questions[currentIndex].questionId;
    const updated = { ...selectedAnswers, [qId]: optionKey };
    setSelectedAnswers(updated);
    api.saveProgress(roomCode, { selectedAnswers: updated, currentIndex }).catch(() => {});
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      api.saveProgress(roomCode, { selectedAnswers, currentIndex: nextIdx }).catch(() => {});
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080D0B] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-[#39FF14] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="font-mono text-sm text-[#84958A]">Preparing your randomized quiz...</p>
        </div>
      </div>
    );
  }

  if (submittedInfo) {
    return (
      <div className="min-h-screen bg-[#080D0B] text-[#E8F5E9] arena-grid-bg flex flex-col">
        <header className="border-b border-[#39FF14]/15 bg-[#101813]/90 h-16 px-4 sm:px-6 flex items-center justify-between">
          <Logo size="sm" />
          <span className="text-xs font-mono text-[#84958A]">
            {student?.name} • {student?.registerNumber}
          </span>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <div className="arena-card-active max-w-lg w-full p-8 text-center">
            <div className="w-14 h-14 rounded-full bg-[#39FF14]/15 border border-[#39FF14]/50 flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 className="w-8 h-8 text-[#39FF14]" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#E8F5E9]">
              Quiz Submitted!
            </h1>
            <p className="mt-3 text-sm text-[#84958A] leading-relaxed">
              Your responses for <span className="text-[#E8F5E9] font-medium">{room?.competitionName || roomCode}</span> have been securely recorded.
            </p>
            <div className="mt-6 p-4 rounded-lg bg-[#101813] border border-[#39FF14]/20 flex items-center justify-center gap-2 text-xs font-mono text-[#9AFF80]">
              <Lock className="w-4 h-4 shrink-0" />
              <span>Results and rankings will be announced by the administrator.</span>
            </div>
            <button
              onClick={() => navigate('/dashboard')}
              className="arena-btn-outline mt-7 px-6 py-2.5 text-sm"
            >
              Return to Dashboard
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#080D0B] flex items-center justify-center p-4">
        <div className="arena-card max-w-md w-full p-6 text-center">
          <AlertCircle className="w-10 h-10 text-[#FF5252] mx-auto mb-3" />
          <p className="text-sm text-[#FF5252]">{error}</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="arena-btn-outline mt-5 px-5 py-2 text-sm"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const totalQ = questions.length;
  const progressPct = totalQ > 0 ? Math.round(((currentIndex + 1) / totalQ) * 100) : 0;
  const selectedForCurrent = currentQuestion ? selectedAnswers[currentQuestion.questionId] : null;
  const isLastQuestion = currentIndex === totalQ - 1;

  return (
    <div className="min-h-screen bg-[#080D0B] text-[#E8F5E9] flex flex-col">
      {/* Top Quiz Bar */}
      <header className="sticky top-0 z-20 bg-[#101813]/95 backdrop-blur-md border-b border-[#39FF14]/15">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-mono text-[#39FF14] truncate">{room?.competitionName}</p>
            <p className="text-xs text-[#84958A] truncate">
              {student?.name} • {student?.registerNumber}
            </p>
          </div>

          <div
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg border font-mono text-sm font-bold ${
              timeLeft !== null && timeLeft <= 60
                ? 'bg-[#FF5252]/10 border-[#FF5252]/50 text-[#FF5252]'
                : 'bg-[#121C16] border-[#39FF14]/35 text-[#39FF14]'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{timeLeft !== null ? formatTimer(timeLeft) : '--:--'}</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1 bg-[#121C16]">
          <div
            className="h-full bg-[#39FF14] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Question Area */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col justify-center">
        {currentQuestion && (
          <div className="arena-card p-6 sm:p-8 border-[#39FF14]/25">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <span className="text-sm font-mono font-bold text-[#39FF14]">
                Question {String(currentIndex + 1).padStart(2, '0')} / {String(totalQ).padStart(2, '0')}
              </span>
              <span className="text-xs font-mono text-[#84958A] bg-[#101813] border border-[#39FF14]/15 px-2.5 py-1 rounded-md">
                {currentQuestion.category} • {currentQuestion.difficulty}
              </span>
            </div>

            <h2 className="text-lg sm:text-xl font-semibold text-[#E8F5E9] leading-relaxed whitespace-pre-wrap mb-7">
              {currentQuestion.questionText}
            </h2>

            {/* Options A, B, C, D */}
            <div className="space-y-3.5">
              {['A', 'B', 'C', 'D'].map((optKey) => {
                const isSelected = selectedForCurrent === optKey;
                return (
                  <button
                    key={optKey}
                    type="button"
                    onClick={() => handleSelectOption(optKey)}
                    className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 ${
                      isSelected
                        ? 'bg-[#39FF14]/10 border-[#39FF14] shadow-neon text-[#E8F5E9]'
                        : 'bg-[#101813] border-[#84958A]/25 hover:border-[#39FF14]/50 text-[#E8F5E9]'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-md font-mono text-xs font-bold flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-[#39FF14] text-[#080D0B] border-[#39FF14]'
                          : 'bg-[#121C16] text-[#84958A] border-[#84958A]/30'
                      }`}
                    >
                      {optKey}
                    </span>
                    <span className="text-sm sm:text-base leading-snug pt-0.5 whitespace-pre-wrap">
                      {currentQuestion.options[optKey]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Footer Action (NO BACK BUTTON) */}
            <div className="mt-8 pt-6 border-t border-[#39FF14]/15 flex items-center justify-between gap-4">
              <p className="text-xs font-mono text-[#84958A]">
                {selectedForCurrent
                  ? `Selected: Option ${selectedForCurrent}`
                  : 'No answer selected (optional)'}
              </p>

              {isLastQuestion ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmitQuiz(false)}
                  className="arena-btn-primary px-6 py-3 text-sm flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'SUBMITTING...' : 'SUBMIT QUIZ'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNext}
                  className="arena-btn-primary px-6 py-3 text-sm flex items-center gap-2"
                >
                  <span>Next</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
