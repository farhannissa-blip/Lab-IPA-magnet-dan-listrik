import * as THREE from 'three';

export interface ProceduralTexturePack {
  woodAlbedo: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  labMatAlbedo: THREE.CanvasTexture;
  magnetLabelN: THREE.CanvasTexture;
  magnetLabelS: THREE.CanvasTexture;
  compassDial: THREE.CanvasTexture;
  batteryWrap: THREE.CanvasTexture;
  boardSilkscreenSeries: THREE.CanvasTexture;
  boardSilkscreenParallel: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  glowHalo: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTexturePack {
  const textures: THREE.CanvasTexture[] = [];
  const register = (t: THREE.CanvasTexture) => {
    textures.push(t);
    return t;
  };

  // 1. Warm light oak lab table wood albedo + bump
  const [woodC, woodCtx] = makeCanvas(256, 256);
  woodCtx.fillStyle = '#d8bc96';
  woodCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const wave = Math.sin(y * 0.09) * 5 + Math.cos(y * 0.25) * 2;
    const tone = 198 + Math.round(Math.sin((y + wave) * 0.22) * 14);
    woodCtx.fillStyle = `rgb(${tone + 18}, ${tone - 6}, ${tone - 36})`;
    woodCtx.fillRect(0, y, 256, 2);
  }
  woodCtx.strokeStyle = 'rgba(130, 92, 54, 0.14)';
  woodCtx.lineWidth = 1.2;
  for (let i = 0; i < 36; i++) {
    const y0 = (i * 256) / 36;
    woodCtx.beginPath();
    woodCtx.moveTo(0, y0);
    for (let x = 0; x <= 256; x += 32) {
      woodCtx.lineTo(x, y0 + Math.sin(x * 0.04 + i) * 2.5);
    }
    woodCtx.stroke();
  }
  const woodAlbedo = register(finalizeTexture(woodC, maxAnisotropy, true, 2, 2));

