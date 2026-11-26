import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Compass,
  Eye,
  Lightbulb,
  Power,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  Wrench,
} from 'lucide-react';
import { NarrationCue } from '../data/narrationScripts';
import { TEST_MATERIALS_CATALOG } from '../three/models/materialTestModels';
import {
  CameraPreset,
  CircuitComponentId,
  CircuitLabState,
  CircuitType,
  LabTopic,
  MagnetLabState,
  MagnetSubMode,
  ScienceObservation,
  TestMaterialId,
} from '../types/lab';

interface BottomDockProps {
  activeTopic: LabTopic;
  collapsed: boolean;
  onToggleCollapse: () => void;
  magnetState: MagnetLabState;
  circuitState: CircuitLabState;
  onSetMagnetSubMode: (mode: MagnetSubMode) => void;
  onTestMaterialItem: (id: TestMaterialId) => void;
  onResetMaterialItems: () => void;
  onFlipMagnet: (id: 'A' | 'B') => void;
  onMagnetPreset: (mode: 'attract' | 'repel-uu' | 'repel-ss') => void;
  onResetMagnets: () => void;
  onToggleMagnetVisual: (key: 'showFilings' | 'showFieldLines' | 'showCompass') => void;
  onSetCircuitType: (type: CircuitType) => void;
  onToggleSwitch: () => void;
  onToggleComponent: (id: CircuitComponentId) => void;
  onStartAssembly: () => void;
  onAssembleAll: () => void;
  onToggleElectrons: () => void;
  onCameraPreset: (preset: CameraPreset) => void;
  isNarrating: boolean;
  narrationCue: NarrationCue | null;
  narrationProgress: number;
  hasUploadedAudioForActive: boolean;
  onStopNarration: () => void;
  onOpenQuiz: () => void;
}

