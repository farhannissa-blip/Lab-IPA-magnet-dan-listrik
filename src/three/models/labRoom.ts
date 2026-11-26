import * as THREE from 'three';

function createChalkboardTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Matte dark chalkboard green
  ctx.fillStyle = '#1e3a2f';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle chalk dust smudge
  const grad = ctx.createRadialGradient(256, 128, 20, 256, 128, 240);
  grad.addColorStop(0, 'rgba(255,255,255,0.05)');
  grad.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Title in chalk
  ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LABORATORIUM IPA · KELAS 5 SD', 256, 40);

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 54);
  ctx.lineTo(466, 54);
  ctx.stroke();

  // Left side: Magnet chalk diagram
  ctx.textAlign = 'left';
  ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#fca5a5';
  ctx.fillText('MAGNET:', 46, 86);
  ctx.fillStyle = 'rgba(241, 245, 249, 0.82)';
  ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('• U ↔ S : Tarik-menarik', 46, 110);
  ctx.fillText('• U ↔ U : Tolak-menolak', 46, 132);
  ctx.fillText('• S ↔ S : Tolak-menolak', 46, 154);

  // Simple chalk bar magnet sketch
  ctx.strokeStyle = 'rgba(252, 165, 165, 0.75)';
  ctx.strokeRect(52, 174, 56, 28);
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.75)';
  ctx.strokeRect(108, 174, 56, 28);
  ctx.fillStyle = '#fca5a5';
  ctx.fillText('U', 74, 193);
  ctx.fillStyle = '#93c5fd';
  ctx.fillText('S', 130, 193);

  // Vertical chalk divider
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.25)';
  ctx.beginPath();
  ctx.moveTo(256, 72);
  ctx.lineTo(256, 224);
  ctx.stroke();

  // Right side: Circuit chalk diagram
  ctx.fillStyle = '#fde68a';
  ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('LISTRIK:', 278, 86);
  ctx.fillStyle = 'rgba(241, 245, 249, 0.82)';
  ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('• Seri    : 1 jalur, redup', 278, 110);
  ctx.fillText('• Paralel : bercabang, terang', 278, 132);
  ctx.fillText('• Sakelar : buka/tutup arus', 278, 154);

  // Simple chalk circuit loop
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.72)';
  ctx.lineWidth = 2;
  ctx.strokeRect(284, 174, 150, 36);
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(332, 174, 6, 0, Math.PI * 2);
  ctx.arc(386, 174, 6, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createWallTileTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#253242';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle architectural laboratory ceramic wall tiles
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 3);
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Builds a lightweight, cozy indoor elementary science laboratory environment
 * around the central workbench (walls, floor, chalkboard, wall shelf with lab glassware,
 * and overhead enamel pendant lamps).
 */
