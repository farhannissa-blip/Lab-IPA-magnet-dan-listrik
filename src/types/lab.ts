export type LabTopic = 'magnet' | 'circuit';

export type MagnetSubMode = 'poles' | 'materials';

export type TestMaterialId = 'paku' | 'klip' | 'baut' | 'pensil' | 'penghapus' | 'kelereng';

export interface TestedMaterialInfo {
  id: TestMaterialId;
  name: string;
  material: string;
  isMagnetic: boolean;
  reason: string;
}

export type CircuitType = 'series' | 'parallel';

export type MagnetInteractionStatus = 'neutral' | 'attract' | 'repel' | 'snapped';

export type CameraPreset = 'default' | 'top' | 'closeup';

export interface MagnetLabState {
  subMode: MagnetSubMode;
  magnetAFlipped: boolean; // false: S left (-X), N right (+X); true: N left, S right
  magnetBFlipped: boolean; // false: S left (-X), N right (+X); true: N left, S right
  showFilings: boolean;
  showFieldLines: boolean;
  showCompass: boolean;
  distanceCm: number;
  interactionStatus: MagnetInteractionStatus;
  facingPoles: string; // e.g., "U ↔ S", "U ↔ U", "S ↔ S"
  lastTestedItem: TestedMaterialInfo | null;
  attachedIds: TestMaterialId[];
}

export type CircuitComponentId = 'battery' | 'switch' | 'bulb1' | 'bulb2' | 'wires';

export interface CircuitLabState {
  circuitType: CircuitType;
  switchClosed: boolean;
  batteryInstalled: boolean;
  switchInstalled: boolean;
  bulb1Installed: boolean;
  bulb2Installed: boolean;
  wiresInstalled: boolean;
  showElectrons: boolean;
  assemblyMode: boolean;
  bulb1Lit: boolean;
  bulb2Lit: boolean;
  bulbBrightness: 'off' | 'dim' | 'bright';
  currentFlowing: boolean;
}

export interface ScienceObservation {
  title: string;
  detail: string;
  tone: 'neutral' | 'attract' | 'repel' | 'active' | 'warning';
}
