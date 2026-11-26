import * as THREE from 'three';
import { ProceduralTexturePack } from '../textures';
import { CircuitComponentId, CircuitType } from '../../types/lab';

export interface BulbUnitRig {
  root: THREE.Group;
  bulbAssembly: THREE.Group;
  filamentMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
  glowMesh: THREE.Mesh;
  pointLight: THREE.PointLight;
  hitProxy: THREE.Mesh;
  socketGuide: THREE.Mesh;
  id: 'bulb1' | 'bulb2';
}

export interface SwitchUnitRig {
  root: THREE.Group;
  bladePivot: THREE.Group;
  hitProxy: THREE.Mesh;
  socketGuide: THREE.Mesh;
}

export interface BatteryUnitRig {
  root: THREE.Group;
  packGroup: THREE.Group;
  hitProxy: THREE.Mesh;
  socketGuide: THREE.Mesh;
}

export interface WireBranch {
  curve: THREE.CatmullRomCurve3;
  mesh: THREE.Mesh;
  branchId: 'main' | 'bulb1' | 'bulb2';
}

export interface CircuitBoardRig {
  root: THREE.Group;
  boardTopMesh: THREE.Mesh;
  battery: BatteryUnitRig;
  knifeSwitch: SwitchUnitRig;
  bulb1: BulbUnitRig;
  bulb2: BulbUnitRig;
  seriesWiresGroup: THREE.Group;
  parallelWiresGroup: THREE.Group;
  seriesBranches: WireBranch[];
  parallelBranches: WireBranch[];
  wiresGuideMesh: THREE.Mesh;
  electronsMesh: THREE.InstancedMesh;
  electronCount: number;
  electronSeeds: Float32Array;
}

function createSlotGuide(width: number, depth: number, componentId: CircuitComponentId): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, depth);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  mesh.userData = { interactableType: 'circuitSlot', componentId };
  mesh.visible = false;
  return mesh;
}

function createBindingPost(brassMat: THREE.Material, colorHex: number): THREE.Group {
  const post = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.08, 16), brassMat);
  base.position.y = 0.04;
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.09, 16),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45, metalness: 0.1 }),
  );
  collar.position.y = 0.12;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 14), brassMat);
  cap.position.y = 0.18;
  post.add(base, collar, cap);
  return post;
}

/**
 * Builds a composite 10-part 2x1.5V Battery Pack in molded cradle with springs & binding posts.
 */
