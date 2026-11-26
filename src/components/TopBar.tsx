import { BookOpen, ClipboardCheck, Magnet, Mic, Play, Square, Volume2, VolumeX, Zap } from 'lucide-react';
import { LabTopic } from '../types/lab';

interface TopBarProps {
  activeTopic: LabTopic;
  onSelectTopic: (topic: LabTopic) => void;
  muted: boolean;
  onToggleMute: () => void;
  onOpenGuide: () => void;
  onOpenQuiz: () => void;
  onOpenVoiceOver: () => void;
  hasUploadedAudioForActive: boolean;
  isNarrating: boolean;
  onToggleNarration: () => void;
}

export function TopBar({
  activeTopic,
  onSelectTopic,
  muted,
  onToggleMute,
  onOpenGuide,
  onOpenQuiz,
  onOpenVoiceOver,
  hasUploadedAudioForActive,
  isNarrating,
  onToggleNarration,
}: TopBarProps) {
  return (
    <header className="fixed top-2.5 sm:top-3 inset-x-2.5 sm:inset-x-3 z-20 pointer-events-none flex justify-center">
      <div className="w-full max-w-[980px] flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
        {/* Zone 1: Brand Title */}
        <div className="pointer-events-auto flex items-center px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-900/95 border border-slate-700/90 shadow-md shrink-0">
          <span className="text-xs sm:text-sm font-bold tracking-tight text-slate-100 whitespace-nowrap">
            Lab IPA 3D <span className="hidden md:inline text-slate-400 font-medium">· Kelas 5</span>
          </span>
        </div>

        {/* Zone 2: Topic Switcher */}
        <nav
          aria-label="Pilih Topik Eksperimen"
          className="pointer-events-auto flex items-center gap-1 p-1 rounded-xl bg-slate-900/95 border border-slate-700/90 shadow-md max-w-full"
        >
          <button
            type="button"
            onClick={() => onSelectTopic('magnet')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
              activeTopic === 'magnet'
                ? 'bg-sky-500 text-slate-950 shadow-xs'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Magnet className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Topik A · Magnet</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTopic('circuit')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
              activeTopic === 'circuit'
                ? 'bg-amber-400 text-slate-950 shadow-xs'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Topik B · Listrik</span>
          </button>
        </nav>

        {/* Zone 3: Voice Over, Play Explanation Animation, Quiz, Audio & Guide */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenVoiceOver}
            className="flex items-center gap-1.5 px-2.5 py-1.5 sm:py-2 rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-700/90 text-slate-100 text-xs font-semibold shadow-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
            title="Lihat naskah & unggah audio voice over"
          >
            <Mic className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Voice Over{hasUploadedAudioForActive ? ' ✓' : ''}</span>
            <span className="sm:hidden">VO</span>
          </button>

          <button
            type="button"
            onClick={onToggleNarration}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs font-semibold shadow-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
              isNarrating
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
            title={
              isNarrating
                ? 'Hentikan animasi penjelasan'
                : 'Putar animasi 3D penjelasan'
            }
          >
            {isNarrating ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Putar Animasi</span>
                <span className="sm:hidden">Putar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenQuiz}
            title="Buka Kuis 20 Soal IPA Kelas 5"
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-amber-500/75 text-amber-200 text-xs font-semibold shadow-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <span>Kuis 20</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Aktifkan suara efek lab' : 'Matikan suara efek lab'}
            title={muted ? 'Aktifkan Suara' : 'Matikan Suara'}
            className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-900/95 border border-slate-700/90 text-slate-300 hover:text-white hover:bg-slate-800 shadow-md transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenGuide}
            title="Ringkasan Materi Kelas 5"
            className="flex items-center gap-1.5 px-2.5 py-1.5 sm:py-2 rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-700/90 text-slate-200 text-xs font-semibold shadow-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Materi</span>
          </button>
        </div>
      </div>
    </header>
  );
}
