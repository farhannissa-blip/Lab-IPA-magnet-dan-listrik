import * as THREE from 'three';
import { TestedMaterialInfo, TestMaterialId } from '../../types/lab';
import { ProceduralTexturePack } from '../textures';

export interface TestMaterialObject {
  info: TestedMaterialInfo;
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  statusRing: THREE.Mesh;
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  attachedPole: 'N' | 'S' | null;
  attachOffsetX: number;
  attachOffsetZ: number;
}

export const TEST_MATERIALS_CATALOG: TestedMaterialInfo[] = [
  {
    id: 'paku',
    name: 'Paku Besi',
    material: 'Besi',
    isMagnetic: true,
    reason: 'Terbuat dari besi (benda magnetis). Besi mudah ditarik kuat oleh kutub Utara maupun Selatan magnet!',
  },
  {
    id: 'klip',
    name: 'Klip Kertas',
    material: 'Kawat Baja',
    isMagnetic: true,
    reason: 'Terbuat dari kawat baja (campuran besi) sehingga langsung melompat dan menempel pada magnet.',
  },
  {
    id: 'baut',
    name: 'Baut Baja',
    material: 'Baja',
    isMagnetic: true,
    reason: 'Mengandung logam baja (feromagnetik) yang selalu tertarik saat berada di dalam medan magnet.',
  },
  {
    id: 'pensil',
    name: 'Pensil Kayu',
    material: 'Kayu & Grafit',
    isMagnetic: false,
    reason: 'Terbuat dari kayu dan grafit (benda non-magnetis) yang tidak mengandung besi, baja, atau nikel.',
  },
  {
    id: 'penghapus',
    name: 'Penghapus Karet',
    material: 'Karet',
    isMagnetic: false,
    reason: 'Terbuat dari karet sintetis (non-magnetis), sehingga gaya magnet tidak dapat menariknya sama sekali.',
  },
  {
    id: 'kelereng',
    name: 'Kelereng Kaca',
    material: 'Kaca',
    isMagnetic: false,
    reason: 'Terbuat dari kaca (non-magnetis). Walau mengkilap seperti logam, kaca tidak bisa ditarik magnet.',
  },
];

function addContactShadow(group: THREE.Group, textures: ProceduralTexturePack, w: number, h: number): void {
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.005;
  group.add(shadow);
}

/** 1. Composite Steel Nail (Paku Besi) */
function buildIronNail(): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.28,
    metalness: 0.9,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.36,
    metalness: 0.85,
  });

  // Nail head
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 14), headMat);
  head.rotation.z = Math.PI / 2;
  head.position.set(-0.56, 0.16, 0);
  head.castShadow = true;

  // Shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.96, 12), steelMat);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.set(-0.06, 0.16, 0);
  shaft.castShadow = true;

  // Sharp tapered tip
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 12), steelMat);
  tip.rotation.z = -Math.PI / 2;
  tip.position.set(0.54, 0.16, 0);
  tip.castShadow = true;

  // Subtle shank collar rings
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.06, 0.08, 12), headMat);
  collar.rotation.z = Math.PI / 2;
  collar.position.set(-0.48, 0.16, 0);

  g.add(head, collar, shaft, tip);
  return g;
}

/** 2. Composite Metallic Paperclip (Klip Kertas Baja) */
function buildPaperclip(): THREE.Group {
  const g = new THREE.Group();
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.94,
  });

  const pts = [
    new THREE.Vector3(-0.32, 0.06, -0.06),
    new THREE.Vector3(0.32, 0.06, -0.06),
    new THREE.Vector3(0.46, 0.06, 0.05),
    new THREE.Vector3(0.34, 0.06, 0.18),
    new THREE.Vector3(-0.38, 0.06, 0.18),
    new THREE.Vector3(-0.52, 0.06, 0.04),
    new THREE.Vector3(-0.38, 0.06, -0.15),
    new THREE.Vector3(0.42, 0.06, -0.15),
    new THREE.Vector3(0.56, 0.06, 0.02),
    new THREE.Vector3(0.42, 0.06, 0.24),
    new THREE.Vector3(-0.22, 0.06, 0.24),
  ];
  const curve = new THREE.CatmullRomCurve3(pts);
  const clipMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.032, 7, false), chromeMat);
  clipMesh.castShadow = true;

  // Second overlapping paperclip slightly rotated so silhouette reads clearly
  const clip2 = clipMesh.clone();
  clip2.position.set(0.08, 0.055, -0.04);
  clip2.rotation.y = 0.42;

  g.add(clipMesh, clip2);
  return g;
}

/** 3. Composite Steel Hex Bolt & Washer (Baut Baja) */
function buildSteelBolt(): THREE.Group {
  const g = new THREE.Group();
  const boltMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.3,
    metalness: 0.92,
  });
  const darkThreadMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.42,
    metalness: 0.85,
  });

  // Hex head
  const hexHead = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 6), boltMat);
  hexHead.rotation.z = Math.PI / 2;
  hexHead.position.set(-0.34, 0.24, 0);
  hexHead.castShadow = true;

  // Washer
  const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 16), boltMat);
  washer.rotation.z = Math.PI / 2;
  washer.position.set(-0.21, 0.24, 0);

  // Threaded shank
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.64, 14), darkThreadMat);
  shank.rotation.z = Math.PI / 2;
  shank.position.set(0.12, 0.24, 0);
  shank.castShadow = true;

  // Hex nut mounted near end
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.14, 6), boltMat);
  nut.rotation.z = Math.PI / 2;
  nut.position.set(0.26, 0.24, 0);
  nut.castShadow = true;

  g.add(hexHead, washer, shank, nut);
  return g;
}

