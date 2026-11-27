import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CameraPreset,
  CircuitComponentId,
  CircuitLabState,
  CircuitType,
  LabTopic,
  MagnetInteractionStatus,
  MagnetLabState,
  MagnetSubMode,
  TestMaterialId,
} from '../types/lab';
import { labAudio } from '../utils/audio';
import { createProceduralTextures, ProceduralTexturePack } from './textures';
import {
  BarMagnetRig,
  CompassRig,
  createBarMagnet,
  createFieldLinesSystem,
  createIronFilingsSystem,
  createLabCompass,
  createLabWorkbench,
  FieldLinesSystem,
  IronFilingsSystem,
} from './models/magnetModels';
import {
  CircuitBoardRig,
  createCircuitProjectBoard,
  getBulbSlotPosition,
  WireBranch,
} from './models/circuitModels';
import { createIndoorLabRoom } from './models/labRoom';
import {
  createMaterialTestObjects,
  TestMaterialObject,
} from './models/materialTestModels';

// Module-scope scratch math objects to prevent per-frame GC allocations
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _rayPoint = new THREE.Vector3();
const _dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.25);

interface PolePoint {
  x: number;
  y: number;
  z: number;
  charge: number; // +1 for North (U), -1 for South (S)
}

interface MagnetPhysicsBody {
  rig: BarMagnetRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  rotY: number;
  targetRotY: number;
  repelFlash: number;
  hovered: boolean;
}

export interface LabSceneCallbacks {
  onMagnetStateChange: (state: MagnetLabState) => void;
  onCircuitStateChange: (state: CircuitLabState) => void;
  onWebGLContextLost?: () => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function detectMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const smallScreen = Math.min(window.innerWidth, window.innerHeight) < 768;
  const mobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  return coarse || smallScreen || mobileUA;
}

export class LabSceneController {
  private container: HTMLElement;
  private callbacks: LabSceneCallbacks;
  private isSoftwareGl: boolean;
  private isMobile: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTexturePack;
  private envRT: THREE.WebGLRenderTarget;

  private workbench: THREE.Group;
  private labRoomDispose: () => void = () => {};
  private magnetLabMat: THREE.Object3D | null = null;
  private magnetTopicGroup: THREE.Group;
  private circuitTopicGroup: THREE.Group;

  // Topic A objects
  private magA: MagnetPhysicsBody;
  private magB: MagnetPhysicsBody;
  private filings: IronFilingsSystem;
  private fieldLines: FieldLinesSystem;
  private compass: CompassRig;
  private materialTestGroup: THREE.Group;
  private testItems: TestMaterialObject[] = [];
  private poles: PolePoint[] = [
    { x: 0, y: 0.24, z: 0, charge: 1 },
    { x: 0, y: 0.24, z: 0, charge: -1 },
    { x: 0, y: 0.24, z: 0, charge: 1 },
    { x: 0, y: 0.24, z: 0, charge: -1 },
  ];
  private magnetState: MagnetLabState = {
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
  private lastRepelSoundTime = 0;
  private lastSnapSoundTime = 0;
  private lastMagnetEmitTime = 0;
  private wasSnapped = false;
  private lastMagSignature = '';
  private filingsSettleTimer = 0.6;
  private demoSlideTargetA: number | null = null;
  private demoSlideTargetAZ: number | null = null;

  // Topic B objects
  private circuitBoard: CircuitBoardRig;
  private circuitState: CircuitLabState = {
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
  private switchBladeAngle = 0;
  private bulb1Glow = 0;
  private bulb2Glow = 0;
  private electronPhase = 0;

  // Active topic & camera transition
  private activeTopic: LabTopic = 'magnet';
  private camTransitionActive = false;
  private camTargetPos = new THREE.Vector3(0, 7.6, 8.6);
  private camTargetLook = new THREE.Vector3(0, 0.2, 0.2);

  // Pointer & drag state
  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();
  private draggingMagnet: MagnetPhysicsBody | null = null;
  private dragOffsetX = 0;
  private dragOffsetZ = 0;
  private pointerDownClient = { x: 0, y: 0 };
  private lastHoverRaycast = 0;

  // Loop lifecycle & smart idle sleep for mobile battery/CPU savings
  private frameId = 0;
  private disposed = false;
  private lastTimestamp = 0;
  private lastRenderTime = 0;
  private elapsed = 0;
  private activeWakeTimer = 2.0;

  constructor(container: HTMLElement, callbacks: LabSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.isMobile = detectMobileDevice();
    const lowPowerGpu = this.isSoftwareGl || this.isMobile;

    // 1. Renderer setup following Three.js skill PBR + Mobile/Software-WebGL Guard standards
    this.renderer = new THREE.WebGLRenderer({
      antialias: !lowPowerGpu,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      lowPowerGpu ? 1 : Math.min(window.devicePixelRatio, 1.4),
    );
    this.renderer.shadowMap.enabled = !lowPowerGpu;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    // 2. Scene, warm bright indoor school physics laboratory background & soft FogExp2, and RoomEnvironment IBL
    this.scene = new THREE.Scene();
    const bgHex = 0xe2d4c2;
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, 0.0055);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.72;
    pmremGenerator.dispose();

    // 3. Camera & OrbitControls
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 140);
    this.camera.position.set(0, 8.2, 9.6);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.2, 0.2);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.zoomSpeed = 1.2;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 44;
    this.controls.maxPolarAngle = Math.PI * 0.47;
    this.controls.minPolarAngle = 0.14;
    this.controls.addEventListener('start', () => {
      this.camTransitionActive = false;
      this.wakeRender(1.2);
    });
    this.controls.addEventListener('change', () => {
      this.wakeRender(0.6);
    });

    // 4. Bright School Physics Laboratory Indoor Lighting Rig (daylight windows + overhead LED ceiling panels)
    const hemiLight = new THREE.HemisphereLight(0xfffaf2, 0x8a6d55, 1.15);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7e6, 1.55);
    keyLight.position.set(-5.8, 10.5, 5.2);
    keyLight.castShadow = !lowPowerGpu;
    if (!lowPowerGpu) {
      keyLight.shadow.mapSize.set(512, 512);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 26;
      const d = 8.5;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdceeff, 0.68);
    rimLight.position.set(8.2, 6.5, -5.5);
    this.scene.add(rimLight);

    // 5. Procedural textures, indoor lab room architecture & shared workbench
    const maxAniso = lowPowerGpu ? 1 : Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    this.textures = createProceduralTextures(maxAniso);

    const labRoom = createIndoorLabRoom(maxAniso);
    this.scene.add(labRoom.group);
    this.labRoomDispose = labRoom.disposeTextures;

    this.workbench = createLabWorkbench(this.textures);
    this.magnetLabMat = this.workbench.getObjectByName('magnetLabMat') ?? null;
    this.scene.add(this.workbench);

    // 6. Build Topic A: Magnet Lab Group
    this.magnetTopicGroup = new THREE.Group();
    this.scene.add(this.magnetTopicGroup);

    const rigA = createBarMagnet('A', this.textures);
    const rigB = createBarMagnet('B', this.textures);
    this.magnetTopicGroup.add(rigA.group, rigB.group);

    this.magA = {
      rig: rigA,
      x: -2.45,
      z: 0,
      vx: 0,
      vz: 0,
      rotY: 0,
      targetRotY: 0,
      repelFlash: 0,
      hovered: false,
    };
    this.magB = {
      rig: rigB,
      x: 2.45,
      z: 0,
      vx: 0,
      vz: 0,
      rotY: 0,
      targetRotY: 0,
      repelFlash: 0,
      hovered: false,
    };
    this.syncMagnetTransforms();

    this.filings = createIronFilingsSystem(lowPowerGpu);
    this.filings.mesh.position.y = 0.055;
    this.magnetTopicGroup.add(this.filings.mesh);

    this.fieldLines = createFieldLinesSystem(lowPowerGpu ? 10 : 14, lowPowerGpu ? 20 : 28);
    this.magnetTopicGroup.add(this.fieldLines.group);

    this.compass = createLabCompass(this.textures, lowPowerGpu);
    this.compass.group.position.set(0, 0.032, -2.55);
    this.magnetTopicGroup.add(this.compass.group);

    // Build Material Test Objects (visible when subMode === 'materials')
    const matTest = createMaterialTestObjects(this.textures);
    this.materialTestGroup = matTest.group;
    this.materialTestGroup.visible = false;
    this.testItems = matTest.items;
    this.magnetTopicGroup.add(this.materialTestGroup);

    // 7. Build Topic B: Circuit Builder Group
    this.circuitTopicGroup = new THREE.Group();
    this.circuitTopicGroup.visible = false;
    this.scene.add(this.circuitTopicGroup);

