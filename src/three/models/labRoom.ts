import * as THREE from 'three';

function createChalkboardTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Classic matte green school chalkboard
  ctx.fillStyle = '#1f4434';
  ctx.fillRect(0, 0, 512, 256);

  const grad = ctx.createRadialGradient(256, 128, 20, 256, 128, 250);
  grad.addColorStop(0, 'rgba(255,255,255,0.06)');
  grad.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
  ctx.font = '700 21px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LABORATORIUM FISIKA SEKOLAH', 256, 38);

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(42, 52);
  ctx.lineTo(470, 52);
  ctx.stroke();

  // Left: Magnet notes
  ctx.textAlign = 'left';
  ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#fca5a5';
  ctx.fillText('TOPIK A · MAGNET', 44, 84);
  ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
  ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('• U ↔ S : Tarik-menarik', 44, 108);
  ctx.fillText('• U ↔ U : Tolak-menolak', 44, 130);
  ctx.fillText('• S ↔ S : Tolak-menolak', 44, 152);

  ctx.strokeStyle = 'rgba(252, 165, 165, 0.85)';
  ctx.strokeRect(50, 174, 56, 28);
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.85)';
  ctx.strokeRect(106, 174, 56, 28);
  ctx.fillStyle = '#fca5a5';
  ctx.fillText('U', 72, 193);
  ctx.fillStyle = '#93c5fd';
  ctx.fillText('S', 128, 193);

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.28)';
  ctx.beginPath();
  ctx.moveTo(256, 70);
  ctx.lineTo(256, 226);
  ctx.stroke();

  // Right: Electricity notes
  ctx.fillStyle = '#fde68a';
  ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('TOPIK B · LISTRIK', 276, 84);
  ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
  ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('• Seri    : 1 jalur, redup', 276, 108);
  ctx.fillText('• Paralel : bercabang, terang', 276, 130);
  ctx.fillText('• Sakelar : buka/tutup arus', 276, 152);

  ctx.strokeStyle = 'rgba(253, 230, 138, 0.82)';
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

function createDarkBrownFloorTileTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Large dark-brown square tiles (subtle alternating walnut & espresso tones)
  const tileA = '#523624';
  const tileB = '#3f281a';

  ctx.fillStyle = tileA;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = tileB;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillRect(128, 128, 128, 128);

  // Subtle tile inner sheen highlight for large-format ceramic look
  const quads: Array<[number, number]> = [
    [0, 0],
    [128, 0],
    [0, 128],
    [128, 128],
  ];
  for (const [qx, qy] of quads) {
    const grad = ctx.createLinearGradient(qx, qy, qx + 128, qy + 128);
    grad.addColorStop(0, 'rgba(255, 228, 196, 0.08)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.12)');
    ctx.fillStyle = grad;
    ctx.fillRect(qx + 4, qy + 4, 120, 120);
  }

  // Crisp dark grout grid separating the large squares
  ctx.strokeStyle = '#28180f';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 122, 122);
  ctx.strokeRect(131, 3, 122, 122);
  ctx.strokeRect(3, 131, 122, 122);
  ctx.strokeRect(131, 131, 122, 122);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  // Keep large-format square tiles (~2.4m each) across the extended 36x44 floor
  tex.repeat.set(7.5, 9.5);
  tex.anisotropy = anisotropy;
  return tex;
}

function createWallTileTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Warm light-brown laboratory ceramic dado tiles
  ctx.fillStyle = '#c8aa89';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(138, 102, 68, 0.36)';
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
  tex.repeat.set(10, 3);
  tex.anisotropy = anisotropy;
  return tex;
}

function createNaturalWoodTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Warm natural teak/oak wood base
  const baseGrad = ctx.createLinearGradient(0, 0, 256, 0);
  baseGrad.addColorStop(0, '#a66e3d');
  baseGrad.addColorStop(0.5, '#bd834d');
  baseGrad.addColorStop(1, '#9f6737');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Organic wood grain streaks
  for (let i = 0; i < 42; i++) {
    const x = (i * 256) / 42;
    const isDark = i % 3 === 0;
    ctx.strokeStyle = isDark ? 'rgba(92, 54, 24, 0.24)' : 'rgba(235, 194, 145, 0.16)';
    ctx.lineWidth = isDark ? 2.2 : 1.4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(
      x + Math.sin(i) * 5,
      85,
      x - Math.cos(i) * 5,
      170,
      x + Math.sin(i * 1.3) * 3,
      256,
    );
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function createWindowSkyTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Bright cheerful daytime sky & soft schoolyard trees silhouette at bottom
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#7cc4fa');
  sky.addColorStop(0.58, '#bae6fd');
  sky.addColorStop(0.84, '#e0f2fe');
  sky.addColorStop(1, '#dcfce7');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 256);

  // Soft sunlit clouds
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(62, 66, 26, 0, Math.PI * 2);
  ctx.arc(90, 62, 32, 0, Math.PI * 2);
  ctx.arc(122, 68, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(180, 96, 20, 0, Math.PI * 2);
  ctx.arc(204, 92, 26, 0, Math.PI * 2);
  ctx.fill();

  // Distant green schoolyard trees along bottom edge
  ctx.fillStyle = '#86efac';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(20 + i * 44, 246, 30 + (i % 2) * 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#4ade80';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(42 + i * 48, 254, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle diagonal window glass glare
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(80, 0);
  ctx.lineTo(0, 140);
  ctx.lineTo(0, 70);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

type PosterKind = 'magnet' | 'circuit' | 'optics' | 'newton' | 'measure';

function createPhysicsPosterTexture(kind: PosterKind, anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 340;
  const ctx = canvas.getContext('2d')!;

  // Clean poster paper backdrop
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 340);

  const headerColors: Record<PosterKind, string> = {
    magnet: '#0284c7',
    circuit: '#d97706',
    optics: '#7c3aed',
    newton: '#059669',
    measure: '#dc2626',
  };
  const titles: Record<PosterKind, [string, string]> = {
    magnet: ['MEDAN MAGNET', 'Sifat & Kutub Magnet'],
    circuit: ['LISTRIK DINAMIS', 'Rangkaian Seri & Paralel'],
    optics: ['CAHAYA & OPTIK', 'Dispersi Prisma & Lensa'],
    newton: ['GAYA & GERAK', 'Hukum Newton & Bandul'],
    measure: ['BESARAN FISIKA', 'Alat Ukur Laboratorium'],
  };

  // Header band
  ctx.fillStyle = headerColors[kind];
  ctx.fillRect(0, 0, 256, 68);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(titles[kind][0], 128, 32);
  ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText(titles[kind][1], 128, 52);

  // Subtle diagram panel
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(18, 84, 220, 152);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 84, 220, 152);

  if (kind === 'magnet') {
    // Field curves
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2;
    for (const ry of [24, 42, 60]) {
      ctx.beginPath();
      ctx.ellipse(128, 160, 74, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Red/Blue bar magnet
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(68, 146, 60, 28);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(128, 146, 60, 28);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('U', 98, 166);
    ctx.fillText('S', 158, 166);
  } else if (kind === 'circuit') {
    // Series & parallel schematic
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.strokeRect(42, 106, 72, 46);
    ctx.strokeRect(142, 106, 72, 46);
    ctx.beginPath();
    ctx.moveTo(142, 129);
    ctx.lineTo(214, 129);
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    for (const [cx, cy] of [
      [66, 106],
      [92, 106],
      [178, 106],
      [178, 129],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#334155';
    ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('SERI', 78, 174);
    ctx.fillText('PARALEL', 178, 174);
    ctx.fillStyle = '#0284c7';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('V = I × R', 128, 212);
  } else if (kind === 'optics') {
    // Rainbow spectrum out of glass prism
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(28, 176);
    ctx.lineTo(106, 152);
    ctx.stroke();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, 176);
    ctx.lineTo(106, 152);
    ctx.stroke();

    const rainbow = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6'];
    rainbow.forEach((col, i) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(142, 148 + i * 2);
      ctx.lineTo(226, 126 + i * 14);
      ctx.stroke();
    });

    ctx.fillStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(128, 108);
    ctx.lineTo(168, 198);
    ctx.lineTo(88, 198);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'newton') {
    // Newton's cradle + F = m * a
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(64, 106);
    ctx.lineTo(192, 106);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const bx = 84 + i * 22;
      const swing = i === 0 ? -18 : 0;
      const by = i === 0 ? 168 : 176;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx, 106);
      ctx.lineTo(bx + swing, by);
      ctx.stroke();
      ctx.fillStyle = '#059669';
      ctx.beginPath();
      ctx.arc(bx + swing, by, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('F = m × a', 128, 222);
  } else {
    // Balance scale + ruler + thermometer
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(128, 212);
    ctx.lineTo(128, 118);
    ctx.moveTo(74, 132);
    ctx.lineTo(182, 132);
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(58, 168, 32, 8);
    ctx.fillRect(166, 168, 32, 8);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(74, 132);
    ctx.lineTo(64, 168);
    ctx.moveTo(74, 132);
    ctx.lineTo(84, 168);
    ctx.moveTo(182, 132);
    ctx.lineTo(172, 168);
    ctx.moveTo(182, 132);
    ctx.lineTo(192, 168);
    ctx.stroke();
  }

  // Footer caption lines
  ctx.fillStyle = '#334155';
  ctx.textAlign = 'left';
  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  const notes: Record<PosterKind, string[]> = {
    magnet: ['• Kutub tak senama tarik-menarik', '• Kutub senama tolak-menolak', '• Besi & baja bersifat magnetis'],
    circuit: ['• Seri: 1 jalur, nyala lebih redup', '• Paralel: bercabang, nyala terang', '• Sakelar memutus/menyambung'],
    optics: ['• Cahaya merambat lurus', '• Prisma mengurai warna pelangi', '• Lensa memfokuskan berkas'],
    newton: ['• Gaya mengubah gerak benda', '• Energi kekal saat tumbukan', '• Bandul berayun periodik'],
    measure: ['• Massa (kg) : Neraca lengan', '• Arus (A)   : Amperemeter', '• Suhu (°C)  : Termometer'],
  };
  notes[kind].forEach((line, idx) => {
    ctx.fillText(line, 24, 266 + idx * 22);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createClockTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(ang) * 46, 64 + Math.sin(ang) * 46);
    ctx.lineTo(64 + Math.cos(ang) * 54, 64 + Math.sin(ang) * 54);
    ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
    ctx.stroke();
  }
  // Clock hands (10:10)
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(44, 48);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(88, 42);
  ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(64, 64, 4, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createMeterDialTexture(label: 'V' | 'A', anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(64, 92, 48, Math.PI * 1.18, Math.PI * 1.82);
  ctx.stroke();

  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 94);
  ctx.lineTo(label === 'V' ? 86 : 50, 50);
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 64, 112);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createDoorSignTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LAB FISIKA', 128, 41);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

// ==================== COMPOSITE PHYSICS APPARATUS BUILDERS ====================

function buildWindowUnit(
  width: number,
  height: number,
  frameMat: THREE.Material,
  skyMat: THREE.Material,
): THREE.Group {
  const win = new THREE.Group();
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.24, height - 0.24), skyMat);
  pane.position.z = 0.04;
  win.add(pane);

  // Outer perimeter frame
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(width, 0.16, 0.18), frameMat);
  topBar.position.y = height / 2 - 0.08;
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.18, 0.18, 0.28), frameMat);
  botBar.position.set(0, -height / 2 + 0.08, 0.06);
  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, height, 0.18), frameMat);
  leftBar.position.x = -width / 2 + 0.08;
  const rightBar = leftBar.clone();
  rightBar.position.x = width / 2 - 0.08;

  // Center mullions
  const midV = new THREE.Mesh(new THREE.BoxGeometry(0.1, height - 0.2, 0.12), frameMat);
  midV.position.z = 0.06;
  const midH = new THREE.Mesh(new THREE.BoxGeometry(width - 0.2, 0.1, 0.12), frameMat);
  midH.position.set(0, height * 0.14, 0.06);

  win.add(topBar, botBar, leftBar, rightBar, midV, midH);
  return win;
}