/** 4. Composite Wooden Pencil (Pensil Kayu — Non-Magnetis) */
function buildWoodenPencil(): THREE.Group {
  const g = new THREE.Group();
  const paintMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.52, metalness: 0.05 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xe7cba0, roughness: 0.78, metalness: 0.02 });
  const leadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.1 });
  const ferruleMat = new THREE.MeshStandardMaterial({ color: 0xd4a442, roughness: 0.3, metalness: 0.85 });
  const eraserMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.85, metalness: 0.02 });

  // Hexagonal yellow pencil shaft
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.05, 6), paintMat);
  body.rotation.z = Math.PI / 2;
  body.position.set(-0.02, 0.09, 0);
  body.castShadow = true;

  // Sharpened wood cone
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.26, 12), woodMat);
  cone.rotation.z = -Math.PI / 2;
  cone.position.set(0.635, 0.09, 0);

  // Graphite tip
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 10), leadMat);
  tip.rotation.z = -Math.PI / 2;
  tip.position.set(0.75, 0.09, 0);

  // Brass ferrule + pink eraser
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.12, 12), ferruleMat);
  ferrule.rotation.z = Math.PI / 2;
  ferrule.position.set(-0.6, 0.09, 0);

  const eraser = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.12, 12), eraserMat);
  eraser.rotation.z = Math.PI / 2;
  eraser.position.set(-0.71, 0.09, 0);

  g.add(body, cone, tip, ferrule, eraser);
  return g;
}

/** 5. Composite Dual-Tone Rubber Eraser (Penghapus Karet — Non-Magnetis) */
function buildRubberEraser(): THREE.Group {
  const g = new THREE.Group();
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.88, metalness: 0.02 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.88, metalness: 0.02 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72, metalness: 0.02 });

  const redPart = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.44), pinkMat);
  redPart.position.set(-0.14, 0.12, 0);
  redPart.castShadow = true;

  const bluePart = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.44), blueMat);
  bluePart.position.set(0.28, 0.12, 0);
  bluePart.castShadow = true;

  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.255, 0.46), sleeveMat);
  sleeve.position.set(-0.02, 0.125, 0);

  g.add(redPart, bluePart, sleeve);
  return g;
}

/** 6. Composite Glass Marble (Kelereng Kaca — Non-Magnetis) */
function buildGlassMarble(): THREE.Group {
  const g = new THREE.Group();

  // Inner swirled colorful core
  const core1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.042, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.25, metalness: 0.1 }),
  );
  core1.position.y = 0.25;
  core1.rotation.set(0.6, 0.4, 0.2);

  const core2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.09, 0.035, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.1 }),
  );
  core2.position.y = 0.25;
  core2.rotation.set(-0.8, 0.7, 0.5);

  // Outer glossy clearcoat glass sphere (fast transparent clearcoat, no heavy transmission pass)
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 18, 14),
    new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.06,
      metalness: 0.05,
      transparent: true,
      opacity: 0.45,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      depthWrite: false,
    }),
  );
  glass.position.y = 0.25;
  glass.renderOrder = 4;

  // Small rubber resting ring so the marble sits neatly on the lab mat
  const standRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.13, 0.02, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 }),
  );
  standRing.rotation.x = Math.PI / 2;
  standRing.position.y = 0.02;

  g.add(standRing, core1, core2, glass);
  return g;
}

/**
 * Creates the 6 composite 3D test objects laid out cleanly on the right side of the lab mat.
 */
export function createMaterialTestObjects(textures: ProceduralTexturePack): {
  group: THREE.Group;
  items: TestMaterialObject[];
} {
  const root = new THREE.Group();
  root.name = 'MaterialTestGroup';

  // Arrange 6 test objects cleanly in 2 columns on the right half of the lab mat (mixed order so students discover!)
  const layout: Record<TestMaterialId, [number, number]> = {
    paku: [1.55, -1.7],
    pensil: [3.45, -1.7],
    klip: [1.55, 0.0],
    penghapus: [3.45, 0.0],
    baut: [1.55, 1.7],
    kelereng: [3.45, 1.7],
  };

  const builders: Record<TestMaterialId, () => THREE.Group> = {
    paku: buildIronNail,
    klip: buildPaperclip,
    baut: buildSteelBolt,
    pensil: buildWoodenPencil,
    penghapus: buildRubberEraser,
    kelereng: buildGlassMarble,
  };

  const items: TestMaterialObject[] = TEST_MATERIALS_CATALOG.map((info) => {
    const itemGroup = new THREE.Group();
    itemGroup.name = `TestItem_${info.id}`;

    const model = builders[info.id]();
    itemGroup.add(model);
    addContactShadow(itemGroup, textures, 1.35, 0.95);

    // Subtle status ring beneath object (green when attached, slate/amber when tested non-magnetic)
    const statusRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.64, 24),
      new THREE.MeshBasicMaterial({
        color: info.isMagnetic ? 0x10b981 : 0xf59e0b,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    statusRing.rotation.x = -Math.PI / 2;
    statusRing.position.y = 0.012;
    itemGroup.add(statusRing);

    // Generous click proxy
    const hitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.72, 1.0),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitProxy.position.y = 0.34;
    hitProxy.userData = { interactableType: 'testMaterial', materialId: info.id };
    itemGroup.add(hitProxy);

    const [hx, hz] = layout[info.id];
    itemGroup.position.set(hx, 0.032, hz);
    root.add(itemGroup);

    return {
      info,
      group: itemGroup,
      hitProxy,
      statusRing,
      homeX: hx,
      homeZ: hz,
      x: hx,
      z: hz,
      vx: 0,
      vz: 0,
      attachedPole: null,
      attachOffsetX: 0,
      attachOffsetZ: 0,
    };
  });

  return { group: root, items };
}