  const [woodBumpC, woodBumpCtx] = makeCanvas(256, 256);
  woodBumpCtx.fillStyle = '#808080';
  woodBumpCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const v = 128 + Math.round(Math.sin(y * 0.35) * 18);
    woodBumpCtx.fillStyle = `rgb(${v},${v},${v})`;
    woodBumpCtx.fillRect(0, y, 256, 2);
  }
  const woodBump = register(finalizeTexture(woodBumpC, maxAnisotropy, false, 2, 2));

  // 2. Magnet Lab precision paper/acrylic mat with centimeter scale (lightweight 768x480)
  const [matC, matCtx] = makeCanvas(768, 480);
  matCtx.fillStyle = '#f8fafc';
  matCtx.fillRect(0, 0, 768, 480);

  matCtx.strokeStyle = '#e2e8f0';
  matCtx.lineWidth = 1;
  for (let x = 24; x < 768; x += 24) {
    matCtx.beginPath();
    matCtx.moveTo(x, 18);
    matCtx.lineTo(x, 462);
    matCtx.stroke();
  }
  for (let y = 24; y < 480; y += 24) {
    matCtx.beginPath();
    matCtx.moveTo(18, y);
    matCtx.lineTo(750, y);
    matCtx.stroke();
  }

  matCtx.strokeStyle = '#94a3b8';
  matCtx.lineWidth = 2.5;
  matCtx.strokeRect(18, 18, 732, 444);

  matCtx.strokeStyle = '#cbd5e1';
  matCtx.lineWidth = 1.5;
  matCtx.setLineDash([6, 5]);
  matCtx.beginPath();
  matCtx.moveTo(30, 240);
  matCtx.lineTo(738, 240);
  matCtx.stroke();
  matCtx.setLineDash([]);

  matCtx.fillStyle = '#f1f5f9';
  matCtx.fillRect(20, 418, 728, 42);
  matCtx.strokeStyle = '#64748b';
  matCtx.lineWidth = 1.5;
  for (let cm = -12; cm <= 12; cm++) {
    const px = 384 + cm * 28.5;
    const isMajor = cm % 2 === 0;
    matCtx.beginPath();
    matCtx.moveTo(px, 418);
    matCtx.lineTo(px, isMajor ? 435 : 427);
    matCtx.stroke();
    if (isMajor) {
      matCtx.fillStyle = '#475569';
      matCtx.font = '600 12px "IBM Plex Mono", monospace';
      matCtx.textAlign = 'center';
      matCtx.fillText(`${Math.abs(cm)}`, px, 451);
    }
  }
  matCtx.fillStyle = '#64748b';
  matCtx.font = '600 12px "Plus Jakarta Sans", sans-serif';
  matCtx.textAlign = 'left';
  matCtx.fillText('SKALA LAB (cm)', 32, 42);
  matCtx.textAlign = 'right';
  matCtx.fillText('AREA SERBUK BESI & MEDAN MAGNET', 736, 42);
  const labMatAlbedo = register(finalizeTexture(matC, maxAnisotropy, true));

  // 3. Magnet Pole Labels ("U" for Utara / North, "S" for Selatan / South)
  const makePoleTex = (letter: string, bg: string, subtitle: string) => {
    const [c, ctx] = makeCanvas(192, 192);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 192, 192);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 98px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 96, 86);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subtitle, 96, 154);
    return register(finalizeTexture(c, maxAnisotropy, true));
  };
  const magnetLabelN = makePoleTex('U', '#d93829', 'UTARA');
  const magnetLabelS = makePoleTex('S', '#1d5fd6', 'SELATAN');

  // 4. Mini Compass Dial
  const [compC, compCtx] = makeCanvas(192, 192);
  compCtx.fillStyle = '#fafaf9';
  compCtx.fillRect(0, 0, 192, 192);
  compCtx.strokeStyle = '#cbd5e1';
  compCtx.lineWidth = 3;
  compCtx.beginPath();
  compCtx.arc(96, 96, 85, 0, Math.PI * 2);
  compCtx.stroke();
  for (let deg = 0; deg < 360; deg += 15) {
    const rad = (deg * Math.PI) / 180;
    const inner = deg % 90 === 0 ? 64 : deg % 45 === 0 ? 70 : 76;
    compCtx.strokeStyle = deg % 90 === 0 ? '#334155' : '#94a3b8';
    compCtx.lineWidth = deg % 90 === 0 ? 2.5 : 1.2;
    compCtx.beginPath();
    compCtx.moveTo(96 + Math.cos(rad) * inner, 96 + Math.sin(rad) * inner);
    compCtx.lineTo(96 + Math.cos(rad) * 84, 96 + Math.sin(rad) * 84);
    compCtx.stroke();
  }
  compCtx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  compCtx.textAlign = 'center';
  compCtx.textBaseline = 'middle';
  compCtx.fillStyle = '#dc2626';
  compCtx.fillText('U', 96, 42);
  compCtx.fillStyle = '#334155';
  compCtx.fillText('S', 96, 150);
  compCtx.fillText('T', 150, 96);
  compCtx.fillText('B', 42, 96);
  const compassDial = register(finalizeTexture(compC, maxAnisotropy, true));

  // 5. AA/D Battery Label Wrap
  const [batC, batCtx] = makeCanvas(256, 128);
  batCtx.fillStyle = '#d49b27';
  batCtx.fillRect(0, 0, 256, 43);
  batCtx.fillStyle = '#1e293b';
  batCtx.fillRect(0, 43, 256, 85);
  batCtx.fillStyle = '#f59e0b';
  batCtx.fillRect(0, 41, 256, 4);
  batCtx.fillStyle = '#1e293b';
  batCtx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  batCtx.textAlign = 'center';
  batCtx.fillText('+', 64, 28);
  batCtx.fillText('+', 192, 28);

  batCtx.fillStyle = '#f8fafc';
  batCtx.font = '700 16px "Plus Jakarta Sans", sans-serif';
  batCtx.fillText('ENERGI 1.5V', 64, 76);
  batCtx.fillText('ENERGI 1.5V', 192, 76);
  batCtx.fillStyle = '#cbd5e1';
  batCtx.font = '600 11px "IBM Plex Mono", monospace';
  batCtx.fillText('ALKALINE · SD', 64, 96);
  batCtx.fillText('ALKALINE · SD', 192, 96);
  batCtx.font = '700 18px "Plus Jakarta Sans", sans-serif';
  batCtx.fillText('−', 64, 117);
  batCtx.fillText('−', 192, 117);
  const batteryWrap = register(finalizeTexture(batC, maxAnisotropy, true));

  // 6. Circuit Project Board Silkscreen (lightweight 768x525)
  const makeBoardTex = (mode: 'series' | 'parallel') => {
    const [c, ctx] = makeCanvas(768, 525);
    ctx.fillStyle = '#244b3c';
    ctx.fillRect(0, 0, 768, 525);

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let x = 30; x < 750; x += 24) {
      for (let y = 30; y < 500; y += 24) {
        ctx.beginPath();
        ctx.arc(x, y, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.strokeStyle = 'rgba(241, 245, 249, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(18, 18, 732, 489);

    ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
    ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      mode === 'series'
        ? 'PAPAN PROYEK · RANGKAIAN SERI (1 JALUR TUNGGAL)'
        : 'PAPAN PROYEK · RANGKAIAN PARALEL (2 JALUR BERCABANG)',
      34,
      46,
    );

    ctx.fillStyle = 'rgba(203, 213, 225, 0.8)';
    ctx.font = '600 12px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('DC 3.0V · IPA KELAS 5', 734, 45);

    ctx.strokeStyle = 'rgba(248, 250, 252, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]);
    const drawZone = (x: number, y: number, w: number, h: number, label: string) => {
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.8)';
      ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + w / 2, y + h + 16);
    };

    drawZone(66, 150, 132, 218, 'BATERAI 3V');
    drawZone(292, 372, 183, 96, 'SAKELAR (KLIK)');

    if (mode === 'series') {
      drawZone(262, 96, 123, 123, 'BOHLAM 1');
      drawZone(488, 96, 123, 123, 'BOHLAM 2');
    } else {
      drawZone(398, 81, 123, 114, 'CABANG 1 · BOHLAM 1');
      drawZone(398, 230, 123, 114, 'CABANG 2 · BOHLAM 2');
    }
    ctx.setLineDash([]);

    return register(finalizeTexture(c, maxAnisotropy, true));
  };
  const boardSilkscreenSeries = makeBoardTex('series');
  const boardSilkscreenParallel = makeBoardTex('parallel');

  // 7. Soft Radial Contact Shadow
  const [shC, shCtx] = makeCanvas(128, 128);
  const shGrad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(15, 23, 42, 0.46)');
  shGrad.addColorStop(0.55, 'rgba(15, 23, 42, 0.22)');
  shGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = register(finalizeTexture(shC, maxAnisotropy, false));

  // 8. Soft Warm Glow Halo for Light Bulbs
  const [glC, glCtx] = makeCanvas(128, 128);
  const glGrad = glCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  glGrad.addColorStop(0, 'rgba(255, 248, 200, 0.95)');
  glGrad.addColorStop(0.35, 'rgba(255, 212, 102, 0.52)');
  glGrad.addColorStop(0.7, 'rgba(255, 180, 50, 0.14)');
  glGrad.addColorStop(1, 'rgba(255, 160, 20, 0)');
  glCtx.fillStyle = glGrad;
  glCtx.fillRect(0, 0, 128, 128);
  const glowHalo = register(finalizeTexture(glC, maxAnisotropy, true));

  return {
    woodAlbedo,
    woodBump,
    labMatAlbedo,
    magnetLabelN,
    magnetLabelS,
    compassDial,
    batteryWrap,
    boardSilkscreenSeries,
    boardSilkscreenParallel,
    contactShadow,
    glowHalo,
    dispose: () => {
      textures.forEach((t) => t.dispose());
    },
  };
}
