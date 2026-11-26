import { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Grid2x2,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import { QUIZ_QUESTIONS, QuizQuestion } from '../data/quizQuestions';
import { LabTopic } from '../types/lab';
import { labAudio } from '../utils/audio';

interface QuizModalProps {
  open: boolean;
  onClose: () => void;
}

type QuizFilter = 'all' | LabTopic;

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function QuizModal({ open, onClose }: QuizModalProps) {
  const [filter, setFilter] = useState<QuizFilter>('all');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [showSummary, setShowSummary] = useState(false);
  const [showNumberGrid, setShowNumberGrid] = useState(false);

  const filteredQuestions = useMemo<QuizQuestion[]>(() => {
    if (filter === 'all') return QUIZ_QUESTIONS;
    return QUIZ_QUESTIONS.filter((q) => q.topic === filter);
  }, [filter]);

  const safeIdx = Math.min(currentIdx, Math.max(0, filteredQuestions.length - 1));
  const currentQuestion = filteredQuestions[safeIdx];

  const stats = useMemo(() => {
    let totalAnswered = 0;
    let totalCorrect = 0;
    let magnetCorrect = 0;
    let circuitCorrect = 0;

    for (const q of QUIZ_QUESTIONS) {
      const chosen = answers[q.id];
      if (chosen !== undefined) {
        totalAnswered += 1;
        if (chosen === q.correctIndex) {
          totalCorrect += 1;
          if (q.topic === 'magnet') magnetCorrect += 1;
          else circuitCorrect += 1;
        }
      }
    }

    const filteredAnswered = filteredQuestions.filter((q) => answers[q.id] !== undefined).length;
    const filteredCorrect = filteredQuestions.filter(
      (q) => answers[q.id] !== undefined && answers[q.id] === q.correctIndex,
    ).length;

    return {
      totalAnswered,
      totalCorrect,
      magnetCorrect,
      circuitCorrect,
      filteredAnswered,
      filteredCorrect,
      score100: Math.round((totalCorrect / QUIZ_QUESTIONS.length) * 100),
      filteredScore100:
        filteredQuestions.length > 0
          ? Math.round((filteredCorrect / filteredQuestions.length) * 100)
          : 0,
    };
  }, [answers, filteredQuestions]);

  if (!open || !currentQuestion) return null;

  const selectedOption = answers[currentQuestion.id];
  const isAnswered = selectedOption !== undefined;
  const isCorrect = isAnswered && selectedOption === currentQuestion.correctIndex;

  const handleFilterChange = (nextFilter: QuizFilter) => {
    setFilter(nextFilter);
    setCurrentIdx(0);
    setShowSummary(false);
  };

  const handleSelectOption = (optionIndex: number) => {
    if (isAnswered) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIndex }));
    labAudio.playQuizAnswer(optionIndex === currentQuestion.correctIndex);
  };

  const handleRestart = () => {
    setAnswers({});
    setCurrentIdx(0);
    setShowSummary(false);
    setShowNumberGrid(false);
  };

  const handlePrev = () => {
    if (safeIdx > 0) setCurrentIdx(safeIdx - 1);
  };

  const handleNext = () => {
    if (safeIdx < filteredQuestions.length - 1) {
      setCurrentIdx(safeIdx + 1);
    } else {
      setShowSummary(true);
    }
  };

  const getGradeFeedback = (score: number): { heading: string; message: string } => {
    if (score >= 90) {
      return {
        heading: 'Luar Biasa! Calon Ilmuwan Hebat!',
        message:
          'Kamu sudah sangat memahami sifat medan magnet, benda magnetis, serta perbedaan rangkaian listrik seri dan paralel.',
      };
    }
    if (score >= 70) {
      return {
        heading: 'Bagus Sekali! Terus Berlatih!',
        message:
          'Sebagian besar jawabanmu sudah tepat. Kamu bisa meninjau soal yang masih keliru atau mencoba lagi di lab 3D.',
      };
    }
    return {
      heading: 'Ayo Coba Eksperimen 3D Lagi!',
      message:
        'Tidak apa-apa salah saat belajar! Putar animasi 3D dan coba tombol-tombol di laboratorium, lalu ulangi kuisnya ya.',
    };
  };

  const activeScore = filter === 'all' ? stats.score100 : stats.filteredScore100;
  const feedback = getGradeFeedback(activeScore);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quiz-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/85 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl h-[100dvh] sm:h-auto sm:max-h-[90dvh] flex flex-col sm:rounded-2xl bg-slate-900 border-t sm:border border-slate-700/90 shadow-2xl text-slate-100 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed Top Header */}
        <header className="px-4 sm:px-6 pt-4 pb-3 border-b border-slate-800 shrink-0 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <ClipboardCheck className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h2 id="quiz-modal-title" className="text-base sm:text-lg font-bold tracking-tight truncate">
                  Kuis IPA Kelas 5 SD
                </h2>
                <p className="text-xs text-slate-400 font-mono-tabular">
                  Terjawab {stats.filteredAnswered}/{filteredQuestions.length} · Benar {stats.filteredCorrect}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {!showSummary && (
                <button
                  type="button"
                  onClick={() => setShowNumberGrid((v) => !v)}
                  className={`flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    showNumberGrid
                      ? 'bg-sky-500 text-slate-950 border-sky-500'
                      : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                  }`}
                  aria-expanded={showNumberGrid}
                >
                  <Grid2x2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Nomor</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup kuis"
                className="flex items-center justify-center w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Interactive Topic Filter Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950/90 border border-slate-800 overflow-x-auto">
            {(
              [
                ['all', 'Semua (20)'],
                ['magnet', 'Topik A · Magnet (10)'],
                ['circuit', 'Topik B · Listrik (10)'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => handleFilterChange(key)}
                className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  filter === key
                    ? 'bg-amber-400 text-slate-950 shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Progress Bar */}
          {!showSummary && (
            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-[width] duration-200"
                style={{
                  width: `${Math.round(((safeIdx + 1) / filteredQuestions.length) * 100)}%`,
                }}
              />
            </div>
          )}
        </header>

        {/* Optional Collapsible 20-Question Navigator Grid */}
        {!showSummary && showNumberGrid && (
          <div className="px-4 sm:px-6 py-3 bg-slate-950/75 border-b border-slate-800 shrink-0">
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
              {filteredQuestions.map((q, idx) => {
                const ans = answers[q.id];
                const isCurr = idx === safeIdx;
                let btnStyle = 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700';
                if (ans !== undefined) {
                  btnStyle =
                    ans === q.correctIndex
                      ? 'bg-emerald-950 text-emerald-200 border-emerald-600'
                      : 'bg-red-950 text-red-200 border-red-600';
                }
                if (isCurr) {
                  btnStyle += ' ring-2 ring-amber-400 ring-offset-1 ring-offset-slate-950';
                }
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setCurrentIdx(idx);
                      setShowNumberGrid(false);
                    }}
                    className={`min-h-[40px] rounded-lg border text-xs font-bold font-mono-tabular transition-colors cursor-pointer ${btnStyle}`}
                  >
                    {q.id}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5">
          {showSummary ? (
            <div className="space-y-6 py-2">
              <div className="text-center space-y-2">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-300 mx-auto">
                  <Award className="w-8 h-8" aria-hidden="true" />
                </div>
                <p className="text-xs font-medium text-slate-400">
                  Hasil Kuis {filter === 'all' ? 'Semua Materi' : filter === 'magnet' ? 'Topik A · Magnet' : 'Topik B · Listrik'}
                </p>
                <div className="text-4xl sm:text-5xl font-bold tracking-tight text-white font-mono-tabular">
                  {activeScore}
                  <span className="text-lg sm:text-xl text-slate-400 font-normal"> / 100</span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-amber-300">{feedback.heading}</h3>
                <p className="text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                  {feedback.message}
                </p>
              </div>

              {/* Clean Metric Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 text-center">
                  <div className="text-xs text-slate-400">Total Dijawab</div>
                  <div className="mt-1 text-xl font-bold text-slate-100 font-mono-tabular">
                    {stats.totalAnswered} / {QUIZ_QUESTIONS.length}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 text-center">
                  <div className="text-xs text-slate-400">Topik A · Magnet</div>
                  <div className="mt-1 text-xl font-bold text-sky-300 font-mono-tabular">
                    {stats.magnetCorrect} / 10 Benar
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 text-center">
                  <div className="text-xs text-slate-400">Topik B · Listrik</div>
                  <div className="mt-1 text-xl font-bold text-amber-300 font-mono-tabular">
                    {stats.circuitCorrect} / 10 Benar
                  </div>
                </div>
              </div>

              {/* Quick Question Status Overview */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-400">
                  Klik nomor soal di bawah untuk meninjau pembahasan:
                </div>
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                  {filteredQuestions.map((q, idx) => {
                    const ans = answers[q.id];
                    let cls = 'bg-slate-800 text-slate-400 border-slate-700';
                    if (ans !== undefined) {
                      cls =
                        ans === q.correctIndex
                          ? 'bg-emerald-950 text-emerald-200 border-emerald-600'
                          : 'bg-red-950 text-red-200 border-red-600';
                    }
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          setCurrentIdx(idx);
                          setShowSummary(false);
                        }}
                        className={`min-h-[40px] rounded-lg border text-xs font-bold font-mono-tabular cursor-pointer transition-colors hover:brightness-110 ${cls}`}
                      >
                        {q.id}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Clean Unboxed Question Metadata */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <div className="flex items-center gap-2 font-medium">
                  <span className="font-mono-tabular text-amber-300 font-semibold">
                    Soal {safeIdx + 1} dari {filteredQuestions.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {currentQuestion.topic === 'magnet'
                      ? 'Topik A: Magnet'
                      : 'Topik B: Listrik Seri & Paralel'}
                  </span>
                </div>
                <span className="font-mono-tabular">No. #{currentQuestion.id}</span>
              </div>

              {/* Question Prompt */}
              <h3 className="text-base sm:text-lg font-semibold text-white leading-relaxed">
                {currentQuestion.question}
              </h3>

              {/* 4 Touch-Friendly Answer Options */}
              <div className="space-y-2.5">
                {currentQuestion.options.map((opt, idx) => {
                  const isThisSelected = selectedOption === idx;
                  const isThisCorrect = idx === currentQuestion.correctIndex;

                  let cardClass =
                    'bg-slate-800/80 border-slate-700 text-slate-100 hover:bg-slate-800 hover:border-slate-500';
                  let letterClass = 'bg-slate-900 text-slate-300 border-slate-700';

                  if (isAnswered) {
                    if (isThisCorrect) {
                      cardClass = 'bg-emerald-950/90 border-emerald-500 text-emerald-100';
                      letterClass = 'bg-emerald-500 text-slate-950 border-emerald-400';
                    } else if (isThisSelected) {
                      cardClass = 'bg-red-950/90 border-red-500 text-red-100';
                      letterClass = 'bg-red-500 text-white border-red-400';
                    } else {
                      cardClass = 'bg-slate-900/60 border-slate-800 text-slate-400 opacity-75';
                      letterClass = 'bg-slate-900 text-slate-500 border-slate-800';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleSelectOption(idx)}
                      className={`w-full min-h-[52px] px-3.5 sm:px-4 py-3 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                        isAnswered ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
                      } ${cardClass}`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs font-bold shrink-0 ${letterClass}`}
                      >
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="flex-1 text-sm sm:text-[15px] leading-snug">{opt}</span>
                      {isAnswered && isThisCorrect && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" aria-label="Jawaban benar" />
                      )}
                      {isAnswered && isThisSelected && !isThisCorrect && (
                        <XCircle className="w-5 h-5 text-red-400 shrink-0" aria-label="Jawaban salah" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Immediate Learning Explanation */}
              {isAnswered && (
                <div
                  className={`rounded-xl border p-4 space-y-1.5 ${
                    isCorrect
                      ? 'bg-emerald-950/60 border-emerald-700/80 text-emerald-100'
                      : 'bg-amber-950/60 border-amber-700/80 text-amber-100'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-bold">
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                        <span>Benar! Hebat sekali.</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                        <span>
                          Belum tepat — Jawaban benar adalah {OPTION_LETTERS[currentQuestion.correctIndex]}.
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed opacity-95">
                    {currentQuestion.explanation}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Fixed Thumb-Reachable Bottom Footer */}
        <footer className="px-4 sm:px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:py-3.5 border-t border-slate-800 bg-slate-900 shrink-0 flex items-center justify-between gap-2">
          {showSummary ? (
            <>
              <button
                type="button"
                onClick={handleRestart}
                className="flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Ulangi Kuis</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowSummary(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Tinjau Soal
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Kembali ke Lab
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handlePrev}
                disabled={safeIdx === 0}
                className="flex items-center justify-center gap-1 min-h-[44px] px-3.5 sm:px-4 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none text-slate-100 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>Sebelumnya</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSummary(true)}
                className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                Lihat Skor
              </button>

              <button
                type="button"
                onClick={handleNext}
                className="flex items-center justify-center gap-1 min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>
                  {safeIdx === filteredQuestions.length - 1 ? 'Lihat Hasil' : 'Berikutnya'}
                </span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