function createBatteryUnit(textures: ProceduralTexturePack): BatteryUnitRig {
  const root = new THREE.Group();
  const packGroup = new THREE.Group();
  root.add(packGroup);

  const cradleMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.62,
    metalness: 0.08,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a442,
    roughness: 0.24,
    metalness: 0.9,
  });
  const nickelMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.94,
  });

  // 1. Molded battery holder base & end walls
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 2.38), cradleMat);
  floor.position.y = 0.06;
  floor.castShadow = true;
  floor.receiveShadow = true;
  packGroup.add(floor);

  const wallFront = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.54, 0.12), cradleMat);
  wallFront.position.set(0, 0.27, 1.13);
  wallFront.castShadow = true;
  const wallBack = wallFront.clone();
  wallBack.position.z = -1.13;
  const divider = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 2.2), cradleMat);
  divider.position.set(0, 0.24, 0);
  packGroup.add(wallFront, wallBack, divider);

  // 2. Two cylindrical 1.5V AA/D cells with procedural gold/charcoal jackets
  const cellMat = new THREE.MeshStandardMaterial({
    map: textures.batteryWrap,
    roughness: 0.32,
    metalness: 0.28,
  });
  const cellGeo = new THREE.CylinderGeometry(0.28, 0.28, 1.88, 28);
  cellGeo.rotateX(Math.PI / 2);

  for (const cx of [-0.34, 0.34]) {
    const cell = new THREE.Mesh(cellGeo, cellMat);
    cell.position.set(cx, 0.39, 0.02);
    // Flip battery orientation so + cap sits at -Z (top)
    cell.rotation.y = Math.PI;
    cell.castShadow = true;
    packGroup.add(cell);

    // Nickel positive button cap (LatheGeometry)
    const nubPoints = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.11, 0),
      new THREE.Vector2(0.11, 0.07),
      new THREE.Vector2(0.08, 0.09),
      new THREE.Vector2(0, 0.09),
    ];
    const nubGeo = new THREE.LatheGeometry(nubPoints, 18);
    nubGeo.rotateX(-Math.PI / 2);
    const nub = new THREE.Mesh(nubGeo, nickelMat);
    nub.position.set(cx, 0.39, -0.92);
    packGroup.add(nub);

    // Coiled negative metal spring (TubeGeometry helix)
    const springPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 24; s++) {
      const t = s / 24;
      const angle = t * Math.PI * 5;
      const r = 0.06 + t * 0.1;
      springPts.push(new THREE.Vector3(cx + Math.cos(angle) * r, 0.39 + Math.sin(angle) * r, 0.96 + t * 0.13));
    }
    const springCurve = new THREE.CatmullRomCurve3(springPts);
    const springMesh = new THREE.Mesh(new THREE.TubeGeometry(springCurve, 28, 0.018, 6, false), nickelMat);
    packGroup.add(springMesh);
  }

  // 3. Red (+) and Black (-) brass binding posts
  const posPost = createBindingPost(brassMat, 0xdc2626);
  posPost.position.set(0.38, 0.12, -1.24);
  const negPost = createBindingPost(brassMat, 0x0f172a);
  negPost.position.set(0.38, 0.12, 1.24);
  packGroup.add(posPost, negPost);

  // Invisible click proxy
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.85, 2.75),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 0.42;
  hitProxy.userData = { interactableType: 'circuitComponent', componentId: 'battery' };
  root.add(hitProxy);

  const socketGuide = createSlotGuide(1.55, 2.55, 'battery');
  root.add(socketGuide);

  return { root, packGroup, hitProxy, socketGuide };
}

/**
 * Builds a composite 7-part 3D Knife Switch with hinged copper blade and turned red handle.
 */
function createKnifeSwitchUnit(): SwitchUnitRig {
  const root = new THREE.Group();

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.48,
    metalness: 0.12,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97742,
    roughness: 0.22,
    metalness: 0.92,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a442,
    roughness: 0.25,
    metalness: 0.9,
  });
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.34,
    metalness: 0.08,
  });

  // 1. Beveled bakelite base plate
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.16, 1.05), baseMat);
  basePlate.position.y = 0.08;
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  root.add(basePlate);

  // 2. Left hinge mount + binding post
  const hingeMount = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.24), brassMat);
  hingeMount.position.set(-0.62, 0.26, 0);
  hingeMount.castShadow = true;
  const leftPost = createBindingPost(brassMat, 0x0f172a);
  leftPost.position.set(-0.88, 0.16, 0);
  root.add(hingeMount, leftPost);

  // 3. Right contact fork clips + binding post
  const clipFront = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.05), copperMat);
  clipFront.position.set(0.58, 0.31, 0.08);
  const clipBack = clipFront.clone();
  clipBack.position.z = -0.08;
  const rightPost = createBindingPost(brassMat, 0xdc2626);
  rightPost.position.set(0.88, 0.16, 0);
  root.add(clipFront, clipBack, rightPost);

  // 4. Pivoting copper knife blade + LatheGeometry insulated red handle
  const bladePivot = new THREE.Group();
  bladePivot.position.set(-0.62, 0.32, 0);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 0.06), copperMat);
  blade.position.set(0.69, 0, 0);
  blade.castShadow = true;
  bladePivot.add(blade);

  const handlePoints = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.07, 0),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.13, 0.32),
    new THREE.Vector2(0.09, 0.44),
    new THREE.Vector2(0, 0.46),
  ];
  const handleGeo = new THREE.LatheGeometry(handlePoints, 20);
  handleGeo.rotateZ(-Math.PI / 2);
  const handle = new THREE.Mesh(handleGeo, handleMat);
  handle.position.set(1.34, 0, 0);
  handle.castShadow = true;
  bladePivot.add(handle);

  root.add(bladePivot);

  // Generous clickable proxy
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.15, 1.3),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 0.55;
  hitProxy.userData = { interactableType: 'switch', componentId: 'switch' };
  root.add(hitProxy);

  const socketGuide = createSlotGuide(2.25, 1.15, 'switch');
  root.add(socketGuide);

  return { root, bladePivot, hitProxy, socketGuide };
}