function getObservation(
  topic: LabTopic,
  magnet: MagnetLabState,
  circuit: CircuitLabState,
): ScienceObservation {
  if (topic === 'magnet') {
    if (magnet.subMode === 'materials') {
      if (magnet.lastTestedItem) {
        const item = magnet.lastTestedItem;
        if (item.isMagnetic) {
          return {
            title: `${item.name} (${item.material}) · MAGNETIS — Menempel!`,
            detail: item.reason,
            tone: 'attract',
          };
        }
        return {
          title: `${item.name} (${item.material}) · NON-MAGNETIS — Tidak Ditarik`,
          detail: item.reason,
          tone: 'repel',
        };
      }
      return {
        title: 'Uji Benda Magnetis & Non-Magnetis',
        detail:
          'Geser magnet batang mendekati benda di meja (atau klik salah satu benda) untuk melihat mana yang bisa ditarik magnet dan mana yang tidak!',
        tone: 'neutral',
      };
    }

    if (magnet.interactionStatus === 'repel') {
      return {
        title: `Kenapa Terpental? Kutub Senama (${magnet.facingPoles})`,
        detail:
          'Garis gaya magnet dari dua kutub yang sama saling bertabrakan dan mendorong, sehingga magnet tidak bisa menempel dan langsung terpental.',
        tone: 'repel',
      };
    }
    if (magnet.interactionStatus === 'snapped') {
      return {
        title: `Kenapa Menempel? Kutub Tidak Senama (${magnet.facingPoles})`,
        detail:
          'Garis gaya magnet keluar dari Kutub Utara (U) lalu langsung masuk ke Kutub Selatan (S), sehingga kedua magnet saling tarik-menarik kuat.',
        tone: 'attract',
      };
    }
    if (magnet.interactionStatus === 'attract') {
      return {
        title: `Saling Tarik-Menarik (${magnet.facingPoles})`,
        detail:
          'Karena kutubnya berbeda jenis, garis medan magnet mulai menyambung — geser lebih dekat agar keduanya menempel!',
        tone: 'attract',
      };
    }
    return {
      title: `Eksperimen Magnet · Kutub Berhadapan: ${magnet.facingPoles}`,
      detail:
        'Geser magnet batang di meja lab! Serbuk besi 3D ikut melengkung karena tertarik mengikuti arah garis medan magnet yang tak kasat mata.',
      tone: 'neutral',
    };
  }

  if (circuit.assemblyMode) {
    const missing: string[] = [];
    if (!circuit.batteryInstalled) missing.push('Baterai');
    if (!circuit.switchInstalled) missing.push('Sakelar');
    if (!circuit.bulb1Installed) missing.push('Bohlam 1');
    if (!circuit.bulb2Installed) missing.push('Bohlam 2');
    if (!circuit.wiresInstalled) missing.push('Kabel');
    if (missing.length > 0) {
      return {
        title: `Mode Rakit · Pasang ${missing.length} Komponen Lagi`,
        detail: `Klik kotak biru di papan proyek atau tombol di bawah untuk memasang: ${missing.join(', ')}.`,
        tone: 'warning',
      };
    }
  }

  if (!circuit.batteryInstalled || !circuit.wiresInstalled || !circuit.switchInstalled) {
    return {
      title: 'Kenapa Lampu Mati? Rangkaian Belum Lengkap',
      detail: 'Arus listrik membutuhkan sumber tenaga (baterai), sakelar, dan kabel yang tersambung penuh dalam lingkaran tertutup.',
      tone: 'warning',
    };
  }

  if (!circuit.switchClosed) {
    return {
      title: 'Kenapa Lampu Mati? Sakelar Terbuka (OFF)',
      detail: 'Saat sakelar terbuka, jembatan kabel terputus sehingga partikel elektron tidak dapat mengalir dari baterai ke bohlam.',
      tone: 'neutral',
    };
  }

  if (circuit.circuitType === 'series') {
    if (!circuit.bulb1Installed || !circuit.bulb2Installed) {
      const removed = !circuit.bulb1Installed && !circuit.bulb2Installed
        ? 'Kedua bohlam dilepas'
        : !circuit.bulb1Installed
          ? 'Bohlam 1 dilepas'
          : 'Bohlam 2 dilepas';
      return {
        title: `Kenapa Semua Padam? Rangkaian Seri Terputus (${removed})`,
        detail:
          'Pada rangkaian seri hanya ada SATU jalur kabel. Jika satu bohlam dicabut, jalannya putus sehingga elektron berhenti dan bohlam lain ikut padam.',
        tone: 'repel',
      };
    }
    return {
      title: 'Rangkaian Seri Menyala Redup (1 Jalur Tunggal)',
      detail:
        'Kenapa redup? Karena tenaga baterai 3V harus dibagi ke dua bohlam dalam satu jalur. Coba klik salah satu bohlam untuk melepasnya!',
      tone: 'active',
    };
  }

  if (!circuit.bulb1Installed && !circuit.bulb2Installed) {
    return {
      title: 'Rangkaian Paralel · Kedua Bohlam Dilepas',
      detail: 'Klik soket atau tombol Bohlam 1/2 untuk memasangnya kembali ke masing-masing cabang.',
      tone: 'warning',
    };
  }
  if (!circuit.bulb1Installed || !circuit.bulb2Installed) {
    const stillOn = circuit.bulb1Installed ? 'Bohlam 1' : 'Bohlam 2';
    const removed = circuit.bulb1Installed ? 'Bohlam 2' : 'Bohlam 1';
    return {
      title: `Kenapa ${stillOn} Tetap Menyala? Rangkaian Paralel Bercabang!`,
      detail: `Walau ${removed} dilepas, kabel menuju ${stillOn} punya cabang sendiri yang tetap tersambung ke baterai sehingga elektron tetap mengalir.`,
      tone: 'attract',
    };
  }
  return {
    title: 'Rangkaian Paralel Menyala Terang (2 Jalur Bercabang)',
    detail:
      'Kenapa lebih terang? Karena setiap cabang mendapat tenaga penuh dari baterai. Coba lepas satu bohlam dan bandingkan dengan rangkaian seri!',
    tone: 'active',
  };
}

