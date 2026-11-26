import * as THREE from 'three';
import { ProceduralTexturePack } from '../textures';

export interface BarMagnetRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  hitProxy: THREE.Mesh;
  hoverRing: THREE.Mesh;
  repelFlashRing: THREE.Mesh;
  halfLength: number;
  magnetId: 'A' | 'B';
}

export interface CompassRig {
  group: THREE.Group;
  needleGroup: THREE.Group;
}

export interface IronFilingsSystem {
  mesh: THREE.InstancedMesh;
  count: number;
  basePositions: Float32Array;
  phases: Float32Array;
  currentAnglesY: Float32Array;
  currentTilts: Float32Array;
}

export interface FieldLinesSystem {
  group: THREE.Group;
  lines: THREE.Line[];
  pointsPerLine: number;
}

/**
 * Builds the composite science lab workbench (tabletop, metal trim, corner brackets, legs, and lab mat).
 * Top surface sits flush at y = 0 so all props rest cleanly at y = 0.
 */
export function createLabWorkbench(textures: ProceduralTexturePack): THREE.Group {
  const group = new THREE.Group();

  // 1. Primary oak wooden tabletop (top surface at y = 0)
  const topMat = new THREE.MeshStandardMaterial({
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.015,
    roughness: 0.62,
    metalness: 0.04,
  });
  const topGeo = new THREE.BoxGeometry(16, 0.42, 10.5);
  const topMesh = new THREE.Mesh(topGeo, topMat);
  topMesh.position.set(0, -0.21, 0);
  topMesh.receiveShadow = true;
  group.add(topMesh);

  // 2. Brushed aluminum edge trim strips along front/back/sides
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.28,
    metalness: 0.85,
  });
  const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(16.12, 0.44, 0.1), trimMat);
  frontTrim.position.set(0, -0.21, 5.26);
  const backTrim = frontTrim.clone();
  backTrim.position.z = -5.26;
  const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 10.62), trimMat);
  leftTrim.position.set(-8.06, -0.21, 0);
  const rightTrim = leftTrim.clone();
  rightTrim.position.x = 8.06;
  group.add(frontTrim, backTrim, leftTrim, rightTrim);

  // 3. Four brushed steel lab table legs + dark rubber collar
  const legMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.72,
  });
  const legGeo = new THREE.CylinderGeometry(0.18, 0.16, 4.5, 16);
  const legOffsets: [number, number][] = [
    [-7.1, -4.4],
    [7.1, -4.4],
    [-7.1, 4.4],
    [7.1, 4.4],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, -2.65, lz);
    group.add(leg);
  }

  // 4. Brass corner bolts on tabletop edge
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc8a24a,
    roughness: 0.25,
    metalness: 0.9,
  });
  const boltGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.04, 12);
  for (const [bx, bz] of [
    [-7.6, -4.85],
    [7.6, -4.85],
    [-7.6, 4.85],
    [7.6, 4.85],
  ]) {
    const bolt = new THREE.Mesh(boltGeo, brassMat);
    bolt.position.set(bx, 0.015, bz);
    group.add(bolt);
  }

  // 5. Recessed lab mat specifically for Topic A (toggled via visibility on parent)
  const matBoard = new THREE.Group();
  matBoard.name = 'magnetLabMat';
  const matGeo = new THREE.BoxGeometry(11.6, 0.03, 7.2);
  const matMaterial = new THREE.MeshStandardMaterial({
    map: textures.labMatAlbedo,
    roughness: 0.78,
    metalness: 0.02,
  });
  const matMesh = new THREE.Mesh(matGeo, matMaterial);
  matMesh.position.set(0, 0.015, 0);
  matMesh.receiveShadow = true;
  matBoard.add(matMesh);

  // Thin acrylic tray rim around the iron-filing mat
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.3,
    metalness: 0.45,
  });
  const rimFront = new THREE.Mesh(new THREE.BoxGeometry(11.74, 0.08, 0.08), rimMat);
  rimFront.position.set(0, 0.04, 3.63);
  const rimBack = rimFront.clone();
  rimBack.position.z = -3.63;
  const rimLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 7.34), rimMat);
  rimLeft.position.set(-5.83, 0.04, 0);
  const rimRight = rimLeft.clone();
  rimRight.position.x = 5.83;
  matBoard.add(rimFront, rimBack, rimLeft, rimRight);

  group.add(matBoard);
  return group;
}

