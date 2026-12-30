import * as THREE from 'three';

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates high-detail procedural PBR texture sets so materials look
 * crisp and Blender-like under dynamic headlights and streetlamps.
 */
export function createProceduralTextures() {
  // 1. High-Detail Kolkata Asphalt Road (1024x1024 Diffuse + Roughness)
  const roadDiffCanvas = createCanvas(1024, 1024);
  const rdCtx = roadDiffCanvas.getContext('2d');
  rdCtx.fillStyle = '#1d2128';
  rdCtx.fillRect(0, 0, 1024, 1024);

  const roadRoughCanvas = createCanvas(1024, 1024);
  const rrCtx = roadRoughCanvas.getContext('2d');
  rrCtx.fillStyle = '#a8a8a8';
  rrCtx.fillRect(0, 0, 1024, 1024);

  // Fine asphalt stone aggregate grain
  for (let i = 0; i < 42000; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const v = 22 + Math.floor(Math.random() * 28);
    rdCtx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    rdCtx.fillRect(x, y, 2, 2);

    const rv = 135 + Math.floor(Math.random() * 75);
    rrCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rrCtx.fillRect(x, y, 2.5, 2.5);
  }

  // Subtle tire-wear tracks in the 4 driving lanes (realistic tarmac sheen variation)
  [160, 360, 664, 864].forEach((tx) => {
    const wGrad = rdCtx.createLinearGradient(tx - 45, 0, tx + 45, 0);
    wGrad.addColorStop(0, 'rgba(14,16,20,0)');
    wGrad.addColorStop(0.5, 'rgba(14,16,20,0.28)');
    wGrad.addColorStop(1, 'rgba(14,16,20,0)');
    rdCtx.fillStyle = wGrad;
    rdCtx.fillRect(tx - 45, 0, 90, 1024);

    const rGrad = rrCtx.createLinearGradient(tx - 45, 0, tx + 45, 0);
    rGrad.addColorStop(0, 'rgba(168,168,168,0)');
    rGrad.addColorStop(0.5, 'rgba(115,115,115,0.45)');
    rGrad.addColorStop(1, 'rgba(168,168,168,0)');
    rrCtx.fillStyle = rGrad;
    rrCtx.fillRect(tx - 45, 0, 90, 1024);
  });

  // Subtle asphalt tar crack lines for weathered street realism
  rdCtx.strokeStyle = 'rgba(10, 12, 16, 0.55)';
  rdCtx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    let cx = Math.random() * 1024;
    let cy = Math.random() * 1024;
    rdCtx.beginPath();
    rdCtx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (Math.random() - 0.5) * 45;
      cy += Math.random() * 40;
      rdCtx.lineTo(cx, cy);
    }
    rdCtx.stroke();
  }

  // Crisp double-amber median + solid edge lines + dashed lane lines
  rdCtx.fillStyle = '#d4a72c';
  rdCtx.fillRect(502, 0, 7, 1024);
  rdCtx.fillRect(516, 0, 7, 1024);

  rdCtx.fillStyle = '#dde4ee';
  rdCtx.fillRect(32, 0, 10, 1024);
  rdCtx.fillRect(982, 0, 10, 1024);

  for (let y = 24; y < 1024; y += 128) {
    rdCtx.fillRect(264, y, 7, 68);
    rdCtx.fillRect(752, y, 7, 68);
  }

  // 2. Carbon Fiber 2x2 Twill (Roof, Mirrors, Dash Trim)
  const cfCanvas = createCanvas(128, 128);
  const cfCtx = cfCanvas.getContext('2d');
  cfCtx.fillStyle = '#0d0f12';
  cfCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      const diag = ((x + y) / 8) % 2 === 0;
      cfCtx.fillStyle = diag ? '#20252d' : '#12151a';
      cfCtx.fillRect(x, y, 7, 4);
      cfCtx.fillStyle = diag ? '#14171d' : '#262c36';
      cfCtx.fillRect(x, y + 4, 7, 4);
    }
  }

  // 3. Howrah Station Colonial Red Brick
  const brickCanvas = createCanvas(256, 256);
  const bCtx = brickCanvas.getContext('2d');
  bCtx.fillStyle = '#5c4b44'; // mortar
  bCtx.fillRect(0, 0, 256, 256);
  const rowH = 16;
  const brickW = 32;
  for (let row = 0; row < 16; row++) {
    const offset = (row % 2) * (brickW / 2);
    for (let col = -1; col < 9; col++) {
      const r = 128 + Math.floor(Math.random() * 28);
      const g = 46 + Math.floor(Math.random() * 14);
      const b = 36 + Math.floor(Math.random() * 12);
      bCtx.fillStyle = `rgb(${r},${g},${b})`;
      bCtx.fillRect(col * brickW + offset + 1, row * rowH + 1, brickW - 2, rowH - 2);
    }
  }

  // 4. Stitched Dark Merino Leather (Cockpit Dash / Wheel)
  const leatherCanvas = createCanvas(128, 128);
  const lCtx = leatherCanvas.getContext('2d');
  lCtx.fillStyle = '#141518';
  lCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1800; i++) {
    const v = 16 + Math.floor(Math.random() * 14);
    lCtx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    lCtx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }

  // 5. BMW Projector Headlight Cutoff Cookie Texture
  const projCanvas = createCanvas(256, 256);
  const pCtx = projCanvas.getContext('2d');
  pCtx.fillStyle = '#000000';
  pCtx.fillRect(0, 0, 256, 256);
  const pGrad = pCtx.createRadialGradient(128, 140, 10, 128, 130, 118);
  pGrad.addColorStop(0, 'rgba(255,255,255,1.0)');
  pGrad.addColorStop(0.55, 'rgba(215,240,255,0.75)');
  pGrad.addColorStop(1, 'rgba(0,0,0,0)');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 70, 256, 186);
  // Crisp European Z-step projector cutoff line
  pCtx.fillStyle = '#000000';
  pCtx.beginPath();
  pCtx.moveTo(0, 0);
  pCtx.lineTo(256, 0);
  pCtx.lineTo(256, 86);
  pCtx.lineTo(148, 86);
  pCtx.lineTo(118, 102);
  pCtx.lineTo(0, 102);
  pCtx.closePath();
  pCtx.fill();

  const projectorMap = new THREE.CanvasTexture(projCanvas);
  projectorMap.colorSpace = THREE.SRGBColorSpace;
  projectorMap.needsUpdate = true;

  // 6. Warm Sodium Streetlight Ground Pool Decal (soft realistic falloff, no glare)
  const poolCanvas = createCanvas(256, 256);
  const plCtx = poolCanvas.getContext('2d');
  const plGrad = plCtx.createRadialGradient(128, 128, 4, 128, 128, 124);
  plGrad.addColorStop(0, 'rgba(255, 190, 105, 0.28)');
  plGrad.addColorStop(0.5, 'rgba(255, 150, 65, 0.11)');
  plGrad.addColorStop(1, 'rgba(255, 130, 40, 0)');
  plCtx.fillStyle = plGrad;
  plCtx.fillRect(0, 0, 256, 256);

  const streetPoolMap = new THREE.CanvasTexture(poolCanvas);
  streetPoolMap.colorSpace = THREE.SRGBColorSpace;
  streetPoolMap.needsUpdate = true;

  return {
    roadMap: makeTexture(roadDiffCanvas, 1, 38, true),
    roadRoughnessMap: makeTexture(roadRoughCanvas, 1, 38, false),
    carbonMap: makeTexture(cfCanvas, 6, 6, true),
    carbonBump: makeTexture(cfCanvas, 6, 6, false),
    brickMap: makeTexture(brickCanvas, 4, 2, true),
    brickBump: makeTexture(brickCanvas, 4, 2, false),
    leatherMap: makeTexture(leatherCanvas, 4, 4, true),
    projectorMap,
    streetPoolMap,
  };
}
