import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomDock } from './components/BottomDock';
import { GuideModal } from './components/GuideModal';
import { QuizModal } from './components/QuizModal';
import { TopBar } from './components/TopBar';
import { UploadedVoiceTrack, VoiceOverModal } from './components/VoiceOverModal';
import { BUTTON_VOICE_OVER_URLS, ButtonVoiceKey } from './data/buttonVoiceOvers';
import { NARRATION_SCRIPTS } from './data/narrationScripts';
import { LabSceneController } from './three/LabSceneController';
import {
  CameraPreset,
  CircuitComponentId,
  CircuitLabState,
  CircuitType,
  LabTopic,
  MagnetLabState,
  MagnetSubMode,
  TestMaterialId,
} from './types/lab';
import { labAudio } from './utils/audio';

const INITIAL_MAGNET_STATE: MagnetLabState = {
  subMode: 'poles',
  magnetAFlipped: false,
  magnetBFlipped: false,
  showFilings: true,
  showFieldLines: true,
  showCompass: true,
  distanceCm: 4.9,
  interactionStatus: 'neutral',
  facingPoles: 'U ↔ S',
  lastTestedItem: null,
  attachedIds: [],
};

const INITIAL_CIRCUIT_STATE: CircuitLabState = {
  circuitType: 'series',
  switchClosed: true,
  batteryInstalled: true,
  switchInstalled: true,
  bulb1Installed: true,
  bulb2Installed: true,
  wiresInstalled: true,
  showElectrons: true,
  assemblyMode: false,
  bulb1Lit: true,
  bulb2Lit: true,
  bulbBrightness: 'dim',
  currentFlowing: true,
};