/**
 * Helper to create a beveled rounded-rectangle extruded bar half.
 */
function createBeveledHalfGeometry(length: number, width: number, height: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const r = 0.06;
  const x0 = 0;
  const x1 = length;
  const y0 = -width / 2;
  const y1 = width / 2;

  shape.moveTo(x0, y0);
  shape.lineTo(x1 - r, y0);
  shape.quadraticCurveTo(x1, y0, x1, y0 + r);
  shape.lineTo(x1, y1 - r);
  shape.quadraticCurveTo(x1, y1, x1 - r, y1);
  shape.lineTo(x0, y1);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height - 0.06,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 3,
  });
  // Extrude is along +Z; rotate so width is along Z, height along Y, length along +X
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0.03, 0);
  return geo;
}

/**
 * Builds a composite 9-part 3D Bar Magnet (North = +X red "U", South = -X blue "S").
 * Pivoted at bottom-center so it sits flush on top of the lab mat (y = 0.03).
 */
export function createBarMagnet(
  id: 'A' | 'B',
  textures: ProceduralTexturePack,
): BarMagnetRig {
  const group = new THREE.Group();
  group.name = `BarMagnet_${id}`;

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const halfLength = 1.42;
  const width = 0.72;
  const height = 0.44;

  // 1. North (+X) beveled crimson half
  const northGeo = createBeveledHalfGeometry(halfLength - 0.05, width, height);
  const northMat = new THREE.MeshStandardMaterial({
    color: 0xd93829,
    roughness: 0.36,
    metalness: 0.16,
  });
  const northMesh = new THREE.Mesh(northGeo, northMat);
  northMesh.position.x = 0.05;
  northMesh.castShadow = true;
  northMesh.receiveShadow = true;
  bodyGroup.add(northMesh);

  // 2. South (-X) beveled cobalt half (mirrored)
  const southGeo = createBeveledHalfGeometry(halfLength - 0.05, width, height);
  southGeo.rotateY(Math.PI);
  const southMat = new THREE.MeshStandardMaterial({
    color: 0x1d5fd6,
    roughness: 0.36,
    metalness: 0.16,
  });
  const southMesh = new THREE.Mesh(southGeo, southMat);
  southMesh.position.x = -0.05;
  southMesh.castShadow = true;
  southMesh.receiveShadow = true;
  bodyGroup.add(southMesh);

  // 3. Brushed stainless steel center seam band
  const bandMat = new THREE.MeshStandardMaterial({
    color: 0xdce3ec,
    roughness: 0.22,
    metalness: 0.9,
  });
  const bandMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, height + 0.015, width + 0.05), bandMat);
  bandMesh.position.set(0, height / 2, 0);
  bandMesh.castShadow = true;
  bodyGroup.add(bandMesh);

  // 4 & 5. Chamfered metallic pole tip plates (accent detail)
  const tipGeo = new THREE.BoxGeometry(0.05, height - 0.1, width - 0.12);
  const tipN = new THREE.Mesh(tipGeo, bandMat);
  tipN.position.set(halfLength + 0.01, height / 2, 0);
  const tipS = new THREE.Mesh(tipGeo, bandMat);
  tipS.position.set(-halfLength - 0.01, height / 2, 0);
  bodyGroup.add(tipN, tipS);

  // 6 & 7. Top embossed crisp pole labels ("U" & "S")
  const labelGeo = new THREE.PlaneGeometry(0.62, 0.56);
  const labelNMat = new THREE.MeshStandardMaterial({
    map: textures.magnetLabelN,
    roughness: 0.45,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const labelSMat = new THREE.MeshStandardMaterial({
    map: textures.magnetLabelS,
    roughness: 0.45,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const topLabelN = new THREE.Mesh(labelGeo, labelNMat);
  topLabelN.rotation.x = -Math.PI / 2;
  topLabelN.position.set(halfLength * 0.54, height + 0.004, 0);

  const topLabelS = new THREE.Mesh(labelGeo, labelSMat);
  topLabelS.rotation.x = -Math.PI / 2;
  topLabelS.position.set(-halfLength * 0.54, height + 0.004, 0);
  bodyGroup.add(topLabelN, topLabelS);

  // Side miniature labels so they remain readable from low angles
  const sideLabelGeo = new THREE.PlaneGeometry(0.32, 0.28);
  const frontN = new THREE.Mesh(sideLabelGeo, labelNMat);
  frontN.position.set(halfLength * 0.54, height / 2, width / 2 + 0.032);
  const frontS = new THREE.Mesh(sideLabelGeo, labelSMat);
  frontS.position.set(-halfLength * 0.54, height / 2, width / 2 + 0.032);
  bodyGroup.add(frontN, frontS);

  // 8. Soft radial contact shadow plane directly beneath magnet
  const shadowGeo = new THREE.PlaneGeometry(halfLength * 2.55, width * 1.9);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.006;
  group.add(shadowPlane);

  // 9. Interactive hover / drag indicator frame
  const hoverRingGeo = new THREE.RingGeometry(1.52, 1.66, 36);
  const hoverRingMat = new THREE.MeshBasicMaterial({
    color: 0x0284c7,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const hoverRing = new THREE.Mesh(hoverRingGeo, hoverRingMat);
  hoverRing.rotation.x = -Math.PI / 2;
  hoverRing.scale.set(1.05, 0.42, 1);
  hoverRing.position.y = 0.015;
  group.add(hoverRing);

  // 10. Repulsion shockwave ring (briefly expands when like poles bounce apart)
  const repelRingGeo = new THREE.RingGeometry(0.4, 0.55, 32);
  const repelRingMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const repelFlashRing = new THREE.Mesh(repelRingGeo, repelRingMat);
  repelFlashRing.rotation.x = -Math.PI / 2;
  repelFlashRing.position.y = 0.24;
  group.add(repelFlashRing);

  // Invisible slightly oversized proxy box for silky-smooth raycasting & dragging
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(halfLength * 2.15, height * 1.65, width * 1.45),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = height * 0.7;
  hitProxy.userData = { interactableType: 'magnet', magnetId: id };
  group.add(hitProxy);

  return {
    group,
    bodyGroup,
    hitProxy,
    hoverRing,
    repelFlashRing,
    halfLength,
    magnetId: id,
  };
}

/**
 * Builds a composite 6-part 3D Mini Lab Compass whose needle dynamically aligns to the local magnetic field.
 */
export function createLabCompass(
  textures: ProceduralTexturePack,
  isSoftwareGl: boolean,
): CompassRig {
  const group = new THREE.Group();

  // 1. Brushed brass outer casing
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc9a048,
    roughness: 0.26,
    metalness: 0.88,
  });
  const baseBody = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.16, 32), brassMat);
  baseBody.position.y = 0.08;
  baseBody.castShadow = true;
  baseBody.receiveShadow = true;
  group.add(baseBody);

  // 2. Bezel torus rim
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.045, 12, 32), brassMat);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.y = 0.165;
  group.add(bezel);

  // 3. Dial face
  const dialMat = new THREE.MeshStandardMaterial({
    map: textures.compassDial,
    roughness: 0.6,
    metalness: 0.05,
  });
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.51, 32), dialMat);
  dial.rotation.x = -Math.PI / 2;
  dial.position.y = 0.162;
  group.add(dial);

  // 4. Pivoting magnetic needle (Red North tip points along +X in local space)
  const needleGroup = new THREE.Group();
  needleGroup.position.y = 0.185;

  const northHalf = new THREE.Mesh(
    new THREE.ConeGeometry(0.055, 0.36, 4),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.25 }),
  );
  northHalf.rotation.z = -Math.PI / 2;
  northHalf.position.x = 0.18;

  const southHalf = new THREE.Mesh(
    new THREE.ConeGeometry(0.055, 0.36, 4),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.4 }),
  );
  southHalf.rotation.z = Math.PI / 2;
  southHalf.position.x = -0.18;

  const pivotCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.055, 0.04, 16),
    brassMat,
  );
  needleGroup.add(northHalf, southHalf, pivotCap);
  group.add(needleGroup);

  // 5. Glass crystal dome (lightweight standard transparent glass for mobile GPU efficiency)
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.12,
    metalness: 0.06,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  const crystal = new THREE.Mesh(new THREE.CircleGeometry(0.52, isSoftwareGl ? 16 : 24), glassMat);
  crystal.rotation.x = -Math.PI / 2;
  crystal.position.y = 0.21;
  crystal.renderOrder = 4;
  group.add(crystal);

  // 6. Soft radial contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 1.45),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.005;
  group.add(shadow);

  return { group, needleGroup };
}

