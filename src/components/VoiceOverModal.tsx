import { Check, CheckCircle2, Copy, Mic, Play, Square, Trash2, Upload, X } from 'lucide-react';
import { ChangeEvent, useState } from 'react';
import { formatFullScriptForCopy, NARRATION_SCRIPTS } from '../data/narrationScripts';
import { LabTopic } from '../types/lab';

export interface UploadedVoiceTrack {
  fileName: string;
  url: string;
  durationSec: number | null;
}

interface VoiceOverModalProps {
  open: boolean;
  activeTopic: LabTopic;
  onClose: () => void;
  voiceTracks: Record<LabTopic, UploadedVoiceTrack | null>;
  onUploadAudio: (topic: LabTopic, file: File) => void;
  onRemoveAudio: (topic: LabTopic) => void;
  isPlaying: boolean;
  playingTopic: LabTopic | null;
  onStartPlay: (topic: LabTopic, startStep?: number) => void;
  onStopPlay: () => void;
}

export function VoiceOverModal({
  open,
  activeTopic,
  onClose,
  voiceTracks,
  onUploadAudio,
  onRemoveAudio,
  isPlaying,
  playingTopic,
  onStartPlay,
  onStopPlay,
}: VoiceOverModalProps) {
  const [selectedTab, setSelectedTab] = useState<LabTopic>(activeTopic);
  const [copiedTopic, setCopiedTopic] = useState<LabTopic | null>(null);

  if (!open) return null;

  const script = NARRATION_SCRIPTS[selectedTab];
  const customTrack = voiceTracks[selectedTab];
  const playingThis = isPlaying && playingTopic === selectedTab;

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(formatFullScriptForCopy(selectedTab));
      setCopiedTopic(selectedTab);
      window.setTimeout(() => setCopiedTopic(null), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadAudio(selectedTab, file);
    }
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vo-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200">
          <div className="flex items-center gap-2 min-w-0">
            <Mic className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
            <h2 id="vo-modal-title" className="text-base font-bold text-slate-900 truncate">
              Voice Over & Animasi Penjelasan
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela voice over"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Topic Tabs */}
        <div className="px-5 pt-3.5 pb-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => setSelectedTab('magnet')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selectedTab === 'magnet'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Topik A · Medan Magnet (4 Audio ✓)
            </button>
            <button
              type="button"
              onClick={() => setSelectedTab('circuit')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selectedTab === 'circuit'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Topik B · Rangkaian Listrik (4 Audio ✓)
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyScript}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedTopic === selectedTab ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>Naskah Disalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Salin Naskah</span>
              </>
            )}
          </button>
        </div>

        {/* Scrollable Status & Script */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Active Audio Status Card */}
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-bold text-emerald-950">
                    {customTrack
                      ? `Audio Kustom Terpasang: ${customTrack.fileName}`
                      : `4 File Voice Over ${selectedTab === 'magnet' ? 'Topik A' : 'Topik B'} Sudah Terpasang!`}
                  </h3>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    {customTrack
                      ? 'Animasi 3D akan mengikuti audio kustom Anda.'
                      : 'Tiap babak audio WAV Anda sudah tersinkronisasi langsung dengan gerakan animasi 3D.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {customTrack && (
                  <button
                    type="button"
                    onClick={() => onRemoveAudio(selectedTab)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pakai Audio Bawaan</span>
                  </button>
                )}
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ganti Audio</span>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* 4 Synchronized Babak Cards (each clickable to play from that babak!) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Daftar 4 Babak Voice Over & Animasi 3D
              </h3>
              <span className="text-xs text-slate-500">Klik tombol Putar di babak mana saja</span>
            </div>

            <div className="space-y-2.5">
              {script.cues.map((cue, idx) => (
                <div
                  key={cue.id}
                  className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">{cue.heading}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono-tabular text-sky-700 font-semibold">
                        {cue.timeLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onStartPlay(selectedTab, idx);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold cursor-pointer transition-colors"
                      >
                        <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                        <span>Mulai di sini</span>
                      </button>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    “{cue.scriptText}”
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Primary Play Action */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-600">
            Voice over siap diputar bersama animasi 3D secara otomatis.
          </span>

          {playingThis ? (
            <button
              type="button"
              onClick={onStopPlay}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Hentikan Animasi</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartPlay(selectedTab, 0);
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Putar Animasi Menjelaskan (+ Voice Over)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