export function BottomDock({
  activeTopic,
  collapsed,
  onToggleCollapse,
  magnetState,
  circuitState,
  onSetMagnetSubMode,
  onTestMaterialItem,
  onResetMaterialItems,
  onFlipMagnet,
  onMagnetPreset,
  onResetMagnets,
  onToggleMagnetVisual,
  onSetCircuitType,
  onToggleSwitch,
  onToggleComponent,
  onStartAssembly,
  onAssembleAll,
  onToggleElectrons,
  onCameraPreset,
  isNarrating,
  narrationCue,
  narrationProgress,
  hasUploadedAudioForActive,
  onStopNarration,
  onOpenQuiz,
}: BottomDockProps) {
  const obs = getObservation(activeTopic, magnetState, circuitState);

  const toneBarClass =
    obs.tone === 'repel'
      ? 'text-amber-200 bg-amber-950/85 border-amber-700/70'
      : obs.tone === 'attract'
        ? 'text-emerald-200 bg-emerald-950/85 border-emerald-700/70'
        : obs.tone === 'active'
          ? 'text-sky-200 bg-sky-950/85 border-sky-700/70'
          : obs.tone === 'warning'
            ? 'text-orange-200 bg-orange-950/85 border-orange-700/70'
            : 'text-slate-200 bg-slate-800/90 border-slate-700/80';

  return (
    <div className="fixed bottom-3 inset-x-3 z-20 pointer-events-none flex justify-center">
      <div
        className="w-full max-w-[780px] pointer-events-auto transition-transform duration-300 ease-out"
        style={{ transform: collapsed ? 'translateY(calc(100% - 28px))' : 'translateY(0)' }}
      >
        {/* Collapse / Expand Handle */}
        <div className="flex justify-center mb-1">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex items-center gap-1.5 px-3 py-1 rounded-t-xl rounded-b-lg bg-slate-900/95 border border-slate-700/90 text-slate-200 hover:text-white text-[11px] font-semibold shadow-md cursor-pointer transition-colors"
            title="Tekan tombol H untuk menyembunyikan atau menampilkan kontrol"
          >
            {collapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tampilkan Kontrol (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sembunyikan (H)</span>
              </>
            )}
          </button>
        </div>

        {/* Main Dock Surface */}
        <section className="w-full rounded-2xl bg-slate-900/96 border border-slate-700/90 shadow-xl overflow-hidden max-h-[40dvh] sm:max-h-none flex flex-col">
          {isNarrating && narrationCue ? (
            <div className="px-4 py-3 bg-slate-900 text-slate-100 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span className="text-xs sm:text-sm font-bold text-emerald-300 truncate">
                    {narrationCue.heading}
                  </span>
                  <span className="text-[11px] text-slate-400 hidden sm:inline whitespace-nowrap">
                    · {hasUploadedAudioForActive ? 'Voice Over Aktif' : 'Animasi Penjelasan'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onStopNarration}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600/90 hover:bg-red-600 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                  <span>Stop</span>
                </button>
              </div>

              <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                {narrationCue.caption}
              </p>

              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-[width] duration-150"
                  style={{ width: `${Math.round(narrationProgress * 100)}%` }}
                />
              </div>
            </div>
          ) : (
            <>
              {/* Live Grade 5 "Kenapa?" Science Explanation Strip */}
              <div className={`px-3.5 py-2.5 border-b flex items-start sm:items-center justify-between gap-2.5 ${toneBarClass}`}>
                <div className="flex items-start gap-2 min-w-0">
                  {obs.tone === 'repel' || obs.tone === 'warning' ? (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div className="min-w-0 text-xs leading-snug">
                    <span className="font-bold mr-1.5">{obs.title}:</span>
                    <span className="opacity-95">{obs.detail}</span>
                  </div>
                </div>

                {activeTopic === 'magnet' && magnetState.subMode === 'poles' && (
                  <div className="text-[11px] font-mono-tabular text-slate-300 whitespace-nowrap shrink-0">
                    {magnetState.distanceCm.toFixed(1)} cm
                  </div>
                )}

                {activeTopic === 'magnet' && magnetState.subMode === 'materials' && (
                  <div className="text-[11px] font-mono-tabular text-emerald-300 whitespace-nowrap shrink-0">
                    Menempel: {magnetState.attachedIds.length}/3
                  </div>
                )}
              </div>

              {/* Wrapped Compact Controls (scrollable safely on compact phone viewports) */}
              <div className="px-3 py-2.5 flex flex-wrap items-center justify-center gap-1.5 overflow-y-auto overscroll-contain">
                {activeTopic === 'magnet' ? (
                  <>
                    {/* Sub-Mode Switcher: Kutub & Medan vs Uji Benda */}
                    <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-800 border border-slate-700">
                      <button
                        type="button"
                        onClick={() => onSetMagnetSubMode('poles')}
                        className={`px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          magnetState.subMode === 'poles'
                            ? 'bg-sky-500 text-slate-950 shadow-xs'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Kutub & Medan
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetMagnetSubMode('materials')}
                        className={`px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          magnetState.subMode === 'materials'
                            ? 'bg-emerald-500 text-slate-950 shadow-xs'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Uji Benda
                      </button>
                    </div>

                    {magnetState.subMode === 'poles' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onMagnetPreset('attract')}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-emerald-950/90 text-emerald-200 hover:bg-emerald-900 border border-emerald-700/80 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Tarik (U↔S)
                        </button>
                        <button
                          type="button"
                          onClick={() => onMagnetPreset('repel-uu')}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-red-950/90 text-red-200 hover:bg-red-900 border border-red-700/80 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Tolak (U↔U)
                        </button>
                        <button
                          type="button"
                          onClick={() => onMagnetPreset('repel-ss')}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-blue-950/90 text-blue-200 hover:bg-blue-900 border border-blue-700/80 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Tolak (S↔S)
                        </button>

                        <button
                          type="button"
                          onClick={() => onFlipMagnet('A')}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <RefreshCw className="w-3 h-3" aria-hidden="true" />
                          <span>Balik A</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onFlipMagnet('B')}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <RefreshCw className="w-3 h-3" aria-hidden="true" />
                          <span>Balik B</span>
                        </button>
                        <button
                          type="button"
                          onClick={onResetMagnets}
                          className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          <span>Reset</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleMagnetVisual('showFilings')}
                          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                            magnetState.showFilings
                              ? 'bg-slate-100 text-slate-950 border-slate-100'
                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" aria-hidden="true" />
                          <span>Serbuk</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleMagnetVisual('showFieldLines')}
                          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                            magnetState.showFieldLines
                              ? 'bg-sky-500 text-slate-950 border-sky-500'
                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                          }`}
                        >
                          <Eye className="w-3 h-3" aria-hidden="true" />
                          <span>Medan</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleMagnetVisual('showCompass')}
                          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                            magnetState.showCompass
                              ? 'bg-slate-100 text-slate-950 border-slate-100'
                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                          }`}
                        >
                          <Compass className="w-3 h-3" aria-hidden="true" />
                          <span>Kompas</span>
                        </button>
                      </>
                    ) : (
                      /* Uji Benda Controls: 6 Test Objects + Reset */
                      <>
                        {TEST_MATERIALS_CATALOG.map((item) => {
                          const isAttached = magnetState.attachedIds.includes(item.id);
                          const isSelected = magnetState.lastTestedItem?.id === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => onTestMaterialItem(item.id)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                isAttached
                                  ? 'bg-emerald-950 text-emerald-200 border-emerald-500'
                                  : isSelected && !item.isMagnetic
                                    ? 'bg-amber-950 text-amber-200 border-amber-500'
                                    : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                              }`}
                            >
                              {item.name}
                              {isAttached ? ' ✓' : ''}
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={onResetMaterialItems}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          <span>Lepas & Reset</span>
                        </button>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-800 border border-slate-700">
                      <button
                        type="button"
                        onClick={() => onSetCircuitType('series')}
                        className={`px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          circuitState.circuitType === 'series'
                            ? 'bg-amber-400 text-slate-950 shadow-xs'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Seri
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetCircuitType('parallel')}
                        className={`px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          circuitState.circuitType === 'parallel'
                            ? 'bg-amber-400 text-slate-950 shadow-xs'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Paralel
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={onToggleSwitch}
                      className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        circuitState.switchClosed && circuitState.switchInstalled
                          ? 'bg-emerald-600 text-white border-emerald-500 hover:bg-emerald-500'
                          : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      <Power className="w-3 h-3" aria-hidden="true" />
                      <span>Sakelar: {circuitState.switchClosed ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleComponent('bulb1')}
                      className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        circuitState.bulb1Installed
                          ? 'bg-amber-950/90 text-amber-200 border-amber-600/80 hover:bg-amber-900'
                          : 'bg-slate-900 text-slate-400 border-slate-600 border-dashed hover:bg-slate-800'
                      }`}
                    >
                      <Lightbulb className="w-3 h-3" aria-hidden="true" />
                      <span>Bohlam 1: {circuitState.bulb1Installed ? 'Pasang' : 'Lepas'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleComponent('bulb2')}
                      className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        circuitState.bulb2Installed
                          ? 'bg-amber-950/90 text-amber-200 border-amber-600/80 hover:bg-amber-900'
                          : 'bg-slate-900 text-slate-400 border-slate-600 border-dashed hover:bg-slate-800'
                      }`}
                    >
                      <Lightbulb className="w-3 h-3" aria-hidden="true" />
                      <span>Bohlam 2: {circuitState.bulb2Installed ? 'Pasang' : 'Lepas'}</span>
                    </button>

                    {circuitState.assemblyMode ? (
                      <>
                        {!circuitState.batteryInstalled && (
                          <button
                            type="button"
                            onClick={() => onToggleComponent('battery')}
                            className="px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-sky-500 text-slate-950 hover:bg-sky-400 cursor-pointer whitespace-nowrap"
                          >
                            + Baterai
                          </button>
                        )}
                        {!circuitState.switchInstalled && (
                          <button
                            type="button"
                            onClick={() => onToggleComponent('switch')}
                            className="px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-sky-500 text-slate-950 hover:bg-sky-400 cursor-pointer whitespace-nowrap"
                          >
                            + Sakelar
                          </button>
                        )}
                        {!circuitState.wiresInstalled && (
                          <button
                            type="button"
                            onClick={() => onToggleComponent('wires')}
                            className="px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-sky-500 text-slate-950 hover:bg-sky-400 cursor-pointer whitespace-nowrap"
                          >
                            + Kabel
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={onAssembleAll}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-slate-100 text-slate-950 hover:bg-white cursor-pointer whitespace-nowrap"
                        >
                          Selesaikan
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={onStartAssembly}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Wrench className="w-3 h-3" aria-hidden="true" />
                          <span>Rakit Ulang</span>
                        </button>

                        <button
                          type="button"
                          onClick={onToggleElectrons}
                          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                            circuitState.showElectrons
                              ? 'bg-sky-500 text-slate-950 border-sky-500'
                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" aria-hidden="true" />
                          <span>Elektron</span>
                        </button>
                      </>
                    )}
                  </>
                )}

                {/* Direct Quiz Shortcut in Bottom Panel */}
                <button
                  type="button"
                  onClick={onOpenQuiz}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-amber-950/90 hover:bg-amber-900 text-amber-200 border border-amber-600/80 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ClipboardCheck className="w-3 h-3 text-amber-400" aria-hidden="true" />
                  <span>Kuis (20)</span>
                </button>

                {/* Compact Camera Angle Buttons */}
                <div className="flex items-center gap-1 pl-1.5 border-l border-slate-700">
                  <Camera className="w-3 h-3 text-slate-400" aria-hidden="true" />
                  {(
                    [
                      ['default', 'Normal'],
                      ['top', 'Atas'],
                      ['closeup', 'Dekat'],
                    ] as const
                  ).map(([preset, label]) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onCameraPreset(preset)}
                      className="px-2 py-1 rounded-md text-[11px] font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