// Exact seconds inside each uploaded WAV clip when the dramatic 3D action fires
const SUB_ACTION_TRIGGER_SEC: Record<LabTopic, Record<number, number>> = {
  magnet: {
    1: 1.6, // "Saat Kutub Utara didekatkan dengan Kutub Selatan..." -> glide & snap!
    2: 3.6, // "sehingga Kutub Utara bertemu Kutub Utara... Wah! terpental!" -> push & bounce!
  },
  circuit: {
    0: 9.2, // "Saat sakelar ditutup, elektron mengalir..." -> flip switch ON!
    1: 3.1, // "jika bohlam 1 kita lepas... seketika aliran elektron berhenti!" -> remove Bulb 1!
    3: 2.3, // "coba kita lepas bohlam 1 di rangkaian paralel..." -> remove Bulb 1!
  },
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<LabSceneController | null>(null);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const buttonAudioRef = useRef<HTMLAudioElement | null>(null);
  const narrationTimerRef = useRef<number | null>(null);

  // Refs for sequential clip playback without stale closures
  const isNarratingRef = useRef(false);
  const narratingTopicRef = useRef<LabTopic | null>(null);
  const currentStepRef = useRef(0);
  const usingCustomSingleTrackRef = useRef(false);
  const subActionFiredRef = useRef<Record<number, boolean>>({});
  const mutedRef = useRef(false);
  const lastSpokenMaterialRef = useRef<TestMaterialId | null>(null);

  const [activeTopic, setActiveTopic] = useState<LabTopic>('magnet');
  const [magnetState, setMagnetState] = useState<MagnetLabState>(INITIAL_MAGNET_STATE);
  const [circuitState, setCircuitState] = useState<CircuitLabState>(INITIAL_CIRCUIT_STATE);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const circuitStateRef = useRef<CircuitLabState>(INITIAL_CIRCUIT_STATE);
  circuitStateRef.current = circuitState;
  mutedRef.current = muted;

  // Optional custom replacement audio tracks per topic (if null, plays the 4 built-in uploaded WAV clips!)
  const [voiceTracks, setVoiceTracks] = useState<Record<LabTopic, UploadedVoiceTrack | null>>({
    magnet: null,
    circuit: null,
  });

  // Synchronized explanation animation playback state
  const [isNarrating, setIsNarrating] = useState(false);
  const [narratingTopic, setNarratingTopic] = useState<LabTopic | null>(null);
  const [narrationStepIdx, setNarrationStepIdx] = useState(0);
  const [narrationProgress, setNarrationProgress] = useState(0);

  // Mount Three.js controller once inside isolated ref container
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const controller = new LabSceneController(mountEl, {
      onMagnetStateChange: (next) => setMagnetState(next),
      onCircuitStateChange: (next) => setCircuitState(next),
      onWebGLContextLost: () => setContextLost(true),
    });
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  const stopButtonVoice = useCallback(() => {
    if (buttonAudioRef.current) {
      buttonAudioRef.current.pause();
      buttonAudioRef.current.currentTime = 0;
    }
  }, []);

  const playButtonVoice = useCallback((key: ButtonVoiceKey) => {
    if (mutedRef.current || isNarratingRef.current) return;
    const url = BUTTON_VOICE_OVER_URLS[key];
    const audio = buttonAudioRef.current;
    if (!url || !audio) return;
    audio.pause();
    audio.src = url;
    audio.currentTime = 0;
    audio.muted = mutedRef.current;
    audio.play().catch(() => {});
  }, []);

  const stopNarration = useCallback(() => {
    if (narrationTimerRef.current !== null) {
      window.clearInterval(narrationTimerRef.current);
      narrationTimerRef.current = null;
    }
    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      voiceAudioRef.current.currentTime = 0;
    }
    controllerRef.current?.stopDemoMotion();
    isNarratingRef.current = false;
    narratingTopicRef.current = null;
    usingCustomSingleTrackRef.current = false;
    subActionFiredRef.current = {};
    setIsNarrating(false);
    setNarratingTopic(null);
    setNarrationProgress(0);
  }, []);

  // Helper to play a specific babak's embedded WAV clip cleanly
  const playBuiltInSegment = useCallback(
    (topic: LabTopic, stepIndex: number) => {
      const script = NARRATION_SCRIPTS[topic];
      const cue = script.cues[stepIndex];
      if (!cue || !voiceAudioRef.current) {
        stopNarration();
        return;
      }

      currentStepRef.current = stepIndex;
      subActionFiredRef.current[stepIndex] = false;
      setNarrationStepIdx(stepIndex);
      controllerRef.current?.applyNarrationStep(topic, stepIndex);

      const audio = voiceAudioRef.current;
      audio.src = cue.audioUrl;
      audio.currentTime = 0;
      audio.muted = muted;
      audio.play().catch(() => {});

      if (narrationTimerRef.current !== null) {
        window.clearInterval(narrationTimerRef.current);
      }
      narrationTimerRef.current = window.setInterval(() => {
        if (!isNarratingRef.current || !audio) return;
        const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 10;
        const clipFrac = Math.min(1, audio.currentTime / dur);
        setNarrationProgress((stepIndex + clipFrac) / script.cues.length);

        const triggerSec = SUB_ACTION_TRIGGER_SEC[topic][stepIndex];
        if (
          triggerSec !== undefined &&
          !subActionFiredRef.current[stepIndex] &&
          audio.currentTime >= triggerSec
        ) {
          subActionFiredRef.current[stepIndex] = true;
          controllerRef.current?.triggerNarrationSubAction(topic, stepIndex);
        }
      }, 100);
    },
    [muted, stopNarration],
  );

  // Start choreographed 3D explanation animation synced with the 4 uploaded WAV files (or custom single file)
  const startNarration = useCallback(
    (topic: LabTopic, startStep = 0) => {
      stopButtonVoice();
      stopNarration();
      setActiveTopic(topic);
      setDockCollapsed(false);
      isNarratingRef.current = true;
      narratingTopicRef.current = topic;
      setIsNarrating(true);
      setNarratingTopic(topic);
      setNarrationProgress(startStep / NARRATION_SCRIPTS[topic].cues.length);

      const customTrack = voiceTracks[topic];
      const script = NARRATION_SCRIPTS[topic];

      if (customTrack && voiceAudioRef.current) {
        usingCustomSingleTrackRef.current = true;
        currentStepRef.current = startStep;
        setNarrationStepIdx(startStep);
        controllerRef.current?.applyNarrationStep(topic, startStep);

        const audio = voiceAudioRef.current;
        audio.src = customTrack.url;
        audio.currentTime = 0;
        audio.muted = muted;
        audio.play().catch(() => {});

        narrationTimerRef.current = window.setInterval(() => {
          if (!isNarratingRef.current || !audio || audio.ended) return;
          const dur =
            Number.isFinite(audio.duration) && audio.duration > 0
              ? audio.duration
              : script.defaultDurationSec;
          const frac = Math.max(0, Math.min(1, audio.currentTime / dur));
          setNarrationProgress(frac);

          let nextStep = 0;
          for (let i = script.cues.length - 1; i >= 0; i--) {
            if (frac >= script.cues[i].startFrac) {
              nextStep = i;
              break;
            }
          }
          if (nextStep !== currentStepRef.current) {
            currentStepRef.current = nextStep;
            setNarrationStepIdx(nextStep);
            controllerRef.current?.applyNarrationStep(topic, nextStep);
            window.setTimeout(() => {
              if (isNarratingRef.current && currentStepRef.current === nextStep) {
                controllerRef.current?.triggerNarrationSubAction(topic, nextStep);
              }
            }, 1800);
          }
        }, 120);
      } else {
        usingCustomSingleTrackRef.current = false;
        playBuiltInSegment(topic, startStep);
      }
    },
    [muted, playBuiltInSegment, stopButtonVoice, stopNarration, voiceTracks],
  );

  // Advance automatically to the next babak's WAV clip when the current WAV finishes
  const handleAudioEnded = useCallback(() => {
    if (!isNarratingRef.current || !narratingTopicRef.current) return;
    if (usingCustomSingleTrackRef.current) {
      stopNarration();
      return;
    }
    const topic = narratingTopicRef.current;
    const nextStep = currentStepRef.current + 1;
    if (nextStep < NARRATION_SCRIPTS[topic].cues.length) {
      playBuiltInSegment(topic, nextStep);
    } else {
      setNarrationProgress(1);
      stopNarration();
    }
  }, [playBuiltInSegment, stopNarration]);

  const voiceTracksRef = useRef(voiceTracks);
  voiceTracksRef.current = voiceTracks;

  // Cleanup audio object URLs & intervals only on unmount
  useEffect(() => {
    return () => {
      if (narrationTimerRef.current !== null) {
        window.clearInterval(narrationTimerRef.current);
      }
      if (voiceTracksRef.current.magnet) URL.revokeObjectURL(voiceTracksRef.current.magnet.url);
      if (voiceTracksRef.current.circuit) URL.revokeObjectURL(voiceTracksRef.current.circuit.url);
    };
  }, []);

  // Speak material explanation automatically when dragging the 3D magnet onto an item in Uji Benda mode
  useEffect(() => {
    const testedId = magnetState.lastTestedItem?.id ?? null;
    if (!testedId) {
      lastSpokenMaterialRef.current = null;
      return;
    }
    if (magnetState.subMode === 'materials' && testedId !== lastSpokenMaterialRef.current) {
      lastSpokenMaterialRef.current = testedId;
      const materialVoiceMap: Record<TestMaterialId, ButtonVoiceKey> = {
        paku: 'A_uji_paku',
        klip: 'A_uji_klip',
        baut: 'A_uji_baut',
        pensil: 'A_uji_pensil',
        penghapus: 'A_uji_penghapus',
        kelereng: 'A_uji_kelereng',
      };
      playButtonVoice(materialVoiceMap[testedId]);
    }
  }, [magnetState.lastTestedItem, magnetState.subMode, playButtonVoice]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (
        e.code === 'Space' &&
        activeTopic === 'circuit' &&
        !guideOpen &&
        !voiceModalOpen &&
        !quizOpen
      ) {
        e.preventDefault();
        const prev = circuitStateRef.current;
        controllerRef.current?.toggleSwitch();
        if (prev.switchInstalled) {
          playButtonVoice(prev.switchClosed ? 'B_sakelar_off' : 'B_sakelar_on');
        }
      } else if (e.key === 'Escape') {
        if (guideOpen) setGuideOpen(false);
        if (voiceModalOpen) setVoiceModalOpen(false);
        if (quizOpen) setQuizOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTopic, guideOpen, playButtonVoice, quizOpen, voiceModalOpen]);

  const handleSelectTopic = useCallback(
    (topic: LabTopic) => {
      if (isNarrating) stopNarration();
      stopButtonVoice();
      setActiveTopic(topic);
      controllerRef.current?.setTopic(topic);
    },
    [isNarrating, stopButtonVoice, stopNarration],
  );

  const handleOpenQuiz = useCallback(() => {
    if (isNarrating) stopNarration();
    stopButtonVoice();
    setQuizOpen(true);
  }, [isNarrating, stopButtonVoice, stopNarration]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      mutedRef.current = next;
      labAudio.setMuted(next);
      if (voiceAudioRef.current) voiceAudioRef.current.muted = next;
      if (buttonAudioRef.current) {
        buttonAudioRef.current.muted = next;
        if (next) buttonAudioRef.current.pause();
      }
      return next;
    });
  }, []);

  const handleUploadAudio = useCallback((topic: LabTopic, file: File) => {
    const objectUrl = URL.createObjectURL(file);
    setVoiceTracks((prev) => {
      if (prev[topic]) URL.revokeObjectURL(prev[topic]!.url);
      return {
        ...prev,
        [topic]: { fileName: file.name, url: objectUrl, durationSec: null },
      };
    });

    const probe = new Audio(objectUrl);
    probe.addEventListener('loadedmetadata', () => {
      const dur = Number.isFinite(probe.duration) ? probe.duration : null;
      setVoiceTracks((prev) => {
        const cur = prev[topic];
        if (!cur || cur.url !== objectUrl) return prev;
        return { ...prev, [topic]: { ...cur, durationSec: dur } };
      });
    });
  }, []);

  const handleRemoveAudio = useCallback(
    (topic: LabTopic) => {
      if (isNarrating && narratingTopic === topic) {
        stopNarration();
      }
      setVoiceTracks((prev) => {
        if (prev[topic]) URL.revokeObjectURL(prev[topic]!.url);
        return { ...prev, [topic]: null };
      });
    },
    [isNarrating, narratingTopic, stopNarration],
  );

  const handleSetMagnetSubMode = useCallback(
    (mode: MagnetSubMode) => {
      controllerRef.current?.setMagnetSubMode(mode);
      if (mode === 'materials') {
        lastSpokenMaterialRef.current = null;
        playButtonVoice('A_mode_uji_benda');
      } else {
        stopButtonVoice();
      }
    },
    [playButtonVoice, stopButtonVoice],
  );

  const handleTestMaterialItem = useCallback(
    (id: TestMaterialId) => {
      lastSpokenMaterialRef.current = id;
      controllerRef.current?.testMaterialItem(id);
      const materialVoiceMap: Record<TestMaterialId, ButtonVoiceKey> = {
        paku: 'A_uji_paku',
        klip: 'A_uji_klip',
        baut: 'A_uji_baut',
        pensil: 'A_uji_pensil',
        penghapus: 'A_uji_penghapus',
        kelereng: 'A_uji_kelereng',
      };
      playButtonVoice(materialVoiceMap[id]);
    },
    [playButtonVoice],
  );

  const handleResetMaterialItems = useCallback(() => {
    lastSpokenMaterialRef.current = null;
    stopButtonVoice();
    controllerRef.current?.resetMaterialItems();
  }, [stopButtonVoice]);

  const handleFlipMagnet = useCallback(
    (id: 'A' | 'B') => {
      controllerRef.current?.flipMagnet(id);
      playButtonVoice('A_balik_magnet');
    },
    [playButtonVoice],
  );

  const handleMagnetPreset = useCallback(
    (mode: 'attract' | 'repel-uu' | 'repel-ss') => {
      controllerRef.current?.applyMagnetPreset(mode);
      if (mode === 'attract') playButtonVoice('A_tarik_us');
      else if (mode === 'repel-uu') playButtonVoice('A_tolak_uu');
      else playButtonVoice('A_tolak_ss');
    },
    [playButtonVoice],
  );

  const handleResetMagnets = useCallback(() => {
    stopButtonVoice();
    controllerRef.current?.resetMagnets();
  }, [stopButtonVoice]);

  const handleToggleMagnetVisual = useCallback(
    (key: 'showFilings' | 'showFieldLines' | 'showCompass') => {
      setMagnetState((prev) => {
        const nextVal = !prev[key];
        controllerRef.current?.setMagnetVisualOptions({ [key]: nextVal });
        if (nextVal) {
          if (key === 'showFilings') playButtonVoice('A_serbuk_besi');
          else if (key === 'showFieldLines') playButtonVoice('A_garis_medan');
          else playButtonVoice('A_kompas');
        }
        return { ...prev, [key]: nextVal };
      });
    },
    [playButtonVoice],
  );

  const handleSetCircuitType = useCallback(
    (type: CircuitType) => {
      controllerRef.current?.setCircuitType(type);
      playButtonVoice(type === 'series' ? 'B_seri' : 'B_paralel');
    },
    [playButtonVoice],
  );

  const handleToggleSwitch = useCallback(() => {
    const prev = circuitStateRef.current;
    controllerRef.current?.toggleSwitch();
    if (prev.switchInstalled) {
      playButtonVoice(prev.switchClosed ? 'B_sakelar_off' : 'B_sakelar_on');
    }
  }, [playButtonVoice]);

  const handleToggleComponent = useCallback(
    (id: CircuitComponentId) => {
      const prev = circuitStateRef.current;
      controllerRef.current?.toggleCircuitComponent(id);

      if (id === 'battery' && !prev.batteryInstalled) {
        playButtonVoice('B_pasang_baterai');
      } else if (id === 'wires' && !prev.wiresInstalled) {
        playButtonVoice('B_pasang_kabel');
      } else if (id === 'bulb1') {
        if (!prev.bulb1Installed) {
          playButtonVoice('B_bohlam_pasang');
        } else {
          playButtonVoice(prev.circuitType === 'series' ? 'B_lepas_seri' : 'B_lepas_paralel');
        }
      } else if (id === 'bulb2') {
        if (!prev.bulb2Installed) {
          playButtonVoice('B_bohlam_pasang');
        } else {
          playButtonVoice(prev.circuitType === 'series' ? 'B_lepas_seri' : 'B_lepas_paralel');
        }
      }
    },
    [playButtonVoice],
  );

  const handleStartAssembly = useCallback(() => {
    controllerRef.current?.startGuidedAssembly();
    playButtonVoice('B_rakit_ulang');
  }, [playButtonVoice]);

  const handleAssembleAll = useCallback(() => {
    stopButtonVoice();
    controllerRef.current?.assembleAllComponents();
  }, [stopButtonVoice]);

  const handleToggleElectrons = useCallback(() => {
    setCircuitState((prev) => {
      const nextVal = !prev.showElectrons;
      controllerRef.current?.setShowElectrons(nextVal);
      if (nextVal) {
        playButtonVoice('B_elektron');
      }
      return { ...prev, showElectrons: nextVal };
    });
  }, [playButtonVoice]);

  const handleCameraPreset = useCallback((preset: CameraPreset) => {
    controllerRef.current?.setCameraPreset(preset);
  }, []);

  const activeNarrationCue =
    isNarrating && narratingTopic
      ? NARRATION_SCRIPTS[narratingTopic].cues[narrationStepIdx] ?? null
      : null;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#e2d4c2]">
      {/* Native audio elements for narration animation & interactive button voice-overs */}
      <audio ref={voiceAudioRef} onEnded={handleAudioEnded} className="hidden" />
      <audio ref={buttonAudioRef} className="hidden" />

      {/* Isolated WebGL Canvas Container */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 w-full h-full touch-none"
        aria-label="Viewport Laboratorium 3D Interaktif"
      />

      {/* Graceful WebGL fallback if context is lost */}
      {contextLost && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/95 p-6">
          <div className="max-w-md rounded-2xl bg-slate-800 border border-slate-700 p-6 text-center shadow-xl text-slate-100">
            <h2 className="text-base font-bold">Tampilan 3D Terhenti</h2>
            <p className="mt-2 text-sm text-slate-300">
              Konteks grafis WebGL terputus. Muat ulang halaman untuk menjalankan kembali laboratorium 3D.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 rounded-lg bg-sky-500 text-slate-950 text-sm font-semibold hover:bg-sky-400 cursor-pointer"
            >
              Muat Ulang Lab
            </button>
          </div>
        </div>
      )}

      {/* Top Navigation, Topic Switcher, Voice Over, Quiz & Play Animation Button */}
      <TopBar
        activeTopic={activeTopic}
        onSelectTopic={handleSelectTopic}
        muted={muted}
        onToggleMute={handleToggleMute}
        onOpenGuide={() => setGuideOpen(true)}
        onOpenQuiz={handleOpenQuiz}
        onOpenVoiceOver={() => setVoiceModalOpen(true)}
        hasUploadedAudioForActive={true}
        isNarrating={isNarrating}
        onToggleNarration={() => {
          if (isNarrating) stopNarration();
          else startNarration(activeTopic, 0);
        }}
      />

      {/* Unified Collapsible Bottom Control Dock + Live Narration Subtitles */}
      <BottomDock
        activeTopic={activeTopic}
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        magnetState={magnetState}
        circuitState={circuitState}
        onSetMagnetSubMode={handleSetMagnetSubMode}
        onTestMaterialItem={handleTestMaterialItem}
        onResetMaterialItems={handleResetMaterialItems}
        onFlipMagnet={handleFlipMagnet}
        onMagnetPreset={handleMagnetPreset}
        onResetMagnets={handleResetMagnets}
        onToggleMagnetVisual={handleToggleMagnetVisual}
        onSetCircuitType={handleSetCircuitType}
        onToggleSwitch={handleToggleSwitch}
        onToggleComponent={handleToggleComponent}
        onStartAssembly={handleStartAssembly}
        onAssembleAll={handleAssembleAll}
        onToggleElectrons={handleToggleElectrons}
        onCameraPreset={handleCameraPreset}
        isNarrating={isNarrating}
        narrationCue={activeNarrationCue}
        narrationProgress={narrationProgress}
        hasUploadedAudioForActive={true}
        onStopNarration={stopNarration}
        onOpenQuiz={handleOpenQuiz}
      />

      {/* Voice Over Script & Audio Upload Modal */}
      <VoiceOverModal
        open={voiceModalOpen}
        activeTopic={activeTopic}
        onClose={() => setVoiceModalOpen(false)}
        voiceTracks={voiceTracks}
        onUploadAudio={handleUploadAudio}
        onRemoveAudio={handleRemoveAudio}
        isPlaying={isNarrating}
        playingTopic={narratingTopic}
        onStartPlay={startNarration}
        onStopPlay={stopNarration}
      />

      {/* Grade 5 Study Guide Modal */}
      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />

      {/* 20-Question Responsive Quiz Modal (HP, iPad, Laptop) */}
      <QuizModal open={quizOpen} onClose={() => setQuizOpen(false)} />
    </main>
  );
}