function buildSchoolDoor(
  doorWoodMat: THREE.Material,
  frameMat: THREE.Material,
  metalMat: THREE.Material,
  brassMat: THREE.Material,
  glassMat: THREE.Material,
  signTex: THREE.CanvasTexture,
): THREE.Group {
  const g = new THREE.Group();
  const doorW = 3.1;
  const doorH = 7.4;

  // Outer casing frame (bottom sits at y = 0)
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.22, doorH + 1.2, 0.24), frameMat);
  jambL.position.set(-doorW / 2 - 0.1, (doorH + 1.2) / 2, 0.08);
  const jambR = jambL.clone();
  jambR.position.x = doorW / 2 + 0.1;
  const header = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.42, 0.22, 0.24), frameMat);
  header.position.set(0, doorH + 1.2, 0.08);
  const transomBar = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.1, 0.16, 0.22), frameMat);
  transomBar.position.set(0, doorH, 0.08);
  g.add(jambL, jambR, header, transomBar);

  // Transom glass above door
  const transomGlass = new THREE.Mesh(new THREE.PlaneGeometry(doorW - 0.12, 1.0), glassMat);
  transomGlass.position.set(0, doorH + 0.6, 0.08);
  g.add(transomGlass);

  // Main wooden door leaf
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.08, doorH - 0.06, 0.14), doorWoodMat);
  leaf.position.set(0, doorH / 2, 0.06);
  g.add(leaf);

  // Observation window in upper door leaf
  const obsFrame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.05, 0.18), frameMat);
  obsFrame.position.set(0, 5.2, 0.08);
  const obsPane = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.82), glassMat);
  obsPane.position.set(0, 5.2, 0.18);
  g.add(obsFrame, obsPane);

  // Stainless steel kickplate at bottom of door
  const kick = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.22, 0.65, 0.04), metalMat);
  kick.position.set(0, 0.36, 0.14);
  g.add(kick);

  // Brass lever handle
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.04), brassMat);
  plate.position.set(-doorW / 2 + 0.34, 3.3, 0.15);
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.12), brassMat);
  lever.position.set(-doorW / 2 + 0.48, 3.35, 0.22);
  g.add(plate, lever);

  // "LAB FISIKA" plaque mounted above the door header
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.6),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4, metalness: 0.1 }),
  );
  sign.position.set(0, doorH + 1.75, 0.1);
  g.add(sign);

  return g;
}