    this.circuitBoard = createCircuitProjectBoard(this.textures, lowPowerGpu);
    this.circuitTopicGroup.add(this.circuitBoard.root);

    this.recomputeCircuitLogic(false);
    this.updatePolePositions();
    this.updateIronFilings(1);
    this.updateFieldLines();

    // Pre-warm shaders on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.bindEvents();
    this.callbacks.onMagnetStateChange({ ...this.magnetState });
    this.callbacks.onCircuitStateChange({ ...this.circuitState });

    // Start render loop
    this.lastTimestamp = performance.now();
    this.tick();
  }

  // ==================== PUBLIC API FOR REACT HUD ====================

  public setTopic(topic: LabTopic): void {
    if (this.activeTopic === topic) return;
    this.activeTopic = topic;
    this.draggingMagnet = null;
    this.controls.enabled = true;

    this.magnetTopicGroup.visible = topic === 'magnet';
    if (this.magnetLabMat) this.magnetLabMat.visible = topic === 'magnet';
    this.circuitTopicGroup.visible = topic === 'circuit';

    this.setCameraPreset('default');
  }

  private wakeRender(durationSec = 1.2): void {
    if (this.activeWakeTimer < durationSec) {
      this.activeWakeTimer = durationSec;
    }
  }

  private getViewportPullbackScale(): number {
    const aspect = this.camera.aspect || 1.6;
    return aspect < 1.15 ? Math.min(1.42, 1.16 / Math.max(0.58, aspect)) : 1;
  }

  private setCameraGoal(
    posX: number,
    posY: number,
    posZ: number,
    lookX: number,
    lookY: number,
    lookZ: number,
  ): void {
    this.camTransitionActive = true;
    this.wakeRender(1.8);
    const scale = this.getViewportPullbackScale();
    this.camTargetLook.set(lookX, lookY, lookZ);
    this.camTargetPos.set(
      lookX + (posX - lookX) * scale,
      lookY + (posY - lookY) * scale,
      lookZ + (posZ - lookZ) * scale,
    );
  }

  public setCameraPreset(preset: CameraPreset): void {
    if (this.activeTopic === 'magnet') {
      if (preset === 'top') {
        this.setCameraGoal(0, 15.8, 2.2, 0, 0.1, 0);
      } else if (preset === 'closeup') {
        this.setCameraGoal(0, 5.4, 7.2, 0, 0.25, 0);
      } else {
        this.setCameraGoal(0, 8.2, 9.6, 0, 0.2, 0.2);
      }
    } else {
      if (preset === 'top') {
        this.setCameraGoal(0, 15.4, 2.0, 0, 0.35, 0);
      } else if (preset === 'closeup') {
        this.setCameraGoal(0.8, 5.8, 7.2, 0.3, 0.55, -0.15);
      } else {
        this.setCameraGoal(0, 8.4, 9.4, 0, 0.35, 0.1);
      }
    }
  }

  // --- Topic A Controls ---

  public flipMagnet(id: 'A' | 'B'): void {
    this.wakeRender(1.4);
    const body = id === 'A' ? this.magA : this.magB;
    if (id === 'A') {
      this.magnetState.magnetAFlipped = !this.magnetState.magnetAFlipped;
      body.targetRotY = this.magnetState.magnetAFlipped ? Math.PI : 0;
    } else {
      this.magnetState.magnetBFlipped = !this.magnetState.magnetBFlipped;
      body.targetRotY = this.magnetState.magnetBFlipped ? Math.PI : 0;
    }
    labAudio.playComponentPop(true);
    this.wasSnapped = false;
    this.updateFacingPolesMetadata();
    this.callbacks.onMagnetStateChange({ ...this.magnetState });
  }

  public applyMagnetPreset(mode: 'attract' | 'repel-uu' | 'repel-ss'): void {
    this.wakeRender(2.0);
    this.draggingMagnet = null;
    this.controls.enabled = true;
    this.wasSnapped = false;

    if (mode === 'attract') {
      // U (right of A) facing S (left of B)
      this.magnetState.magnetAFlipped = false;
      this.magnetState.magnetBFlipped = false;
      this.magA.targetRotY = 0;
      this.magB.targetRotY = 0;
      this.magA.x = -2.05;
      this.magB.x = 2.05;
    } else if (mode === 'repel-uu') {
      // U (right of A) facing U (left of B)
      this.magnetState.magnetAFlipped = false;
      this.magnetState.magnetBFlipped = true;
      this.magA.targetRotY = 0;
      this.magB.targetRotY = Math.PI;
      // Place close enough to trigger an immediate dramatic repulsion bounce!
      this.magA.x = -1.78;
      this.magB.x = 1.78;
    } else {
      // S (right of A) facing S (left of B)
      this.magnetState.magnetAFlipped = true;
      this.magnetState.magnetBFlipped = false;
      this.magA.targetRotY = Math.PI;
      this.magB.targetRotY = 0;
      this.magA.x = -1.78;
      this.magB.x = 1.78;
    }
    this.magA.z = 0;
    this.magB.z = 0;
    this.magA.vx = 0;
    this.magA.vz = 0;
    this.magB.vx = 0;
    this.magB.vz = 0;
    this.updateFacingPolesMetadata();
    this.callbacks.onMagnetStateChange({ ...this.magnetState });
  }

  public resetMagnets(): void {
    this.wakeRender(1.5);
    this.draggingMagnet = null;
    this.controls.enabled = true;
    this.wasSnapped = false;
    this.magnetState.magnetAFlipped = false;
    this.magnetState.magnetBFlipped = false;
    this.magA.targetRotY = 0;
    this.magB.targetRotY = 0;
    this.magA.x = -2.45;
    this.magA.z = 0;
    this.magA.vx = 0;
    this.magA.vz = 0;
    this.magB.x = 2.45;
    this.magB.z = 0;
    this.magB.vx = 0;
    this.magB.vz = 0;
    this.updateFacingPolesMetadata();
    this.callbacks.onMagnetStateChange({ ...this.magnetState });
  }

  public setMagnetVisualOptions(opts: Partial<Pick<MagnetLabState, 'showFilings' | 'showFieldLines' | 'showCompass'>>): void {
    this.wakeRender(1.2);
    if (opts.showFilings !== undefined) {
      this.magnetState.showFilings = opts.showFilings;
      this.filings.mesh.visible = opts.showFilings;
      if (opts.showFilings) this.filingsSettleTimer = 0.5;
    }
    if (opts.showFieldLines !== undefined) {
      this.magnetState.showFieldLines = opts.showFieldLines;
      this.fieldLines.group.visible = opts.showFieldLines;
      if (opts.showFieldLines) this.lastMagSignature = '';
    }
    if (opts.showCompass !== undefined) {
      this.magnetState.showCompass = opts.showCompass;
      this.compass.group.visible = opts.showCompass && this.magnetState.subMode === 'poles';
    }
    this.callbacks.onMagnetStateChange({ ...this.magnetState });
  }

  public setMagnetSubMode(subMode: MagnetSubMode): void {
    if (this.magnetState.subMode === subMode) return;
    this.wakeRender(1.5);
    this.magnetState.subMode = subMode;
    this.draggingMagnet = null;
    this.controls.enabled = true;
    this.demoSlideTargetA = null;
    this.demoSlideTargetAZ = null;

    const isMaterials = subMode === 'materials';
    this.materialTestGroup.visible = isMaterials;
    this.magB.rig.group.visible = !isMaterials;
    this.filings.mesh.visible = !isMaterials && this.magnetState.showFilings;
    this.fieldLines.group.visible = !isMaterials && this.magnetState.showFieldLines;
    this.compass.group.visible = !isMaterials && this.magnetState.showCompass;

    if (isMaterials) {
      this.resetMaterialItemsInternal();
    } else {
      this.resetMagnets();
      return;
    }

    this.callbacks.onMagnetStateChange({ ...this.magnetState });
  }

  public testMaterialItem(id: TestMaterialId): void {
    this.wakeRender(2.2);
    if (this.activeTopic !== 'magnet') this.setTopic('magnet');
    if (this.magnetState.subMode !== 'materials') {
      this.setMagnetSubMode('materials');
    }
    const item = this.testItems.find((it) => it.info.id === id);
    if (!item) return;

    // If item is already attached, highlight its info immediately
    if (item.attachedPole !== null) {
      this.magnetState.lastTestedItem = item.info;
      this.callbacks.onMagnetStateChange({ ...this.magnetState });
      return;
    }

    // Smoothly glide Magnet A's right pole right next to the target test item
    this.demoSlideTargetA = THREE.MathUtils.clamp(item.x - 1.92, -3.8, 3.5);
    this.demoSlideTargetAZ = THREE.MathUtils.clamp(item.z, -2.5, 2.5);
  }

  public resetMaterialItems(): void {
    this.wakeRender(1.2);
    this.resetMaterialItemsInternal();
    labAudio.playComponentPop(false);
    this.callbacks.onMagnetStateChange({ ...this.magnetState });
  }

  private resetMaterialItemsInternal(): void {
    this.demoSlideTargetA = null;
    this.demoSlideTargetAZ = null;
    this.magnetState.magnetAFlipped = false;
    this.magA.targetRotY = 0;
    this.magA.rotY = 0;
    this.magA.x = -2.6;
    this.magA.z = 0;
    this.magA.vx = 0;
    this.magA.vz = 0;

    for (const item of this.testItems) {
      item.x = item.homeX;
      item.z = item.homeZ;
      item.vx = 0;
      item.vz = 0;
      item.attachedPole = null;
      item.group.position.set(item.homeX, 0.032, item.homeZ);
      item.group.rotation.y = 0;
      (item.statusRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    this.magnetState.lastTestedItem = null;
    this.magnetState.attachedIds = [];
    this.syncMagnetTransforms();
  }

  // --- Topic B Controls ---

  public setCircuitType(type: CircuitType): void {
    if (this.circuitState.circuitType === type) return;
    this.circuitState.circuitType = type;

    // Swap silkscreen texture on top face of board
    const mats = this.circuitBoard.boardTopMesh.material as THREE.MeshStandardMaterial[];
    mats[2].map =
      type === 'series'
        ? this.textures.boardSilkscreenSeries
        : this.textures.boardSilkscreenParallel;
    mats[2].needsUpdate = true;

    labAudio.playComponentPop(true);
    this.recomputeCircuitLogic(true);
  }

  public toggleSwitch(): void {
    if (!this.circuitState.switchInstalled) {
      this.circuitState.switchInstalled = true;
      labAudio.playComponentPop(true);
    } else {
      this.circuitState.switchClosed = !this.circuitState.switchClosed;
      labAudio.playSwitchToggle(this.circuitState.switchClosed);
    }
    this.recomputeCircuitLogic(true);
  }

  public toggleCircuitComponent(id: CircuitComponentId): void {
    let installedNow = false;
    switch (id) {
      case 'battery':
        this.circuitState.batteryInstalled = !this.circuitState.batteryInstalled;
        installedNow = this.circuitState.batteryInstalled;
        break;
      case 'switch':
        this.circuitState.switchInstalled = !this.circuitState.switchInstalled;
        installedNow = this.circuitState.switchInstalled;
        break;
      case 'bulb1':
        this.circuitState.bulb1Installed = !this.circuitState.bulb1Installed;
        installedNow = this.circuitState.bulb1Installed;
        break;
      case 'bulb2':
        this.circuitState.bulb2Installed = !this.circuitState.bulb2Installed;
        installedNow = this.circuitState.bulb2Installed;
        break;
      case 'wires':
        this.circuitState.wiresInstalled = !this.circuitState.wiresInstalled;
        installedNow = this.circuitState.wiresInstalled;
        break;
    }
    labAudio.playComponentPop(installedNow);

    // Automatically exit assembly mode once all components are installed
    if (
      this.circuitState.assemblyMode &&
      this.circuitState.batteryInstalled &&
      this.circuitState.switchInstalled &&
      this.circuitState.bulb1Installed &&
      this.circuitState.bulb2Installed &&
      this.circuitState.wiresInstalled
    ) {
      this.circuitState.assemblyMode = false;
    }

    this.recomputeCircuitLogic(true);
  }

  public startGuidedAssembly(): void {
    this.circuitState.assemblyMode = true;
    this.circuitState.batteryInstalled = false;
    this.circuitState.switchInstalled = false;
    this.circuitState.bulb1Installed = false;
    this.circuitState.bulb2Installed = false;
    this.circuitState.wiresInstalled = false;
    this.circuitState.switchClosed = false;
    labAudio.playComponentPop(false);
    this.recomputeCircuitLogic(true);
  }

  public assembleAllComponents(): void {
    this.circuitState.assemblyMode = false;
    this.circuitState.batteryInstalled = true;
    this.circuitState.switchInstalled = true;
    this.circuitState.bulb1Installed = true;
    this.circuitState.bulb2Installed = true;
    this.circuitState.wiresInstalled = true;
    this.circuitState.switchClosed = true;
    labAudio.playCircuitEnergized();
    this.recomputeCircuitLogic(true);
  }

  public setShowElectrons(show: boolean): void {
    this.wakeRender(1.2);
    this.circuitState.showElectrons = show;
    this.callbacks.onCircuitStateChange({ ...this.circuitState });
  }

  /**
   * Executes the opening state of a choreographed 3D demonstration step synced to the voice-over WAV clip.
   */
  public applyNarrationStep(topic: LabTopic, stepIndex: number): void {
    this.wakeRender(2.5);
    this.setTopic(topic);
    this.demoSlideTargetA = null;
    this.demoSlideTargetAZ = null;

    if (topic === 'magnet') {
      if (this.magnetState.subMode !== 'poles') {
        this.setMagnetSubMode('poles');
      }
      this.setMagnetVisualOptions({ showFilings: true, showFieldLines: true, showCompass: true });
      if (stepIndex === 0) {
        // Babak 1: Wide establishing angle showing both bar magnets clearly on the lab table
        this.resetMagnets();
        this.magA.x = -2.65;
        this.magB.x = 2.65;
        this.setCameraGoal(0, 8.4, 10.2, 0, 0.2, 0.2);
      } else if (stepIndex === 1) {
        // Babak 2: Comfortable medium-wide angle for U <-> S attraction snap (never too zoomed in)
        this.magnetState.magnetAFlipped = false;
        this.magnetState.magnetBFlipped = false;
        this.magA.targetRotY = 0;
        this.magB.targetRotY = 0;
        this.magA.x = -2.6;
        this.magA.z = 0;
        this.magB.x = 2.0;
        this.magB.z = 0;
        this.magA.vx = 0;
        this.magB.vx = 0;
        this.setCameraGoal(-1.6, 7.4, 9.4, 0, 0.25, 0.1);
      } else if (stepIndex === 2) {
        // Babak 3: Wide right-angled framing so repulsion bounce stays fully in view
        this.magnetState.magnetAFlipped = false;
        this.magnetState.magnetBFlipped = true;
        this.magA.targetRotY = 0;
        this.magB.targetRotY = Math.PI;
        this.magA.x = -3.0;
        this.magA.z = 0;
        this.magB.x = 1.65;
        this.magB.z = 0;
        this.magA.vx = 0;
        this.magB.vx = 0;
        this.setCameraGoal(1.8, 8.0, 10.0, 0, 0.25, 0.1);
      } else {
        // Babak 4: Spacious top-down overview showing entire iron filings pattern & compass
        this.magnetState.magnetAFlipped = false;
        this.magnetState.magnetBFlipped = false;
        this.magA.targetRotY = 0;
        this.magB.targetRotY = 0;
        this.magA.x = -2.25;
        this.magA.z = 0;
        this.magB.x = 2.25;
        this.magB.z = 0;
        this.magA.vx = 0;
        this.magB.vx = 0;
        this.setCameraGoal(0, 12.8, 2.2, 0, 0.1, 0);
      }
      this.lastMagSignature = '';
      this.filingsSettleTimer = 0.8;
      this.updateFacingPolesMetadata();
      this.callbacks.onMagnetStateChange({ ...this.magnetState });
    } else {
      // Topic B: Circuit demonstration with wide framing so battery, switch, wires & both bulbs stay clearly visible
      this.circuitState.assemblyMode = false;
      this.circuitState.batteryInstalled = true;
      this.circuitState.switchInstalled = true;
      this.circuitState.wiresInstalled = true;
      this.circuitState.showElectrons = true;

      if (stepIndex === 0) {
        // Babak 1: Series circuit, switch starts OPEN; sub-action closes switch when narrator says "Saat sakelar ditutup"
        this.setCircuitType('series');
        this.circuitState.bulb1Installed = true;
        this.circuitState.bulb2Installed = true;
        this.circuitState.switchClosed = false;
        this.setCameraGoal(0, 8.6, 10.0, 0, 0.35, 0.15);
        this.recomputeCircuitLogic(true);
      } else if (stepIndex === 1) {
        // Babak 2: Series ON first; spacious angle showing both Bulb 1 removal and Bulb 2 going dark
        this.setCircuitType('series');
        this.circuitState.bulb1Installed = true;
        this.circuitState.bulb2Installed = true;
        this.circuitState.switchClosed = true;
        this.setCameraGoal(1.4, 7.8, 9.4, 0, 0.4, 0);
        this.recomputeCircuitLogic(true);
      } else if (stepIndex === 2) {
        // Babak 3: Switch to Parallel — wide view of both bright branches
        this.setCircuitType('parallel');
        this.circuitState.bulb1Installed = true;
        this.circuitState.bulb2Installed = true;
        this.circuitState.switchClosed = true;
        this.setCameraGoal(-1.4, 8.4, 9.8, 0, 0.35, 0.1);
        this.recomputeCircuitLogic(true);
      } else {
        // Babak 4: Parallel ON first; spacious angle comparing detached Bulb 1 vs brightly lit Bulb 2
        this.setCircuitType('parallel');
        this.circuitState.bulb1Installed = true;
        this.circuitState.bulb2Installed = true;
        this.circuitState.switchClosed = true;
        this.setCameraGoal(1.4, 7.8, 9.4, 0, 0.4, 0);
        this.recomputeCircuitLogic(true);
      }
    }
  }

  /**
   * Triggers mid-clip dramatic 3D action synchronized to the exact second in the voice-over WAV.
   */
  public triggerNarrationSubAction(topic: LabTopic, stepIndex: number): void {
    this.wakeRender(3.0);
    if (topic === 'magnet') {
      if (stepIndex === 1) {
        // Glide Magnet A close to Magnet B so U <-> S snaps together!
        this.demoSlideTargetA = -0.85;
      } else if (stepIndex === 2) {
        // Glide Magnet A rapidly toward Magnet B (U <-> U) so Magnet B bounces away dramatically!
        this.demoSlideTargetA = -1.3;
      }
    } else {
      if (stepIndex === 0) {
        // Close knife switch ON right when narrator says "Saat sakelar ditutup..."
        this.circuitState.switchClosed = true;
        labAudio.playSwitchToggle(true);
        this.recomputeCircuitLogic(true);
      } else if (stepIndex === 1) {
        // Remove Bulb 1 in Series -> both bulbs go dark & electrons stop!
        this.circuitState.bulb1Installed = false;
        labAudio.playComponentPop(false);
        this.recomputeCircuitLogic(true);
      } else if (stepIndex === 3) {
        // Remove Bulb 1 in Parallel -> Bulb 2 stays brightly lit!
        this.circuitState.bulb1Installed = false;
        labAudio.playComponentPop(false);
        this.recomputeCircuitLogic(true);
      }
    }
  }

  public stopDemoMotion(): void {
    this.demoSlideTargetA = null;
    this.demoSlideTargetAZ = null;
  }

  // ==================== INTERNAL CIRCUIT LOGIC ====================

  private recomputeCircuitLogic(emit: boolean): void {
    this.wakeRender(1.5);
    const s = this.circuitState;
    const prevFlow = s.currentFlowing;
    const hasPower = s.batteryInstalled && s.switchInstalled && s.switchClosed && s.wiresInstalled;

    if (s.circuitType === 'series') {
      const complete = hasPower && s.bulb1Installed && s.bulb2Installed;
      s.bulb1Lit = complete;
      s.bulb2Lit = complete;
      s.currentFlowing = complete;
      s.bulbBrightness = complete ? 'dim' : 'off';
    } else {
      s.bulb1Lit = hasPower && s.bulb1Installed;
      s.bulb2Lit = hasPower && s.bulb2Installed;
      s.currentFlowing = s.bulb1Lit || s.bulb2Lit;
      s.bulbBrightness = s.currentFlowing ? 'bright' : 'off';
    }

    if (!prevFlow && s.currentFlowing && emit) {
      labAudio.playCircuitEnergized();
    }

    // Update visibility of wires and assembly slot guides
    this.circuitBoard.seriesWiresGroup.visible = s.wiresInstalled && s.circuitType === 'series';
    this.circuitBoard.parallelWiresGroup.visible = s.wiresInstalled && s.circuitType === 'parallel';

    this.circuitBoard.battery.packGroup.visible = s.batteryInstalled;
    this.circuitBoard.battery.socketGuide.visible = !s.batteryInstalled;

    this.circuitBoard.knifeSwitch.root.children.forEach((child) => {
      if (child !== this.circuitBoard.knifeSwitch.socketGuide && child !== this.circuitBoard.knifeSwitch.hitProxy) {
        child.visible = s.switchInstalled;
      }
    });
    this.circuitBoard.knifeSwitch.socketGuide.visible = !s.switchInstalled;

    this.circuitBoard.bulb1.socketGuide.visible = !s.bulb1Installed && s.assemblyMode;
    this.circuitBoard.bulb2.socketGuide.visible = !s.bulb2Installed && s.assemblyMode;

    // Show wire guide when components are placed but wires aren't connected yet
    const readyForWires =
      !s.wiresInstalled && s.batteryInstalled && s.switchInstalled && (s.bulb1Installed || s.bulb2Installed);
    this.circuitBoard.wiresGuideMesh.visible = readyForWires;

    if (emit) {
      this.callbacks.onCircuitStateChange({ ...this.circuitState });
    }
  }

  // ==================== MAGNETIC PHYSICS & FIELD MATH ====================

  private updatePolePositions(): void {
    const d = this.magA.rig.halfLength * 0.86;
    const cosA = Math.cos(this.magA.rotY);
    const sinA = Math.sin(this.magA.rotY);
    // Local +X is North (U), local -X is South (S). Rotation by rotY maps (d,0) -> (d*cos, -d*sin)
    this.poles[0].x = this.magA.x + d * cosA;
    this.poles[0].z = this.magA.z - d * sinA;
    this.poles[1].x = this.magA.x - d * cosA;
    this.poles[1].z = this.magA.z + d * sinA;

    const cosB = Math.cos(this.magB.rotY);
    const sinB = Math.sin(this.magB.rotY);
    this.poles[2].x = this.magB.x + d * cosB;
    this.poles[2].z = this.magB.z - d * sinB;
    this.poles[3].x = this.magB.x - d * cosB;
    this.poles[3].z = this.magB.z + d * sinB;
  }

  private sampleMagneticField(x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 {
    let bx = 0;
    let by = 0;
    let bz = 0;
    const softSq = 0.24;
    for (let i = 0; i < 4; i++) {
      const p = this.poles[i];
      const dx = x - p.x;
      const dy = y - p.y;
      const dz = z - p.z;
      const r2 = dx * dx + dy * dy + dz * dz + softSq;
      const invR3 = p.charge / (r2 * Math.sqrt(r2));
      bx += dx * invR3;
      by += dy * invR3;
      bz += dz * invR3;
    }
    return out.set(bx, by, bz);
  }

  private updateFacingPolesMetadata(): void {
    // Determine which magnet is on the left vs right
    const left = this.magA.x <= this.magB.x ? this.magA : this.magB;
    const right = this.magA.x <= this.magB.x ? this.magB : this.magA;
    const leftFlipped = left === this.magA ? this.magnetState.magnetAFlipped : this.magnetState.magnetBFlipped;
    const rightFlipped = right === this.magA ? this.magnetState.magnetAFlipped : this.magnetState.magnetBFlipped;

    // When not flipped: S is on -X, U is on +X. So left magnet's right face is U (!flipped) or S (flipped)
    const leftFacing = leftFlipped ? 'S' : 'U';
    // Right magnet's left face is S (!flipped) or U (flipped)
    const rightFacing = rightFlipped ? 'U' : 'S';
    this.magnetState.facingPoles = `${leftFacing} ↔ ${rightFacing}`;
  }

  private stepMagnetPhysics(dt: number): void {
    // Smoothly rotate magnets toward their target yaw (0 or PI)
    const rotAlpha = 1 - Math.exp(-11 * dt);
    this.magA.rotY += (this.magA.targetRotY - this.magA.rotY) * rotAlpha;
    this.magB.rotY += (this.magB.targetRotY - this.magB.rotY) * rotAlpha;

    // Choreographed gentle slide of Magnet A during explanation animation
    if (this.demoSlideTargetA !== null && !this.draggingMagnet) {
      const diffX = this.demoSlideTargetA - this.magA.x;
      if (Math.abs(diffX) < 0.04) {
        this.demoSlideTargetA = null;
      } else {
        const step = Math.sign(diffX) * Math.min(Math.abs(diffX), 1.35 * dt);
        this.magA.x += step;
        this.magA.vx = 0;
      }
    }

    this.updatePolePositions();

    // Compute 4-pole forces on Magnet B from Magnet A (and equal/opposite on A)
    let fxB = 0;
    let fzB = 0;
    const poleConstant = 14.5;

    for (let ia = 0; ia < 2; ia++) {
      const pA = this.poles[ia];
      for (let ib = 2; ib < 4; ib++) {
        const pB = this.poles[ib];
        const dx = pB.x - pA.x;
        const dz = pB.z - pA.z;
        const distSq = dx * dx + dz * dz + 0.36;
        const dist = Math.sqrt(distSq);
        // Same charge => positive (repel away from A); Opposite charge => negative (attract toward A)
        const forceMag = (poleConstant * pA.charge * pB.charge) / (distSq * dist);
        fxB += dx * forceMag;
        fzB += dz * forceMag;
      }
    }

    // Center-to-center distance & clear gap
    const dxCenter = this.magB.x - this.magA.x;
    const dzCenter = this.magB.z - this.magA.z;
    const distCenter = Math.hypot(dxCenter, dzCenter);
    const minContactX = this.magA.rig.halfLength * 2 + 0.08; // ~2.92 units
    const minContactZ = 0.86;
    const gap = Math.max(0, distCenter - minContactX);

    // Determine facing pole polarity
    const left = this.magA.x <= this.magB.x ? this.magA : this.magB;
    const right = this.magA.x <= this.magB.x ? this.magB : this.magA;
    const leftFlipped = left === this.magA ? this.magnetState.magnetAFlipped : this.magnetState.magnetBFlipped;
    const rightFlipped = right === this.magA ? this.magnetState.magnetAFlipped : this.magnetState.magnetBFlipped;
    const leftFacing = leftFlipped ? 'S' : 'U';
    const rightFacing = rightFlipped ? 'U' : 'S';
    const isSamePolesFacing = leftFacing === rightFacing;

    // Dramatic Grade 5 automatic repulsion bounce when like poles get close!
    let status: MagnetInteractionStatus = 'neutral';
    const isClose = Math.abs(dxCenter) < minContactX + 1.55 && Math.abs(dzCenter) < 1.35;

    if (isClose && isSamePolesFacing) {
      status = 'repel';
      // Strong repulsion impulse when brought very close
      const repelDirX = dxCenter >= 0 ? 1 : -1;
      const proximity = Math.max(0, 1 - gap / 1.55);
      const kick = 26 * proximity * proximity;

      if (this.draggingMagnet === this.magA) {
        this.magB.vx += repelDirX * kick * dt * 12;
        this.magB.vz += (dzCenter * 2.5) * dt;
      } else if (this.draggingMagnet === this.magB) {
        this.magA.vx -= repelDirX * kick * dt * 12;
        this.magA.vz -= (dzCenter * 2.5) * dt;
      } else {
        this.magA.vx -= repelDirX * kick * dt * 7;
        this.magB.vx += repelDirX * kick * dt * 7;
      }

      if (proximity > 0.35 && this.elapsed - this.lastRepelSoundTime > 0.55) {
        this.lastRepelSoundTime = this.elapsed;
        labAudio.playMagnetRepel();
        this.magA.repelFlash = 1;
        this.magB.repelFlash = 1;
        // Immediate crisp launch velocity so student clearly sees magnet "terpental"!
        if (this.draggingMagnet === this.magA) {
          this.magB.vx = repelDirX * Math.max(Math.abs(this.magB.vx), 7.8);
        } else if (this.draggingMagnet === this.magB) {
          this.magA.vx = -repelDirX * Math.max(Math.abs(this.magA.vx), 7.8);
        } else {
          this.magA.vx = -repelDirX * 5.6;
          this.magB.vx = repelDirX * 5.6;
        }
      }
      this.wasSnapped = false;
    } else if (isClose && !isSamePolesFacing) {
      status = gap < 0.16 ? 'snapped' : 'attract';
      if (gap < 0.16 && !this.wasSnapped && this.elapsed - this.lastSnapSoundTime > 0.45) {
        this.wasSnapped = true;
        this.lastSnapSoundTime = this.elapsed;
        labAudio.playMagnetSnap();
      } else if (gap > 0.35) {
        this.wasSnapped = false;
      }
    } else {
      this.wasSnapped = false;
    }

    // Apply continuous magnetic forces to non-dragged magnets
    const damping = Math.exp(-5.4 * dt);
    if (this.draggingMagnet !== this.magA) {
      this.magA.vx = (this.magA.vx - fxB * dt) * damping;
      this.magA.vz = (this.magA.vz - fzB * dt) * damping;
      this.magA.x += this.magA.vx * dt;
      this.magA.z += this.magA.vz * dt;
    } else {
      this.magA.vx = 0;
      this.magA.vz = 0;
    }

    if (this.draggingMagnet !== this.magB) {
      this.magB.vx = (this.magB.vx + fxB * dt) * damping;
      this.magB.vz = (this.magB.vz + fzB * dt) * damping;
      this.magB.x += this.magB.vx * dt;
      this.magB.z += this.magB.vz * dt;
    } else {
      this.magB.vx = 0;
      this.magB.vz = 0;
    }

    // Solid rigid-body non-overlap constraint between the two bar magnets
    const sepX = this.magB.x - this.magA.x;
    const sepZ = this.magB.z - this.magA.z;
    const overlapX = minContactX - Math.abs(sepX);
    const overlapZ = minContactZ - Math.abs(sepZ);

    if (overlapX > 0 && overlapZ > 0) {
      if (overlapX < overlapZ) {
        const push = (sepX >= 0 ? 1 : -1) * overlapX;
        if (this.draggingMagnet === this.magA) {
          this.magB.x += push;
        } else if (this.draggingMagnet === this.magB) {
          this.magA.x -= push;
        } else {
          this.magA.x -= push * 0.5;
          this.magB.x += push * 0.5;
        }
        // Zero out colliding velocity on attraction snap
        if (!isSamePolesFacing) {
          this.magA.vx *= 0.1;
          this.magB.vx *= 0.1;
        }
      } else {
        const push = (sepZ >= 0 ? 1 : -1) * overlapZ;
        if (this.draggingMagnet === this.magA) {
          this.magB.z += push;
        } else if (this.draggingMagnet === this.magB) {
          this.magA.z -= push;
        } else {
          this.magA.z -= push * 0.5;
          this.magB.z += push * 0.5;
        }
      }
    }

    // Clamp both magnets cleanly onto the lab mat
    const clampMagnet = (m: MagnetPhysicsBody) => {
      if (m.x < -4.2) {
        m.x = -4.2;
        m.vx = Math.abs(m.vx) * 0.25;
      } else if (m.x > 4.2) {
        m.x = 4.2;
        m.vx = -Math.abs(m.vx) * 0.25;
      }
      if (m.z < -2.65) {
        m.z = -2.65;
        m.vz = Math.abs(m.vz) * 0.25;
      } else if (m.z > 2.65) {
        m.z = 2.65;
        m.vz = -Math.abs(m.vz) * 0.25;
      }
    };
    clampMagnet(this.magA);
    clampMagnet(this.magB);

    this.syncMagnetTransforms();
    this.updatePolePositions();

    // Update hover & repulsion shockwave ring animations
    for (const m of [this.magA, this.magB]) {
      const hoverMat = m.rig.hoverRing.material as THREE.MeshBasicMaterial;
      const targetOpacity = this.draggingMagnet === m ? 0.65 : m.hovered ? 0.35 : 0;
      hoverMat.opacity += (targetOpacity - hoverMat.opacity) * (1 - Math.exp(-14 * dt));

      if (m.repelFlash > 0.005) {
        m.repelFlash = Math.max(0, m.repelFlash - dt * 2.4);
        const s = 1 + (1 - m.repelFlash) * 2.4;
        m.rig.repelFlashRing.scale.set(s, s, 1);
        (m.rig.repelFlashRing.material as THREE.MeshBasicMaterial).opacity = m.repelFlash * 0.85;
      } else {
        (m.rig.repelFlashRing.material as THREE.MeshBasicMaterial).opacity = 0;
      }
    }

    // Update mini compass needle smoothly toward local B-field
    if (this.magnetState.showCompass) {
      const cp = this.compass.group.position;
      this.sampleMagneticField(cp.x, 0.24, cp.z, _vecA);
      const targetAngle = Math.atan2(-_vecA.z, _vecA.x);
      // Shortest-angle angular damping
      let diff = targetAngle - this.compass.needleGroup.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.compass.needleGroup.rotation.y += diff * (1 - Math.exp(-9 * dt));
    }

    // Update live state callbacks (throttled to ~12 Hz unless status changed)
    const cm = Math.round(gap * 2.2 * 10) / 10;
    const statusChanged = status !== this.magnetState.interactionStatus;
    const distChanged = Math.abs(cm - this.magnetState.distanceCm) >= 0.2;
    this.magnetState.interactionStatus = status;
    this.magnetState.distanceCm = cm;
    this.magnetState.facingPoles = `${leftFacing} ↔ ${rightFacing}`;

    if (statusChanged || (distChanged && this.elapsed - this.lastMagnetEmitTime > 0.09)) {
      this.lastMagnetEmitTime = this.elapsed;
      this.callbacks.onMagnetStateChange({ ...this.magnetState });
    }
  }

  private syncMagnetTransforms(): void {
    const surfaceY = 0.032;
    this.magA.rig.group.position.set(this.magA.x, surfaceY, this.magA.z);
    this.magA.rig.bodyGroup.rotation.y = this.magA.rotY;
    this.magB.rig.group.position.set(this.magB.x, surfaceY, this.magB.z);
    this.magB.rig.bodyGroup.rotation.y = this.magB.rotY;
  }

  private updateIronFilings(dt: number): void {
    if (!this.magnetState.showFilings) return;

    const { mesh, count, basePositions, currentAnglesY, currentTilts } = this.filings;
    const lerpAlpha = dt >= 1 ? 1 : 1 - Math.exp(-14 * dt);

    for (let i = 0; i < count; i++) {
      let x = basePositions[i * 2];
      let z = basePositions[i * 2 + 1];

      // Push iron filings gently out from directly underneath either bar magnet body
      let hidden = false;
      for (const m of [this.magA, this.magB]) {
        const dx = x - m.x;
        const dz = z - m.z;
        if (Math.abs(dx) < 1.52 && Math.abs(dz) < 0.48) {
          if (Math.abs(dx) < 1.32 && Math.abs(dz) < 0.34) {
            hidden = true;
          } else {
            // Gently bunch around magnet perimeter
            const signZ = dz >= 0 ? 1 : -1;
            z = m.z + signZ * 0.5;
          }
        }
      }

      if (hidden) {
        _scale.set(0.0001, 0.0001, 0.0001);
        _vecA.set(x, -1, z);
        _quat.identity();
        _mat4.compose(_vecA, _quat, _scale);
        mesh.setMatrixAt(i, _mat4);
        continue;
      }

      this.sampleMagneticField(x, 0.1, z, _vecB);
      const bMag = _vecB.length();
      const targetAngleY = Math.atan2(-_vecB.z, _vecB.x);
      const horiz = Math.hypot(_vecB.x, _vecB.z) + 0.0001;
      // Realistic 3D upward curve near magnet poles!
      const targetTilt = THREE.MathUtils.clamp(Math.atan2(_vecB.y, horiz), -0.68, 0.68);

      // Shortest angle mod PI because iron slivers are symmetric head-to-tail!
      let diff = targetAngleY - currentAnglesY[i];
      while (diff > Math.PI / 2) diff -= Math.PI;
      while (diff < -Math.PI / 2) diff += Math.PI;
      currentAnglesY[i] += diff * lerpAlpha;
      currentTilts[i] += (targetTilt - currentTilts[i]) * lerpAlpha;

      // Subtle clustering lift & scale response proportional to local field strength
      const strength = Math.min(1, bMag * 0.65);
      const liftY = strength * 0.09;
      _vecA.set(x, liftY, z);
      _euler.set(0, currentAnglesY[i], currentTilts[i], 'YXZ');
      _quat.setFromEuler(_euler);
      const s = 0.85 + strength * 0.45;
      _scale.set(s, s, s);
      _mat4.compose(_vecA, _quat, _scale);
      mesh.setMatrixAt(i, _mat4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  private updateFieldLines(): void {
    if (!this.magnetState.showFieldLines) return;

    const { lines, pointsPerLine } = this.fieldLines;
    const linesPerNorth = Math.floor(lines.length / 2);
    const northPoles = [this.poles[0], this.poles[2]];
    const stepSize = 0.2;

    let lineIdx = 0;
    for (let n = 0; n < 2; n++) {
      const np = northPoles[n];
      for (let k = 0; k < linesPerNorth; k++) {
        const line = lines[lineIdx++];
        const posAttr = line.geometry.attributes.position as THREE.BufferAttribute;

        // Fan seed rays around the North pole in 3D hemisphere
        const angleAz = (k / linesPerNorth) * Math.PI * 2;
        const elev = k % 2 === 0 ? 0.22 : 0.56;
        let px = np.x + Math.cos(angleAz) * 0.28;
        let py = 0.34 + Math.sin(elev) * 0.22;
        let pz = np.z + Math.sin(angleAz) * 0.28;

        for (let step = 0; step < pointsPerLine; step++) {
          posAttr.setXYZ(step, px, py, pz);

          // RK2 midpoint integration along normalized B-field
          this.sampleMagneticField(px, py, pz, _vecA);
          if (_vecA.lengthSq() < 1e-6) continue;
          _vecA.normalize();

          const mx = px + _vecA.x * stepSize * 0.5;
          const my = Math.max(0.08, py + _vecA.y * stepSize * 0.5);
          const mz = pz + _vecA.z * stepSize * 0.5;

          this.sampleMagneticField(mx, my, mz, _vecB);
          if (_vecB.lengthSq() < 1e-6) continue;
          _vecB.normalize();

          px += _vecB.x * stepSize;
          py = Math.max(0.08, py + _vecB.y * stepSize);
          pz += _vecB.z * stepSize;

          // Stop early if line enters a South pole
          const s1Dist = Math.hypot(px - this.poles[1].x, pz - this.poles[1].z);
          const s2Dist = Math.hypot(px - this.poles[3].x, pz - this.poles[3].z);
          if (s1Dist < 0.24 || s2Dist < 0.24) {
            for (let rem = step + 1; rem < pointsPerLine; rem++) {
              posAttr.setXYZ(rem, px, py, pz);
            }
            break;
          }
        }
        posAttr.needsUpdate = true;
      }
    }
  }

  // ==================== TOPIC B ANIMATION (SWITCH, BULBS, ELECTRONS) ====================

  private stepCircuitAnimations(dt: number): void {
    const s = this.circuitState;
    const damp = 1 - Math.exp(-10 * dt);

    // 1. Smoothly slide bulbs to their Series or Parallel positions on the board
    const [b1x, b1z] = getBulbSlotPosition(s.circuitType, 'bulb1');
    const [b2x, b2z] = getBulbSlotPosition(s.circuitType, 'bulb2');
    this.circuitBoard.bulb1.root.position.x += (b1x - this.circuitBoard.bulb1.root.position.x) * damp;
    this.circuitBoard.bulb1.root.position.z += (b1z - this.circuitBoard.bulb1.root.position.z) * damp;
    this.circuitBoard.bulb2.root.position.x += (b2x - this.circuitBoard.bulb2.root.position.x) * damp;
    this.circuitBoard.bulb2.root.position.z += (b2z - this.circuitBoard.bulb2.root.position.z) * damp;

    // 2. Knife switch blade angle (0 rad = closed ON, 0.85 rad = open OFF)
    const targetBlade = s.switchClosed ? 0 : 0.85;
    this.switchBladeAngle += (targetBlade - this.switchBladeAngle) * damp;
    this.circuitBoard.knifeSwitch.bladePivot.rotation.z = this.switchBladeAngle;

    // 3. Removable bulb unscrew/park animation + glowing filament & PointLight
    const animateBulb = (
      unit: CircuitBoardRig['bulb1'],
      installed: boolean,
      lit: boolean,
      currentGlow: number,
    ): number => {
      const targetGlow = lit ? (s.bulbBrightness === 'bright' ? 1.0 : 0.48) : 0;
      const nextGlow = currentGlow + (targetGlow - currentGlow) * (1 - Math.exp(-8 * dt));

      // When uninstalled in normal mode, lift & tilt bulb beside socket so student clearly sees it's removed!
      // In assembly mode, hide until installed.
      unit.bulbAssembly.visible = installed || !s.assemblyMode;
      const targetPosX = installed ? 0 : 0.92;
      const targetPosY = installed ? 0.2 : 0.56;
      const targetRotZ = installed ? 0 : -0.45;

      unit.bulbAssembly.position.x += (targetPosX - unit.bulbAssembly.position.x) * damp;
      unit.bulbAssembly.position.y += (targetPosY - unit.bulbAssembly.position.y) * damp;
      unit.bulbAssembly.rotation.z += (targetRotZ - unit.bulbAssembly.rotation.z) * damp;

      // Emissive tungsten filament + glass illumination + warm pointLight
      unit.filamentMat.emissiveIntensity = nextGlow * 4.5;
      unit.glassMat.emissiveIntensity = nextGlow * 0.75;
      unit.pointLight.intensity = nextGlow * 6.5;

      const glowMat = unit.glowMesh.material as THREE.MeshBasicMaterial;
      glowMat.opacity = nextGlow * 0.82;
      const haloScale = 0.8 + nextGlow * 0.65;
      unit.glowMesh.scale.set(haloScale, haloScale, 1);
      unit.glowMesh.quaternion.copy(this.camera.quaternion);

      return nextGlow;
    };

    this.bulb1Glow = animateBulb(this.circuitBoard.bulb1, s.bulb1Installed, s.bulb1Lit, this.bulb1Glow);
    this.bulb2Glow = animateBulb(this.circuitBoard.bulb2, s.bulb2Installed, s.bulb2Lit, this.bulb2Glow);

    // 4. Glowing Electron Particle Flow along active 3D wire splines
    const branches: WireBranch[] =
      s.circuitType === 'series'
        ? this.circuitBoard.seriesBranches
        : this.circuitBoard.parallelBranches;

    const activeBranches = branches.filter((b) => {
      if (!s.currentFlowing || !s.showElectrons || !s.wiresInstalled) return false;
      if (s.circuitType === 'series') return true;
      if (b.branchId === 'main') return s.bulb1Lit || s.bulb2Lit;
      if (b.branchId === 'bulb1') return s.bulb1Lit;
      if (b.branchId === 'bulb2') return s.bulb2Lit;
      return false;
    });

    const electronSpeed = s.bulbBrightness === 'bright' ? 0.62 : 0.36;
    if (activeBranches.length > 0) {
      this.electronPhase = (this.electronPhase + dt * electronSpeed) % 1;
    }

    const { electronsMesh, electronCount, electronSeeds } = this.circuitBoard;
    electronsMesh.visible = activeBranches.length > 0;

    if (activeBranches.length > 0) {
      const perBranch = Math.floor(electronCount / activeBranches.length);
      for (let i = 0; i < electronCount; i++) {
        const bIdx = Math.min(activeBranches.length - 1, Math.floor(i / Math.max(1, perBranch)));
        const localIdx = i - bIdx * perBranch;
        const localFrac = perBranch > 0 ? localIdx / perBranch : electronSeeds[i];
        const t = (localFrac + this.electronPhase) % 1;

        activeBranches[bIdx].curve.getPointAt(t, _vecA);
        const pulse = 0.88 + Math.sin(this.elapsed * 8 + i) * 0.16;
        _scale.set(pulse, pulse, pulse);
        _quat.identity();
        _mat4.compose(_vecA, _quat, _scale);
        electronsMesh.setMatrixAt(i, _mat4);
      }
      electronsMesh.instanceMatrix.needsUpdate = true;
    }
  }

  // ==================== POINTER & RAYCAST INTERACTION ====================

  private updatePointerNDC(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private stepMaterialTestPhysics(dt: number): void {
    const rotAlpha = 1 - Math.exp(-11 * dt);
    this.magA.rotY += (this.magA.targetRotY - this.magA.rotY) * rotAlpha;

    // Smooth auto-glide when student clicks a test object or button
    if ((this.demoSlideTargetA !== null || this.demoSlideTargetAZ !== null) && !this.draggingMagnet) {
      const tx = this.demoSlideTargetA ?? this.magA.x;
      const tz = this.demoSlideTargetAZ ?? this.magA.z;
      const dx = tx - this.magA.x;
      const dz = tz - this.magA.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.05) {
        this.magA.x = tx;
        this.magA.z = tz;
        this.demoSlideTargetA = null;
        this.demoSlideTargetAZ = null;
      } else {
        const move = Math.min(dist, 4.2 * dt);
        this.magA.x += (dx / dist) * move;
        this.magA.z += (dz / dist) * move;
      }
    }

    this.magA.x = THREE.MathUtils.clamp(this.magA.x, -4.2, 4.2);
    this.magA.z = THREE.MathUtils.clamp(this.magA.z, -2.65, 2.65);
    this.syncMagnetTransforms();
    this.updatePolePositions();

    // Update hover ring on Magnet A
    const hoverMat = this.magA.rig.hoverRing.material as THREE.MeshBasicMaterial;
    const targetOp = this.draggingMagnet === this.magA ? 0.65 : this.magA.hovered ? 0.35 : 0;
    hoverMat.opacity += (targetOp - hoverMat.opacity) * (1 - Math.exp(-14 * dt));

    const poleN = this.poles[0];
    const poleS = this.poles[1];
    const attachSlots = [
      { ox: 0.28, oz: 0.0 },
      { ox: 0.26, oz: -0.44 },
      { ox: 0.26, oz: 0.44 },
    ];
    let stateDirty = false;
    const damp = 1 - Math.exp(-14 * dt);

    for (let idx = 0; idx < this.testItems.length; idx++) {
      const item = this.testItems[idx];
      const ringMat = item.statusRing.material as THREE.MeshBasicMaterial;

      if (item.attachedPole !== null) {
        const pole = item.attachedPole === 'N' ? poleN : poleS;
        const dirSign = item.attachedPole === 'N' ? (Math.cos(this.magA.rotY) >= 0 ? 1 : -1) : (Math.cos(this.magA.rotY) >= 0 ? -1 : 1);
        const targetX = pole.x + dirSign * item.attachOffsetX;
        const targetZ = pole.z + item.attachOffsetZ;
        item.x += (targetX - item.x) * damp;
        item.z += (targetZ - item.z) * damp;
        item.group.position.set(item.x, 0.038, item.z);
        ringMat.opacity += (0.55 - ringMat.opacity) * damp;
        continue;
      }

      const dN = Math.hypot(item.x - poleN.x, item.z - poleN.z);
      const dS = Math.hypot(item.x - poleS.x, item.z - poleS.z);
      const nearestPole = dN <= dS ? poleN : poleS;
      const nearestKey: 'N' | 'S' = dN <= dS ? 'N' : 'S';
      const minDist = Math.min(dN, dS);

      if (item.info.isMagnetic) {
        if (minDist < 1.75) {
          // Strong magnetic pull toward nearest pole!
          const pull = 18 * (1 - minDist / 1.85) + 4;
          const dx = nearestPole.x - item.x;
          const dz = nearestPole.z - item.z;
          const len = Math.max(0.001, Math.hypot(dx, dz));
          item.vx = (item.vx + (dx / len) * pull * dt) * Math.exp(-4 * dt);
          item.vz = (item.vz + (dz / len) * pull * dt) * Math.exp(-4 * dt);
          item.x += item.vx * dt;
          item.z += item.vz * dt;
          item.group.position.set(item.x, 0.032, item.z);
          ringMat.opacity += (0.45 - ringMat.opacity) * damp;

          if (minDist < 0.68) {
            // Snap cleanly onto the magnet pole!
            const slotIdx = this.magnetState.attachedIds.length % attachSlots.length;
            item.attachedPole = nearestKey;
            item.attachOffsetX = attachSlots[slotIdx].ox;
            item.attachOffsetZ = attachSlots[slotIdx].oz;
            item.vx = 0;
            item.vz = 0;
            labAudio.playMagnetSnap();
            if (!this.magnetState.attachedIds.includes(item.info.id)) {
              this.magnetState.attachedIds = [...this.magnetState.attachedIds, item.info.id];
            }
            this.magnetState.lastTestedItem = item.info;
            stateDirty = true;
          }
        } else {
          ringMat.opacity += (0 - ringMat.opacity) * damp;
        }
      } else {
        // Non-magnetic object: NEVER pulled by the magnet!
        if (minDist < 1.35) {
          ringMat.opacity += (0.55 - ringMat.opacity) * damp;
          if (this.magnetState.lastTestedItem?.id !== item.info.id) {
            this.magnetState.lastTestedItem = item.info;
            labAudio.playComponentPop(false);
            stateDirty = true;
          }
        } else {
          ringMat.opacity += (0 - ringMat.opacity) * damp;
        }
      }
    }

    if (stateDirty) {
      this.callbacks.onMagnetStateChange({ ...this.magnetState });
    }
  }

  private getInteractables(): THREE.Object3D[] {
    if (this.activeTopic === 'magnet') {
      if (this.magnetState.subMode === 'materials') {
        return [this.magA.rig.hitProxy, ...this.testItems.map((it) => it.hitProxy)];
      }
      return [this.magA.rig.hitProxy, this.magB.rig.hitProxy];
    }
    return [
      this.circuitBoard.knifeSwitch.hitProxy,
      this.circuitBoard.bulb1.hitProxy,
      this.circuitBoard.bulb2.hitProxy,
      this.circuitBoard.battery.hitProxy,
      this.circuitBoard.wiresGuideMesh,
    ];
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0) return;
    this.wakeRender(1.5);
    this.pointerDownClient.x = e.clientX;
    this.pointerDownClient.y = e.clientY;
    this.updatePointerNDC(e);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    if (this.activeTopic === 'magnet') {
      const hits = this.raycaster.intersectObjects(this.getInteractables(), false);
      if (hits.length > 0 && hits[0].object.userData.interactableType === 'magnet') {
        const magnetId = hits[0].object.userData.magnetId as 'A' | 'B';
        const body = magnetId === 'A' ? this.magA : this.magB;
        if (this.raycaster.ray.intersectPlane(_dragPlane, _rayPoint)) {
          this.demoSlideTargetA = null;
          this.demoSlideTargetAZ = null;
          this.draggingMagnet = body;
          this.dragOffsetX = body.x - _rayPoint.x;
          this.dragOffsetZ = body.z - _rayPoint.z;
          this.controls.enabled = false;
          this.renderer.domElement.style.cursor = 'grabbing';
        }
      }
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.activeTopic === 'magnet' && this.draggingMagnet) {
      this.wakeRender(0.8);
      this.updatePointerNDC(e);
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      if (this.raycaster.ray.intersectPlane(_dragPlane, _rayPoint)) {
        this.draggingMagnet.x = THREE.MathUtils.clamp(_rayPoint.x + this.dragOffsetX, -4.2, 4.2);
        this.draggingMagnet.z = THREE.MathUtils.clamp(_rayPoint.z + this.dragOffsetZ, -2.65, 2.65);
      }
      return;
    }

    // Skip hover cursor raycasting entirely on mobile/touch devices
    if (this.isMobile) return;

    // Throttle hover raycasts (~20Hz) for zero frame drops on desktop
    const now = performance.now();
    if (now - this.lastHoverRaycast < 48) return;
    this.lastHoverRaycast = now;

    this.updatePointerNDC(e);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.getInteractables(), false);
    const prevHoverA = this.magA.hovered;
    const prevHoverB = this.magB.hovered;
    this.magA.hovered = false;
    this.magB.hovered = false;

    if (hits.length > 0) {
      const ud = hits[0].object.userData;
      if (ud.interactableType === 'magnet') {
        if (ud.magnetId === 'A') this.magA.hovered = true;
        if (ud.magnetId === 'B') this.magB.hovered = true;
        if (prevHoverA !== this.magA.hovered || prevHoverB !== this.magB.hovered) {
          this.wakeRender(0.5);
        }
        this.renderer.domElement.style.cursor = 'grab';
        return;
      }
      if (ud.interactableType === 'circuitSlot' && !hits[0].object.visible) {
        this.renderer.domElement.style.cursor = 'default';
        return;
      }
      this.renderer.domElement.style.cursor = 'pointer';
    } else {
      if (prevHoverA || prevHoverB) this.wakeRender(0.5);
      this.renderer.domElement.style.cursor = 'default';
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.wakeRender(1.2);
    if (this.draggingMagnet) {
      this.draggingMagnet = null;
      this.controls.enabled = true;
      this.renderer.domElement.style.cursor = 'default';
      return;
    }

    // Click detection for Topic B (only if pointer barely moved, not an orbit drag)
    const moveDist = Math.hypot(e.clientX - this.pointerDownClient.x, e.clientY - this.pointerDownClient.y);
    if (moveDist > 7) return;

    if (this.activeTopic === 'magnet' && this.magnetState.subMode === 'materials') {
      this.updatePointerNDC(e);
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const hits = this.raycaster.intersectObjects(this.getInteractables(), false);
      if (hits.length > 0 && hits[0].object.userData.interactableType === 'testMaterial') {
        const matId = hits[0].object.userData.materialId as TestMaterialId;
        this.testMaterialItem(matId);
      }
      return;
    }

    if (this.activeTopic === 'circuit') {
      this.updatePointerNDC(e);
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const hits = this.raycaster.intersectObjects(this.getInteractables(), false);
      if (hits.length === 0) return;

      const hit = hits[0].object;
      const { interactableType, componentId } = hit.userData as {
        interactableType: string;
        componentId: CircuitComponentId;
      };

      if (interactableType === 'circuitSlot' && !hit.visible) return;

      if (interactableType === 'switch') {
        this.toggleSwitch();
      } else if (interactableType === 'bulb') {
        this.toggleCircuitComponent(componentId);
      } else if (interactableType === 'circuitComponent' || interactableType === 'circuitSlot') {
        this.toggleCircuitComponent(componentId);
      }
    }
  };

  private onResize = (): void => {
    this.wakeRender(1.0);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onWebGLContextLost?.();
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('resize', this.onResize);
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  // ==================== RENDER LOOP (GPU rAF + Software-WebGL afterDraw) ====================

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
    this.lastTimestamp = now;

    // Check whether any continuous animation or user interaction is currently active
    const magnetBusy =
      this.activeTopic === 'magnet' &&
      (this.draggingMagnet !== null ||
        this.demoSlideTargetA !== null ||
        this.demoSlideTargetAZ !== null ||
        this.filingsSettleTimer > 0 ||
        Math.abs(this.magA.vx) > 0.004 ||
        Math.abs(this.magA.vz) > 0.004 ||
        Math.abs(this.magB.vx) > 0.004 ||
        Math.abs(this.magB.vz) > 0.004);

    const circuitBusy =
      this.activeTopic === 'circuit' &&
      this.circuitState.currentFlowing &&
      this.circuitState.showElectrons &&
      this.circuitState.wiresInstalled;

    if (this.camTransitionActive || magnetBusy || circuitBusy) {
      this.wakeRender(0.35);
    }

    // Smart Idle Sleep: when scene is stationary, skip GPU render & physics completely (0% mobile battery drain!)
    if (this.activeWakeTimer <= 0 && !document.hidden) {
      if (this.isSoftwareGl) {
        this.frameId = window.setTimeout(this.tick, 90);
      } else {
        this.frameId = requestAnimationFrame(this.tick);
      }
      return;
    }

    // On mobile phones, pace non-drag continuous background animations at ~36 FPS to keep phone cool & responsive
    if (
      this.isMobile &&
      !this.draggingMagnet &&
      !this.camTransitionActive &&
      now - this.lastRenderTime < 26
    ) {
      this.frameId = requestAnimationFrame(this.tick);
      return;
    }

    const renderDt = Math.min(0.06, Math.max(dt, (now - (this.lastRenderTime || now - 16)) / 1000));
    this.lastRenderTime = now;
    this.elapsed += renderDt;
    this.activeWakeTimer = Math.max(0, this.activeWakeTimer - renderDt);

    // Smooth damped camera preset transitions
    if (this.camTransitionActive) {
      const k = 1 - Math.exp(-6.5 * renderDt);
      this.camera.position.lerp(this.camTargetPos, k);
      this.controls.target.lerp(this.camTargetLook, k);
      if (
        this.camera.position.distanceTo(this.camTargetPos) < 0.03 &&
        this.controls.target.distanceTo(this.camTargetLook) < 0.03
      ) {
        this.camTransitionActive = false;
      }
    }
    this.controls.update();

    if (this.activeTopic === 'magnet') {
      if (this.magnetState.subMode === 'materials') {
        this.stepMaterialTestPhysics(renderDt);
      } else {
        this.stepMagnetPhysics(renderDt);
        const sig = `${this.magA.x.toFixed(3)},${this.magA.z.toFixed(3)},${this.magA.rotY.toFixed(3)},${this.magB.x.toFixed(3)},${this.magB.z.toFixed(3)},${this.magB.rotY.toFixed(3)}`;
        const moved = sig !== this.lastMagSignature;
        if (moved) {
          this.lastMagSignature = sig;
          this.filingsSettleTimer = 0.35;
          this.updateFieldLines();
        }
        if (this.filingsSettleTimer > 0) {
          this.filingsSettleTimer = Math.max(0, this.filingsSettleTimer - renderDt);
          this.updateIronFilings(renderDt);
        }
      }
    } else {
      this.stepCircuitAnimations(renderDt);
    }

    if (!document.hidden) {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('resize', this.onResize);
    dom.removeEventListener('webglcontextlost', this.onContextLost);

    this.controls.dispose();
    this.textures.dispose();
    this.labRoomDispose();
    this.envRT.dispose();

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