/**
 * Builds metallic 3D iron filing slivers rendered via a single InstancedMesh draw call.
 * Uses a lighter grid on mobile devices while scaling each grain slightly larger for identical visual density.
 */
export function createIronFilingsSystem(isMobile = false): IronFilingsSystem {
  const cols = isMobile ? 18 : 24;
  const rows = isMobile ? 10 : 15;
  const count = cols * rows;

  // Tapered elongated iron grain sliver
  const geo = new THREE.OctahedronGeometry(0.08, 0);
  if (isMobile) {
    geo.scale(3.3, 0.44, 0.5);
  } else {
    geo.scale(2.8, 0.4, 0.44);
  }

  const mat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.34,
    metalness: 0.88,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const basePositions = new Float32Array(count * 2);
  const phases = new Float32Array(count);
  const currentAnglesY = new Float32Array(count);
  const currentTilts = new Float32Array(count);

  const color = new THREE.Color();
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Deterministic organic jitter so iron filings look natural
      const jitterX = (Math.sin(idx * 12.9898) * 43758.5453) % 1;
      const jitterZ = (Math.sin(idx * 78.233) * 19341.231) % 1;
      const x = -5.2 + (c / (cols - 1)) * 10.4 + jitterX * 0.22;
      const z = -3.1 + (r / (rows - 1)) * 6.2 + jitterZ * 0.22;

      basePositions[idx * 2] = x;
      basePositions[idx * 2 + 1] = z;
      phases[idx] = Math.abs(jitterX) * Math.PI * 2;
      currentAnglesY[idx] = 0;
      currentTilts[idx] = 0;

      // Subtle metallic charcoal tint variation per sliver
      const shade = 0.22 + Math.abs(jitterZ) * 0.18;
      color.setRGB(shade, shade * 1.05, shade * 1.15);
      mesh.setColorAt(idx, color);
      idx++;
    }
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  return {
    mesh,
    count,
    basePositions,
    phases,
    currentAnglesY,
    currentTilts,
  };
}

/**
 * Builds dynamic 3D magnetic flux streamline curves that arch out of North poles and follow B-field.
 */
export function createFieldLinesSystem(lineCount = 24, pointsPerLine = 42): FieldLinesSystem {
  const group = new THREE.Group();
  const lines: THREE.Line[] = [];

  const lineMat = new THREE.LineBasicMaterial({
    color: 0x0284c7,
    transparent: true,
    opacity: 0.72,
  });

  for (let i = 0; i < lineCount; i++) {
    const positions = new Float32Array(pointsPerLine * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const line = new THREE.Line(geo, lineMat);
    line.frustumCulled = false;
    group.add(line);
    lines.push(line);
  }

  return { group, lines, pointsPerLine };
}