/**
 * Builds a composite 10-part 3D Incandescent Bulb in a Porcelain Socket with glowing tungsten filament.
 */
function createBulbUnit(
  id: 'bulb1' | 'bulb2',
  textures: ProceduralTexturePack,
  isSoftwareGl: boolean,
): BulbUnitRig {
  const root = new THREE.Group();

  const porcelainMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.32,
    metalness: 0.05,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a442,
    roughness: 0.24,
    metalness: 0.9,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.4,
    metalness: 0.78,
  });

  // 1. Porcelain circular socket base
  const socketBase = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.7, 0.16, 28), porcelainMat);
  socketBase.position.y = 0.08;
  socketBase.castShadow = true;
  socketBase.receiveShadow = true;
  root.add(socketBase);

  // 2. Socket brass collar cup (empty interior visible when bulb is removed!)
  const collarPoints = [
    new THREE.Vector2(0.28, 0.16),
    new THREE.Vector2(0.34, 0.16),
    new THREE.Vector2(0.34, 0.46),
    new THREE.Vector2(0.29, 0.48),
    new THREE.Vector2(0.27, 0.46),
    new THREE.Vector2(0.27, 0.18),
  ];
  const socketCup = new THREE.Mesh(new THREE.LatheGeometry(collarPoints, 24), brassMat);
  socketCup.castShadow = true;
  root.add(socketCup);

  // Dark inner contact floor inside socket
  const innerFloor = new THREE.Mesh(new THREE.CircleGeometry(0.26, 20), darkMetalMat);
  innerFloor.rotation.x = -Math.PI / 2;
  innerFloor.position.y = 0.185;
  root.add(innerFloor);

  // 3. Left & right terminal binding posts
  const leftPost = createBindingPost(brassMat, 0xdc2626);
  leftPost.position.set(-0.56, 0.14, 0);
  const rightPost = createBindingPost(brassMat, 0x0f172a);
  rightPost.position.set(0.56, 0.14, 0);
  root.add(leftPost, rightPost);

  // 4. Removable Bulb Assembly (smoothly unscrews & parks beside socket when removed!)
  const bulbAssembly = new THREE.Group();
  bulbAssembly.position.y = 0.2;
  root.add(bulbAssembly);

  // 4a. Ribbed brass Edison screw base
  const screwPoints = [
    new THREE.Vector2(0.08, 0),
    new THREE.Vector2(0.22, 0.06),
    new THREE.Vector2(0.25, 0.12),
    new THREE.Vector2(0.23, 0.17),
    new THREE.Vector2(0.25, 0.22),
    new THREE.Vector2(0.23, 0.27),
    new THREE.Vector2(0.25, 0.34),
  ];
  const screwMesh = new THREE.Mesh(new THREE.LatheGeometry(screwPoints, 22), brassMat);
  screwMesh.castShadow = true;
  bulbAssembly.add(screwMesh);

  // 4b. Internal glass stem + twin wire leads
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.07, 0.38, 12),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.1 }),
  );
  stem.position.y = 0.5;
  bulbAssembly.add(stem);

  const wireL = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8), darkMetalMat);
  wireL.position.set(-0.11, 0.72, 0);
  wireL.rotation.z = 0.2;
  const wireR = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8), darkMetalMat);
  wireR.position.set(0.11, 0.72, 0);
  wireR.rotation.z = -0.2;
  bulbAssembly.add(wireL, wireR);

  // 4c. Coiled Tungsten Filament (helical TubeGeometry)
  const filPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    const x = -0.14 + t * 0.28;
    const archY = 0.85 + Math.sin(t * Math.PI) * 0.16;
    const coilAngle = t * Math.PI * 10;
    filPts.push(new THREE.Vector3(x, archY + Math.sin(coilAngle) * 0.025, Math.cos(coilAngle) * 0.025));
  }
  const filamentCurve = new THREE.CatmullRomCurve3(filPts);
  const filamentMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: new THREE.Color(0xffb703),
    emissiveIntensity: 0,
    roughness: 0.3,
    metalness: 0.8,
  });
  const filament = new THREE.Mesh(new THREE.TubeGeometry(filamentCurve, 36, 0.016, 6, false), filamentMat);
  bulbAssembly.add(filament);

  // 4d. Blown pear-shaped glass dome (lightweight MeshStandardMaterial avoids expensive clearcoat dual-IBL shader on mobile)
  const glassPoints = [
    new THREE.Vector2(0.24, 0.34),
    new THREE.Vector2(0.28, 0.5),
    new THREE.Vector2(0.45, 0.78),
    new THREE.Vector2(0.47, 0.98),
    new THREE.Vector2(0.37, 1.18),
    new THREE.Vector2(0.18, 1.3),
    new THREE.Vector2(0.0, 1.33),
  ];
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xffd166),
    emissiveIntensity: 0,
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const glassDome = new THREE.Mesh(
    new THREE.LatheGeometry(glassPoints, isSoftwareGl ? 12 : 16),
    glassMat,
  );
  glassDome.renderOrder = 5;
  bulbAssembly.add(glassDome);

  // 4e. Warm volumetric glow billboard inside/around glass
  const glowMat = new THREE.MeshBasicMaterial({
    map: textures.glowHalo,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), glowMat);
  glowMesh.position.y = 0.92;
  glowMesh.renderOrder = 6;
  bulbAssembly.add(glowMesh);

  // 4f. Local PointLight illuminating project board when lit (skipped on mobile/softwareGL to save per-pixel lighting cost)
  const pointLight = new THREE.PointLight(0xffcb57, 0, 5.5, 2);
  pointLight.position.set(0, 0.98, 0);
  pointLight.visible = !isSoftwareGl;
  bulbAssembly.add(pointLight);

  // Clickable proxy covering both socket & bulb
  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.72, 1.65, 14),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 0.82;
  hitProxy.userData = { interactableType: 'bulb', componentId: id };
  root.add(hitProxy);

  const socketGuide = createSlotGuide(1.5, 1.5, id);
  root.add(socketGuide);

  return {
    root,
    bulbAssembly,
    filamentMat,
    glassMat,
    glowMesh,
    pointLight,
    hitProxy,
    socketGuide,
    id,
  };
}