function buildPosterFrame(
  tex: THREE.CanvasTexture,
  w: number,
  h: number,
  frameMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.08), frameMat);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.02 }),
  );
  face.position.z = 0.045;
  g.add(frame, face);
  return g;
}

function buildBalanceScale(brassMat: THREE.Material, darkMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.56), darkMat);
  base.position.y = 0.07;
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 1.15, 10), brassMat);
  pillar.position.y = 0.68;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 0.06), brassMat);
  beam.position.y = 1.24;
  g.add(base, pillar, beam);

  for (const sx of [-0.66, 0.66]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 6), brassMat);
    rod.position.set(sx, 0.92, 0);
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.05, 12), brassMat);
    pan.position.set(sx, 0.6, 0);
    g.add(rod, pan);
  }
  return g;
}

function buildNewtonsCradle(metalMat: THREE.Material, woodMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.62), woodMat);
  base.position.y = 0.06;
  g.add(base);

  const postGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.96, 8);
  for (const [px, pz] of [
    [-0.56, -0.22],
    [0.56, -0.22],
    [-0.56, 0.22],
    [0.56, 0.22],
  ]) {
    const p = new THREE.Mesh(postGeo, metalMat);
    p.position.set(px, 0.58, pz);
    g.add(p);
  }
  const railGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.16, 8);
  railGeo.rotateZ(Math.PI / 2);
  for (const rz of [-0.22, 0.22]) {
    const r = new THREE.Mesh(railGeo, metalMat);
    r.position.set(0, 1.05, rz);
    g.add(r);
  }

  const ballGeo = new THREE.SphereGeometry(0.11, 12, 10);
  for (let i = 0; i < 5; i++) {
    const bx = -0.44 + i * 0.22;
    const ball = new THREE.Mesh(ballGeo, metalMat);
    ball.position.set(bx, 0.42, 0);
    g.add(ball);
  }
  return g;
}

function buildMicroscope(whiteMat: THREE.Material, darkMat: THREE.Material, metalMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.88), darkMat);
  base.position.y = 0.07;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.22), whiteMat);
  arm.position.set(0, 0.6, -0.26);
  arm.rotation.x = 0.18;
  const stage = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.56), darkMat);
  stage.position.set(0, 0.54, 0.04);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.62, 12), whiteMat);
  tube.position.set(0, 1.02, 0.06);
  tube.rotation.x = -0.32;
  const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 10), metalMat);
  eye.position.set(0, 1.32, 0.16);
  eye.rotation.x = -0.32;
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.22, 10), metalMat);
  lens.position.set(0, 0.72, 0.04);
  g.add(base, arm, stage, tube, eye, lens);
  return g;
}

function buildBenchMeter(
  dialTex: THREE.CanvasTexture,
  caseMat: THREE.Material,
  accentMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.68, 0.56), caseMat);
  body.position.y = 0.34;
  const dial = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.44),
    new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.45 }),
  );
  dial.position.set(0, 0.42, 0.285);
  const knob1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), accentMat);
  knob1.rotation.x = Math.PI / 2;
  knob1.position.set(-0.2, 0.12, 0.3);
  const knob2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 }),
  );
  knob2.rotation.x = Math.PI / 2;
  knob2.position.set(0.2, 0.12, 0.3);
  g.add(body, dial, knob1, knob2);
  return g;
}

function buildPendulumStand(metalMat: THREE.Material, darkMat: THREE.Material, brassMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.58), darkMat);
  base.position.y = 0.05;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.65, 8), metalMat);
  rod.position.set(-0.24, 0.88, 0);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.62, 8), metalMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(0.04, 1.62, 0);
  const string = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.92, 6), metalMat);
  string.position.set(0.28, 1.15, 0);
  const bob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), brassMat);
  bob.position.set(0.28, 0.66, 0);
  g.add(base, rod, arm, string, bob);
  return g;
}

function buildOpticalPrismBench(
  darkMat: THREE.Material,
  glassMat: THREE.Material,
  metalMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const rail = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.32), darkMat);
  rail.position.y = 0.045;
  // Triangular glass prism on center pedestal
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.28, 10), metalMat);
  ped.position.set(0, 0.22, 0);
  const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.38, 3), glassMat);
  prism.position.set(0, 0.54, 0);
  // Convex lens stand beside it
  const lensStand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.4, 8), metalMat);
  lensStand.position.set(-0.5, 0.26, 0);
  const lensRim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 18), darkMat);
  lensRim.position.set(-0.5, 0.62, 0);
  lensRim.rotation.y = Math.PI / 2;
  const lensGlass = new THREE.Mesh(new THREE.CircleGeometry(0.19, 14), glassMat);
  lensGlass.position.set(-0.5, 0.62, 0);
  lensGlass.rotation.y = Math.PI / 2;
  g.add(rail, ped, prism, lensStand, lensRim, lensGlass);
  return g;
}