export function createIndoorLabRoom(anisotropy: number): {
  group: THREE.Group;
  disposeTextures: () => void;
} {
  const group = new THREE.Group();
  group.name = 'IndoorLabRoom';

  const tileTex = createWallTileTexture(anisotropy);
  const chalkTex = createChalkboardTexture(anisotropy);

  // 1. Dark tiled lab floor beneath the workbench legs (y = -4.9)
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x1a222d,
    roughness: 0.78,
    metalness: 0.08,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 34), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -4.9;
  group.add(floor);

  // 2. Back laboratory wall & subtle side enclosure walls
  const upperWallMat = new THREE.MeshStandardMaterial({
    color: 0x222e3d,
    roughness: 0.86,
    metalness: 0.04,
  });
  const tiledWallMat = new THREE.MeshStandardMaterial({
    map: tileTex,
    roughness: 0.65,
    metalness: 0.08,
  });

  const backWallUpper = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), upperWallMat);
  backWallUpper.position.set(0, 6.2, -9.2);
  group.add(backWallUpper);

  const backWallLower = new THREE.Mesh(new THREE.PlaneGeometry(40, 6.2), tiledWallMat);
  backWallLower.position.set(0, -1.8, -9.16);
  group.add(backWallLower);

  // Wooden horizontal chair rail / dado molding along back wall
  const woodTrimMat = new THREE.MeshStandardMaterial({
    color: 0x7c5838,
    roughness: 0.6,
    metalness: 0.06,
  });
  const dadoRail = new THREE.Mesh(new THREE.BoxGeometry(40, 0.24, 0.16), woodTrimMat);
  dadoRail.position.set(0, 1.32, -9.1);
  group.add(dadoRail);

  // Soft side walls so rotating the camera stays inside an indoor room
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(26, 18), upperWallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-16.5, 3.5, 1);
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(26, 18), upperWallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(16.5, 3.5, 1);
  group.add(leftWall, rightWall);

  // 3. Classic Classroom Chalkboard on back wall
  const boardGroup = new THREE.Group();
  boardGroup.position.set(-2.2, 4.4, -9.05);

  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(7.6, 3.85, 0.14), woodTrimMat);
  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 3.45),
    new THREE.MeshStandardMaterial({
      map: chalkTex,
      roughness: 0.85,
      metalness: 0.02,
    }),
  );
  boardFace.position.z = 0.08;
  const chalkTray = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.12, 0.34), woodTrimMat);
  chalkTray.position.set(0, -1.88, 0.16);
  boardGroup.add(boardFrame, boardFace, chalkTray);
  group.add(boardGroup);

  // 4. Lab Wall Shelf on back-right with lightweight colored glass flasks
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(5.4, 3.6, -8.7);

  const shelfPlank = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 0.9), woodTrimMat);
  shelfGroup.add(shelfPlank);

  const bracketMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.7 });
  for (const bx of [-1.6, 1.6]) {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.72), bracketMat);
    br.position.set(bx, -0.35, -0.05);
    shelfGroup.add(br);
  }

  // Three simple low-poly lab flasks on the shelf
  const flaskGlassMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.15,
    transparent: true,
    opacity: 0.42,
  });

  // Erlenmeyer flask with teal liquid
  const erlenLiquid = new THREE.Mesh(
    new THREE.ConeGeometry(0.36, 0.48, 14),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.25, metalness: 0.05 }),
  );
  erlenLiquid.position.set(-1.1, 0.32, 0);
  const erlenBody = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.82, 14), flaskGlassMat);
  erlenBody.position.set(-1.1, 0.49, 0);
  const erlenNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.4, 12), flaskGlassMat);
  erlenNeck.position.set(-1.1, 0.95, 0);
  shelfGroup.add(erlenLiquid, erlenBody, erlenNeck);

  // Beaker with amber liquid
  const beakerLiquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.46, 14),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.05 }),
  );
  beakerLiquid.position.set(0.0, 0.31, 0);
  const beakerGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.82, 14), flaskGlassMat);
  beakerGlass.position.set(0.0, 0.49, 0);
  shelfGroup.add(beakerLiquid, beakerGlass);

  // Test tube rack with 3 colored tubes
  const rackBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.36), woodTrimMat);
  rackBase.position.set(1.2, 0.13, 0);
  const rackTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.36), woodTrimMat);
  rackTop.position.set(1.2, 0.56, 0);
  shelfGroup.add(rackBase, rackTop);
  const tubeColors = [0x10b981, 0xef4444, 0x3b82f6];
  tubeColors.forEach((col, i) => {
    const tx = 0.88 + i * 0.32;
    const liq = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.42, 10),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 }),
    );
    liq.position.set(tx, 0.42, 0);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.86, 10), flaskGlassMat);
    tube.position.set(tx, 0.62, 0);
    shelfGroup.add(liq, tube);
  });

  group.add(shelfGroup);

  // 5. Two Overhead Industrial Lab Pendant Lamps hanging above the workbench
  const shadeMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.38,
    metalness: 0.65,
    side: THREE.DoubleSide,
  });
  const warmBulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
  const cordMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });

  for (const lx of [-3.4, 3.4]) {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 7.8, -0.4);

    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.5, 8), cordMat);
    cord.position.y = 2.4;
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.62, 18, 1, true), shadeMat);
    shade.position.y = 0.0;
    const innerBulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), warmBulbMat);
    innerBulb.position.y = -0.14;

    lamp.add(cord, shade, innerBulb);
    group.add(lamp);
  }

  return {
    group,
    disposeTextures: () => {
      tileTex.dispose();
      chalkTex.dispose();
    },
  };
}