function buildWire(
  points: [number, number, number][],
  colorHex: number,
  branchId: 'main' | 'bulb1' | 'bulb2',
): WireBranch {
  const vecs = points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(vecs);
  const geo = new THREE.TubeGeometry(curve, 20, 0.048, 7, false);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.44,
    metalness: 0.14,
  });
  const mesh = new THREE.Mesh(geo, mat);
  return { curve, mesh, branchId };
}

/**
 * Builds the complete Topic B 3D Project Board with Battery, Knife Switch, 2 Removable Bulbs,
 * Series & Parallel 3D Cable Sets, and Glowing Electron Particle InstancedMesh.
 */
export function createCircuitProjectBoard(
  textures: ProceduralTexturePack,
  isSoftwareGl: boolean,
): CircuitBoardRig {
  const root = new THREE.Group();
  root.name = 'CircuitProjectBoard';

  // 1. Phenolic / birchwood board chassis sitting on 4 rubber feet above y = 0
  const boardHeight = 0.24;
  const footHeight = 0.08;
  const boardSurfaceY = footHeight + boardHeight; // y = 0.32

  const sideMat = new THREE.MeshStandardMaterial({
    color: 0x163329,
    roughness: 0.55,
    metalness: 0.08,
  });
  const topMat = new THREE.MeshStandardMaterial({
    map: textures.boardSilkscreenSeries,
    roughness: 0.58,
    metalness: 0.05,
  });
  const boardMaterials = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
  const boardTopMesh = new THREE.Mesh(new THREE.BoxGeometry(10.6, boardHeight, 7.2), boardMaterials);
  boardTopMesh.position.y = footHeight + boardHeight / 2;
  boardTopMesh.castShadow = true;
  boardTopMesh.receiveShadow = true;
  root.add(boardTopMesh);

  // Rubber feet
  const footMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.05 });
  const footGeo = new THREE.CylinderGeometry(0.22, 0.26, footHeight, 16);
  for (const [fx, fz] of [
    [-4.8, -3.1],
    [4.8, -3.1],
    [-4.8, 3.1],
    [4.8, 3.1],
  ]) {
    const foot = new THREE.Mesh(footGeo, footMat);
    foot.position.set(fx, footHeight / 2, fz);
    root.add(foot);
  }

  // Board contact shadow on lab desk
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(11.6, 8.2),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.008;
  root.add(shadow);

  // 2. Components seated on boardSurfaceY
  const battery = createBatteryUnit(textures);
  battery.root.position.set(-3.45, boardSurfaceY, 0.0);
  root.add(battery.root);

  const knifeSwitch = createKnifeSwitchUnit();
  knifeSwitch.root.position.set(0.0, boardSurfaceY, 2.15);
  root.add(knifeSwitch.root);

  const bulb1 = createBulbUnit('bulb1', textures, isSoftwareGl);
  bulb1.root.position.set(-0.65, boardSurfaceY, -1.5);
  root.add(bulb1.root);

  const bulb2 = createBulbUnit('bulb2', textures, isSoftwareGl);
  bulb2.root.position.set(2.35, boardSurfaceY, -1.5);
  root.add(bulb2.root);

  // 3. Series Circuit 3D Cable Paths (y relative to boardSurfaceY)
  const yT = boardSurfaceY + 0.22;
  const yArc = boardSurfaceY + 0.34;
  const seriesWiresGroup = new THREE.Group();
  const seriesBranches: WireBranch[] = [
    // Battery + (-3.07, -1.24) -> Bulb 1 Left (-1.21, -1.5)
    buildWire(
      [
        [-3.07, yT, -1.24],
        [-2.75, yArc + 0.08, -1.55],
        [-1.85, yArc, -1.52],
        [-1.21, yT, -1.5],
      ],
      0xdc2626,
      'main',
    ),
    // Bulb 1 Right (-0.09, -1.5) -> Bulb 2 Left (1.79, -1.5)
    buildWire(
      [
        [-0.09, yT, -1.5],
        [0.45, yArc + 0.08, -1.65],
        [1.25, yArc + 0.08, -1.65],
        [1.79, yT, -1.5],
      ],
      0xf59e0b,
      'main',
    ),
    // Bulb 2 Right (2.91, -1.5) -> Switch Right (0.88, 2.15)
    buildWire(
      [
        [2.91, yT, -1.5],
        [3.65, yArc, -1.1],
        [3.65, yArc, 1.85],
        [1.95, yArc, 2.15],
        [0.88, yT, 2.15],
      ],
      0x2563eb,
      'main',
    ),
    // Switch Left (-0.88, 2.15) -> Battery - (-3.07, 1.24)
    buildWire(
      [
        [-0.88, yT, 2.15],
        [-2.25, yArc, 2.15],
        [-3.07, yArc, 1.75],
        [-3.07, yT, 1.24],
      ],
      0x1e293b,
      'main',
    ),
  ];
  seriesBranches.forEach((b) => seriesWiresGroup.add(b.mesh));
  root.add(seriesWiresGroup);

  // 4. Parallel Circuit 3D Cable Paths
  // In parallel mode, Bulb 1 sits at (1.15, -1.75) and Bulb 2 sits at (1.15, 0.25)
  const parallelWiresGroup = new THREE.Group();
  const parallelBranches: WireBranch[] = [
    // Main trunk + from Battery + (-3.07, -1.24) to Left Split Node (-0.85, -0.75)
    buildWire(
      [
        [-3.07, yT, -1.24],
        [-2.2, yArc + 0.06, -1.15],
        [-0.85, yArc, -0.75],
      ],
      0xdc2626,
      'main',
    ),
    // Branch 1 (+ side): Split Node (-0.85, -0.75) -> Bulb 1 Left (0.59, -1.75)
    buildWire(
      [
        [-0.85, yArc, -0.75],
        [-0.55, yArc + 0.05, -1.75],
        [0.59, yT, -1.75],
      ],
      0xdc2626,
      'bulb1',
    ),
    // Branch 1 (- side): Bulb 1 Right (1.71, -1.75) -> Right Merge Node (3.15, -0.75)
    buildWire(
      [
        [1.71, yT, -1.75],
        [2.85, yArc + 0.05, -1.75],
        [3.15, yArc, -0.75],
      ],
      0x2563eb,
      'bulb1',
    ),
    // Branch 2 (+ side): Split Node (-0.85, -0.75) -> Bulb 2 Left (0.59, 0.25)
    buildWire(
      [
        [-0.85, yArc, -0.75],
        [-0.55, yArc + 0.05, 0.25],
        [0.59, yT, 0.25],
      ],
      0xf59e0b,
      'bulb2',
    ),
    // Branch 2 (- side): Bulb 2 Right (1.71, 0.25) -> Right Merge Node (3.15, -0.75)
    buildWire(
      [
        [1.71, yT, 0.25],
        [2.85, yArc + 0.05, 0.25],
        [3.15, yArc, -0.75],
      ],
      0x0ea5e9,
      'bulb2',
    ),
    // Main Return: Right Merge Node (3.15, -0.75) -> Switch Right (0.88, 2.15)
    buildWire(
      [
        [3.15, yArc, -0.75],
        [3.55, yArc, 1.55],
        [2.1, yArc, 2.15],
        [0.88, yT, 2.15],
      ],
      0x2563eb,
      'main',
    ),
    // Switch Left (-0.88, 2.15) -> Battery - (-3.07, 1.24)
    buildWire(
      [
        [-0.88, yT, 2.15],
        [-2.25, yArc, 2.15],
        [-3.07, yArc, 1.75],
        [-3.07, yT, 1.24],
      ],
      0x1e293b,
      'main',
    ),
  ];

  // Brass junction nodes for parallel split/merge
  const junctionMat = new THREE.MeshStandardMaterial({ color: 0xd4a442, roughness: 0.25, metalness: 0.9 });
  const jNode1 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), junctionMat);
  jNode1.position.set(-0.85, yArc, -0.75);
  const jNode2 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), junctionMat);
  jNode2.position.set(3.15, yArc, -0.75);
  parallelWiresGroup.add(jNode1, jNode2);
  parallelBranches.forEach((b) => parallelWiresGroup.add(b.mesh));
  parallelWiresGroup.visible = false;
  root.add(parallelWiresGroup);

  // Wire assembly clickable guide
  const wiresGuideMesh = createSlotGuide(8.8, 4.8, 'wires');
  wiresGuideMesh.position.set(0.2, boardSurfaceY + 0.02, 0.2);
  root.add(wiresGuideMesh);

  // 5. Glowing Electron Particles (InstancedMesh — fewer instances on mobile for fast spline evaluation)
  const electronCount = isSoftwareGl ? 36 : 56;
  const electronGeo = new THREE.SphereGeometry(isSoftwareGl ? 0.085 : 0.075, 6, 6);
  const electronMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
  });
  const electronsMesh = new THREE.InstancedMesh(electronGeo, electronMat, electronCount);
  electronsMesh.frustumCulled = false;
  const electronSeeds = new Float32Array(electronCount);
  for (let i = 0; i < electronCount; i++) {
    electronSeeds[i] = i / electronCount;
  }
  root.add(electronsMesh);

  return {
    root,
    boardTopMesh,
    battery,
    knifeSwitch,
    bulb1,
    bulb2,
    seriesWiresGroup,
    parallelWiresGroup,
    seriesBranches,
    parallelBranches,
    wiresGuideMesh,
    electronsMesh,
    electronCount,
    electronSeeds,
  };
}

export function getBulbSlotPosition(type: CircuitType, id: 'bulb1' | 'bulb2'): [number, number] {
  if (type === 'series') {
    return id === 'bulb1' ? [-0.65, -1.5] : [2.35, -1.5];
  }
  return id === 'bulb1' ? [1.15, -1.75] : [1.15, 0.25];
}