function buildTuningForkBox(woodMat: THREE.Material, metalMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.32, 0.44), woodMat);
  box.position.y = 0.16;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.22, 8), metalMat);
  stem.position.y = 0.42;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.045, 0.045), metalMat);
  bridge.position.y = 0.54;
  const prongL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.46, 0.045), metalMat);
  prongL.position.set(-0.11, 0.78, 0);
  const prongR = prongL.clone();
  prongR.position.x = 0.11;
  g.add(box, stem, bridge, prongL, prongR);
  return g;
}

function buildLabCabinetCounter(
  length: number,
  depth: number,
  height: number,
  bodyMat: THREE.Material,
  topMat: THREE.Material,
  handleMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(length, height - 0.16, depth - 0.12), bodyMat);
  body.position.y = (height - 0.16) / 2;
  const top = new THREE.Mesh(new THREE.BoxGeometry(length + 0.12, 0.16, depth), topMat);
  top.position.y = height - 0.08;
  g.add(body, top);

  // Neatly spaced cabinet door handles
  const doors = Math.max(2, Math.round(length / 2.2));
  const step = length / doors;
  const handleGeo = new THREE.BoxGeometry(0.06, 0.36, 0.08);
  for (let i = 0; i < doors; i++) {
    const hx = -length / 2 + step * (i + 0.5);
    const h = new THREE.Mesh(handleGeo, handleMat);
    h.position.set(hx, height * 0.58, depth / 2 - 0.02);
    g.add(h);
  }
  return g;
}

/**
 * Builds a bright, detailed, lightweight 3D School Physics Laboratory room around the workbench:
 * - Bright indoor lighting & white ceiling with LED fluorescent panels
 * - 3 sunlit classroom windows + 1 detailed school laboratory door ("LAB FISIKA")
 * - 5 framed Indonesian Physics educational posters + green classroom chalkboard + wall clock
 * - Neatly arranged wooden lab counters & shelves stocked with 3D physics instruments
 */
export function createIndoorLabRoom(anisotropy: number): {
  group: THREE.Group;
  disposeTextures: () => void;
} {
  const group = new THREE.Group();
  group.name = 'IndoorPhysicsLabRoom';

  // Generate procedural textures
  const floorTex = createDarkBrownFloorTileTexture(anisotropy);
  const tileTex = createWallTileTexture(anisotropy);
  const woodFrameTex = createNaturalWoodTexture(anisotropy);
  const chalkTex = createChalkboardTexture(anisotropy);
  const skyTex = createWindowSkyTexture(anisotropy);
  const clockTex = createClockTexture(anisotropy);
  const signTex = createDoorSignTexture(anisotropy);
  const voltTex = createMeterDialTexture('V', anisotropy);
  const ampTex = createMeterDialTexture('A', anisotropy);

  const posterMagnetTex = createPhysicsPosterTexture('magnet', anisotropy);
  const posterCircuitTex = createPhysicsPosterTexture('circuit', anisotropy);
  const posterOpticsTex = createPhysicsPosterTexture('optics', anisotropy);
  const posterNewtonTex = createPhysicsPosterTexture('newton', anisotropy);
  const posterMeasureTex = createPhysicsPosterTexture('measure', anisotropy);

  const allTextures = [
    floorTex,
    tileTex,
    woodFrameTex,
    chalkTex,
    skyTex,
    clockTex,
    signTex,
    voltTex,
    ampTex,
    posterMagnetTex,
    posterCircuitTex,
    posterOpticsTex,
    posterNewtonTex,
    posterMeasureTex,
  ];

  // Shared lightweight PBR materials
  const floorY = -4.9;
  const ceilY = 11.2;

  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.46,
    metalness: 0.06,
  });
  const upperWallMat = new THREE.MeshStandardMaterial({
    color: 0xd9bfa3, // Warm bright light-brown walls (coklat muda)
    roughness: 0.85,
    metalness: 0.02,
  });
  const tiledWallMat = new THREE.MeshStandardMaterial({
    map: tileTex,
    roughness: 0.55,
    metalness: 0.05,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0xfbf8f3,
    roughness: 0.9,
    metalness: 0.0,
    side: THREE.FrontSide, // Facing downward so top-down camera above ceiling sees straight through!
  });
  const woodOakMat = new THREE.MeshStandardMaterial({
    color: 0xb68652,
    roughness: 0.58,
    metalness: 0.04,
  });
  const woodDarkMat = new THREE.MeshStandardMaterial({
    color: 0x7c5332,
    roughness: 0.62,
    metalness: 0.05,
  });
  const cabinetBodyMat = new THREE.MeshStandardMaterial({
    color: 0xd9c2a3,
    roughness: 0.62,
    metalness: 0.04,
  });
  const counterTopMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.1,
  });
  const windowWoodMat = new THREE.MeshStandardMaterial({
    map: woodFrameTex,
    roughness: 0.54,
    metalness: 0.04,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.38,
    metalness: 0.72,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdce4ee,
    roughness: 0.22,
    metalness: 0.88,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a442,
    roughness: 0.28,
    metalness: 0.86,
  });
  const whiteLabMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.36,
    metalness: 0.08,
  });
  const redAccentMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.4,
    metalness: 0.1,
  });
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex });
  const flaskGlassMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.14,
    metalness: 0.1,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });
  const doorGlassMat = new THREE.MeshBasicMaterial({
    color: 0xcbe4f9,
  });

  // 1. Floor & Ceiling (extended forward so full zoom-out stays seamlessly inside the lab)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 44), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, floorY, 11);
  group.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(36, 44), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, ceilY, 11);
  group.add(ceiling);

  // Recessed LED Fluorescent School Ceiling Light Panels (FrontSide facing down so high zoom-out never clips)
  const ledPanelMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.FrontSide });
  const ledHousingMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.35,
    metalness: 0.5,
    side: THREE.FrontSide,
  });
  for (const lx of [-7.2, 0, 7.2]) {
    for (const lz of [-5.2, 4.8]) {
      const fixture = new THREE.Group();
      fixture.position.set(lx, ceilY - 0.04, lz);
      const housing = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.84), ledHousingMat);
      housing.rotation.x = Math.PI / 2;
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.15, 0.64), ledPanelMat);
      glow.rotation.x = Math.PI / 2;
      glow.position.y = -0.02;
      fixture.add(housing, glow);
      group.add(fixture);
    }
  }

  // 2. Room Walls (Back z=-9.6, Left x=-15.2, Right x=+15.2) with Dado Tiles & Wood Molding
  const backWallUpper = new THREE.Mesh(new THREE.PlaneGeometry(31, 10.8), upperWallMat);
  backWallUpper.position.set(0, 6.0, -9.6);
  const backWallLower = new THREE.Mesh(new THREE.PlaneGeometry(31, 5.8), tiledWallMat);
  backWallLower.position.set(0, floorY + 2.9, -9.57);
  const backDado = new THREE.Mesh(new THREE.BoxGeometry(31, 0.22, 0.14), woodOakMat);
  backDado.position.set(0, floorY + 5.8, -9.52);
  group.add(backWallUpper, backWallLower, backDado);

  // Left Wall (x = -15.2, extended forward to z = +30.4 for wide zoom-out)
  const leftWallUpper = new THREE.Mesh(new THREE.PlaneGeometry(40, 10.8), upperWallMat);
  leftWallUpper.rotation.y = Math.PI / 2;
  leftWallUpper.position.set(-15.2, 6.0, 10.4);
  const leftWallLower = new THREE.Mesh(new THREE.PlaneGeometry(40, 5.8), tiledWallMat);
  leftWallLower.rotation.y = Math.PI / 2;
  leftWallLower.position.set(-15.17, floorY + 2.9, 10.4);
  const leftDado = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 40), woodOakMat);
  leftDado.position.set(-15.12, floorY + 5.8, 10.4);
  group.add(leftWallUpper, leftWallLower, leftDado);

  // Right Wall (x = +15.2, extended forward to z = +30.4 for wide zoom-out)
  const rightWallUpper = new THREE.Mesh(new THREE.PlaneGeometry(40, 10.8), upperWallMat);
  rightWallUpper.rotation.y = -Math.PI / 2;
  rightWallUpper.position.set(15.2, 6.0, 10.4);
  const rightWallLower = new THREE.Mesh(new THREE.PlaneGeometry(40, 5.8), tiledWallMat);
  rightWallLower.rotation.y = -Math.PI / 2;
  rightWallLower.position.set(15.17, floorY + 2.9, 10.4);
  const rightDado = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 40), woodOakMat);
  rightDado.position.set(15.12, floorY + 5.8, 10.4);
  group.add(rightWallUpper, rightWallLower, rightDado);

  // 3. MULTIPLE SUNLIT SCHOOL WINDOWS with natural wood frames (1 Back-Left + 3 Left Wall)
  const backWindow = buildWindowUnit(4.4, 4.6, windowWoodMat, skyMat);
  backWindow.position.set(-10.8, 4.9, -9.52);
  group.add(backWindow);

  for (const wz of [-5.2, 0.2, 5.6]) {
    const sideWin = buildWindowUnit(4.3, 4.8, windowWoodMat, skyMat);
    sideWin.rotation.y = Math.PI / 2;
    sideWin.position.set(-15.12, 4.9, wz);
    group.add(sideWin);
  }

  // 4. ONE SCHOOL LABORATORY DOOR ("LAB FISIKA") on Back-Right Wall (visible in main view!)
  const schoolDoor = buildSchoolDoor(
    woodOakMat,
    woodDarkMat,
    chromeMat,
    brassMat,
    doorGlassMat,
    signTex,
  );
  schoolDoor.position.set(11.4, floorY, -9.52);
  group.add(schoolDoor);

  // 5. CLASSIC GREEN CHALKBOARD on Back-Center-Left Wall
  const boardGroup = new THREE.Group();
  boardGroup.position.set(-3.1, 4.8, -9.46);
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.9, 0.14), woodOakMat);
  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 3.5),
    new THREE.MeshStandardMaterial({ map: chalkTex, roughness: 0.85, metalness: 0.02 }),
  );
  boardFace.position.z = 0.08;
  const chalkTray = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.12, 0.34), woodOakMat);
  chalkTray.position.set(0, -1.9, 0.16);
  boardGroup.add(boardFrame, boardFace, chalkTray);
  group.add(boardGroup);

  // School Wall Clock centered above chalkboard / poster zone
  const clockFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.12, 20), darkMetalMat);
  clockFrame.rotation.x = Math.PI / 2;
  clockFrame.position.set(2.4, 8.2, -9.48);
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.64, 20),
    new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.4 }),
  );
  clockFace.position.set(2.4, 8.2, -9.41);
  group.add(clockFrame, clockFace);

  // 6. EDUCATIONAL PHYSICS POSTERS (5 framed posters neatly displayed around the lab)
  // Back wall posters (right of chalkboard, left of door)
  const poster1 = buildPosterFrame(posterMagnetTex, 2.55, 3.35, woodDarkMat);
  poster1.position.set(2.85, 5.15, -9.48);
  const poster2 = buildPosterFrame(posterCircuitTex, 2.55, 3.35, woodDarkMat);
  poster2.position.set(6.05, 5.15, -9.48);
  group.add(poster1, poster2);

  // Right wall posters (above physics apparatus cabinets)
  const poster3 = buildPosterFrame(posterNewtonTex, 2.6, 3.4, woodDarkMat);
  poster3.rotation.y = -Math.PI / 2;
  poster3.position.set(15.08, 5.3, -4.6);

  const poster4 = buildPosterFrame(posterOpticsTex, 2.6, 3.4, woodDarkMat);
  poster4.rotation.y = -Math.PI / 2;
  poster4.position.set(15.08, 5.3, -0.4);

  const poster5 = buildPosterFrame(posterMeasureTex, 2.6, 3.4, woodDarkMat);
  poster5.rotation.y = -Math.PI / 2;
  poster5.position.set(15.08, 5.3, 3.8);
  group.add(poster3, poster4, poster5);

  // 7. NEATLY LINED-UP PHYSICS LAB COUNTERS, SHELVES & APPARATUS AROUND THE ROOM
  const counterH = 4.4; // Countertop sits cleanly at y = -0.5
  const counterTopY = floorY + counterH;

  // 7A. Back Wall Counter (runs neatly under chalkboard & posters, stopping cleanly left of door)
  const backCounter = buildLabCabinetCounter(16.6, 1.9, counterH, cabinetBodyMat, counterTopMat, chromeMat);
  backCounter.position.set(-0.2, floorY, -8.55);
  group.add(backCounter);

  // Apparatus lined up neatly along Back Wall Counter (all visible in main view!)
  const backBalance = buildBalanceScale(brassMat, darkMetalMat);
  backBalance.position.set(-6.8, counterTopY, -8.5);
  group.add(backBalance);

  const backMicroscope = buildMicroscope(whiteLabMat, darkMetalMat, chromeMat);
  backMicroscope.position.set(-4.6, counterTopY, -8.5);
  backMicroscope.rotation.y = 0.25;
  group.add(backMicroscope);

  const backCradle = buildNewtonsCradle(chromeMat, woodDarkMat);
  backCradle.position.set(-2.3, counterTopY, -8.5);
  group.add(backCradle);

  const backPrism = buildOpticalPrismBench(darkMetalMat, flaskGlassMat, chromeMat);
  backPrism.position.set(0.2, counterTopY, -8.5);
  group.add(backPrism);

  const backVoltmeter = buildBenchMeter(voltTex, darkMetalMat, redAccentMat);
  backVoltmeter.position.set(2.4, counterTopY, -8.5);
  group.add(backVoltmeter);

  const backAmmeter = buildBenchMeter(ampTex, darkMetalMat, redAccentMat);
  backAmmeter.position.set(3.6, counterTopY, -8.5);
  group.add(backAmmeter);

  const backPendulum = buildPendulumStand(chromeMat, darkMetalMat, brassMat);
  backPendulum.position.set(5.4, counterTopY, -8.5);
  group.add(backPendulum);

  const backTuningFork = buildTuningForkBox(woodOakMat, chromeMat);
  backTuningFork.position.set(7.0, counterTopY, -8.5);
  group.add(backTuningFork);

  // 7B. Back Wall Upper Glassware Shelf (between posters & counter, neatly displaying flasks)
  const backShelf = new THREE.Group();
  backShelf.position.set(4.45, 2.35, -9.02);
  const shelfPlank = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.14, 0.82), woodOakMat);
  backShelf.add(shelfPlank);
  for (const bx of [-2.2, 0, 2.2]) {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.65), darkMetalMat);
    br.position.set(bx, -0.28, -0.04);
    backShelf.add(br);
  }

  // Neat row of flasks, beakers & test tube rack on back shelf
  const flaskSpecs: Array<{ x: number; col: number; kind: 'erlen' | 'beaker' }> = [
    { x: -2.1, col: 0x0ea5e9, kind: 'erlen' },
    { x: -1.1, col: 0x10b981, kind: 'erlen' },
    { x: -0.1, col: 0xf59e0b, kind: 'beaker' },
    { x: 0.85, col: 0x6366f1, kind: 'beaker' },
  ];
  for (const f of flaskSpecs) {
    const liqMat = new THREE.MeshStandardMaterial({ color: f.col, roughness: 0.28 });
    if (f.kind === 'erlen') {
      const liq = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.44, 12), liqMat);
      liq.position.set(f.x, 0.29, 0);
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.78, 12), flaskGlassMat);
      body.position.set(f.x, 0.46, 0);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.36, 10), flaskGlassMat);
      neck.position.set(f.x, 0.9, 0);
      backShelf.add(liq, body, neck);
    } else {
      const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.42, 12), liqMat);
      liq.position.set(f.x, 0.28, 0);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.76, 12), flaskGlassMat);
      glass.position.set(f.x, 0.45, 0);
      backShelf.add(liq, glass);
    }
  }

  // Neat Test Tube Rack on right end of shelf
  const rackBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.34), woodDarkMat);
  rackBase.position.set(2.05, 0.11, 0);
  const rackTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 0.34), woodDarkMat);
  rackTop.position.set(2.05, 0.52, 0);
  backShelf.add(rackBase, rackTop);
  [0xef4444, 0x0ea5e9, 0x22c55e].forEach((col, i) => {
    const tx = 1.72 + i * 0.33;
    const liq = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.38, 8),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 }),
    );
    liq.position.set(tx, 0.38, 0);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.8, 8), flaskGlassMat);
    tube.position.set(tx, 0.56, 0);
    backShelf.add(liq, tube);
  });
  group.add(backShelf);

  // 7C. Right Wall Physics Equipment Counter (neatly lined up under the 3 right-wall posters)
  const rightCounter = buildLabCabinetCounter(14.5, 1.9, counterH, cabinetBodyMat, counterTopMat, chromeMat);
  rightCounter.rotation.y = -Math.PI / 2;
  rightCounter.position.set(14.15, floorY, -0.4);
  group.add(rightCounter);

  const rightEquipment: Array<{ z: number; node: THREE.Group }> = [
    { z: -5.6, node: buildMicroscope(whiteLabMat, darkMetalMat, chromeMat) },
    { z: -3.6, node: buildBalanceScale(brassMat, darkMetalMat) },
    { z: -1.4, node: buildNewtonsCradle(chromeMat, woodDarkMat) },
    { z: 0.9, node: buildOpticalPrismBench(darkMetalMat, flaskGlassMat, chromeMat) },
    { z: 3.1, node: buildPendulumStand(chromeMat, darkMetalMat, brassMat) },
    { z: 5.0, node: buildBenchMeter(voltTex, darkMetalMat, redAccentMat) },
  ];
  for (const item of rightEquipment) {
    item.node.rotation.y = -Math.PI / 2;
    item.node.position.set(14.05, counterTopY, item.z);
    group.add(item.node);
  }

  // 7D. Left Wall Counter under the 3 sunlit windows with neatly arranged physics kits
  const leftCounter = buildLabCabinetCounter(14.5, 1.9, counterH, cabinetBodyMat, counterTopMat, chromeMat);
  leftCounter.rotation.y = Math.PI / 2;
  leftCounter.position.set(-14.15, floorY, -0.4);
  group.add(leftCounter);

  const leftEquipment: Array<{ z: number; node: THREE.Group }> = [
    { z: -5.4, node: buildPendulumStand(chromeMat, darkMetalMat, brassMat) },
    { z: -3.2, node: buildTuningForkBox(woodOakMat, chromeMat) },
    { z: -1.0, node: buildBenchMeter(ampTex, darkMetalMat, redAccentMat) },
    { z: 1.2, node: buildBalanceScale(brassMat, darkMetalMat) },
    { z: 3.6, node: buildMicroscope(whiteLabMat, darkMetalMat, chromeMat) },
  ];
  for (const item of leftEquipment) {
    item.node.rotation.y = Math.PI / 2;
    item.node.position.set(-14.05, counterTopY, item.z);
    group.add(item.node);
  }

  return {
    group,
    disposeTextures: () => {
      allTextures.forEach((t) => t.dispose());
    },
  };
}
