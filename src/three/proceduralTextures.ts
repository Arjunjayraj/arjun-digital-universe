import * as THREE from 'three';

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

export function disposePBRSet(set: PBRTextureSet): void {
  set.map.dispose();
  set.bumpMap.dispose();
  set.roughnessMap?.dispose();
}

const canvasCache = new Map<string, HTMLCanvasElement[]>();

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

// Ultra-fast deterministic bitwise PRNG for subtle surface grain (zero per-pixel FBM loops)
function seededRand(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function getOrCreateCanvases(
  key: string,
  builder: () => HTMLCanvasElement[]
): HTMLCanvasElement[] {
  const hit = canvasCache.get(key);
  if (hit) return hit;
  const created = builder();
  canvasCache.set(key, created);
  return created;
}

/**
 * Hardware-accelerated Canvas 2D warm sunlit travertine / carved limestone ashlar.
 * Generates in <1ms (zero ImageData per-pixel FBM loops).
 */
export function createLimestonePBR(
  anisotropy: number,
  repeatX = 2,
  repeatY = 2,
  size = 256
): PBRTextureSet {
  const [albedoC, bumpC] = getOrCreateCanvases(`limestone2d-${size}`, () => {
    const [aC, a] = makeCanvas(size);
    const [bC, b] = makeCanvas(size);
    const rnd = seededRand(17);

    a.fillStyle = '#B8AB98';
    a.fillRect(0, 0, size, size);
    b.fillStyle = '#3A3A3A';
    b.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 4;
    const rH = size / rows;
    const cW = size / cols;
    const gap = Math.max(1.5, size * 0.008);

    for (let r = 0; r < rows; r++) {
      const off = (r & 1) * (cW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cW + off + gap * 0.5;
        const y = r * rH + gap * 0.5;
        const w = cW - gap;
        const h = rH - gap;
        const tone = Math.round((rnd() - 0.5) * 20);
        const grad = a.createLinearGradient(x, y, x, y + h);
        grad.addColorStop(0, `rgb(${242 + tone}, ${233 + tone}, ${216 + tone})`);
        grad.addColorStop(1, `rgb(${224 + tone}, ${214 + tone}, ${195 + tone})`);
        a.fillStyle = grad;
        a.fillRect(x, y, w, h);

        const bv = Math.round(158 + (rnd() - 0.5) * 32);
        b.fillStyle = `rgb(${bv},${bv},${bv})`;
        b.fillRect(x, y, w, h);
      }
    }

    // Fine stone pores & speckles
    for (let i = 0; i < 420; i++) {
      const px = rnd() * size;
      const py = rnd() * size;
      const s = 1 + rnd() * 2.5;
      a.fillStyle = rnd() > 0.5 ? 'rgba(140,124,104,0.12)' : 'rgba(255,250,242,0.14)';
      a.fillRect(px, py, s, s * 0.7);
      b.fillStyle = rnd() > 0.5 ? 'rgba(90,90,90,0.2)' : 'rgba(220,220,220,0.2)';
      b.fillRect(px, py, s, s);
    }

    return [aC, bC];
  });

  return {
    map: finalizeTexture(albedoC, anisotropy, true, repeatX, repeatY),
    bumpMap: finalizeTexture(bumpC, anisotropy, false, repeatX, repeatY),
  };
}

/**
 * Refined carved palace travertine facade with ashlar courses and horizontal stringcourse moldings.
 */
export function createCastleFacadePBR(
  anisotropy: number,
  repeatX = 2,
  repeatY = 2,
  size = 256
): PBRTextureSet {
  const [albedoC, bumpC] = getOrCreateCanvases(`facade2d-${size}`, () => {
    const [aC, a] = makeCanvas(size);
    const [bC, b] = makeCanvas(size);
    const rnd = seededRand(43);

    a.fillStyle = '#C2B49F';
    a.fillRect(0, 0, size, size);
    b.fillStyle = '#363636';
    b.fillRect(0, 0, size, size);

    const rows = 12;
    const cols = 6;
    const rH = size / rows;
    const cW = size / cols;
    const gap = Math.max(1, size * 0.006);

    for (let r = 0; r < rows; r++) {
      const y = r * rH;
      if (r === 4 || r === 8) {
        // Horizontal carved molding stringcourse
        const mg = a.createLinearGradient(0, y, 0, y + rH);
        mg.addColorStop(0, '#F7EFE0');
        mg.addColorStop(0.55, '#E4D6BE');
        mg.addColorStop(1, '#BFA98B');
        a.fillStyle = mg;
        a.fillRect(0, y, size, rH);
        b.fillStyle = '#E5E5E5';
        b.fillRect(0, y + 1, size, rH - 2);
        continue;
      }
      const off = (r & 1) * (cW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cW + off + gap * 0.5;
        const t = Math.round((rnd() - 0.5) * 14);
        a.fillStyle = `rgb(${240 + t}, ${231 + t}, ${213 + t})`;
        a.fillRect(x, y + gap * 0.5, cW - gap, rH - gap);

        const bv = Math.round(166 + (rnd() - 0.5) * 24);
        b.fillStyle = `rgb(${bv},${bv},${bv})`;
        b.fillRect(x, y + gap * 0.5, cW - gap, rH - gap);
      }
    }

    for (let i = 0; i < 360; i++) {
      const px = rnd() * size;
      const py = rnd() * size;
      a.fillStyle = rnd() > 0.5 ? 'rgba(130,115,96,0.1)' : 'rgba(255,252,246,0.12)';
      a.fillRect(px, py, 2, 1.5);
    }

    return [aC, bC];
  });

  return {
    map: finalizeTexture(albedoC, anisotropy, true, repeatX, repeatY),
    bumpMap: finalizeTexture(bumpC, anisotropy, false, repeatX, repeatY),
  };
}

/**
 * Staggered warm travertine courtyard cobblestones.
 */
export function createCobblestonePBR(
  anisotropy: number,
  repeatX = 3,
  repeatY = 3,
  size = 256
): PBRTextureSet {
  const [albedoC, bumpC] = getOrCreateCanvases(`cobble2d-${size}`, () => {
    const [aC, a] = makeCanvas(size);
    const [bC, b] = makeCanvas(size);
    const rnd = seededRand(27);

    a.fillStyle = '#8A7F6E';
    a.fillRect(0, 0, size, size);
    b.fillStyle = '#252525';
    b.fillRect(0, 0, size, size);

    const rows = 10;
    const cols = 8;
    const rH = size / rows;
    const cW = size / cols;
    const gap = Math.max(1.5, size * 0.011);

    for (let r = 0; r < rows; r++) {
      const off = (r & 1) * (cW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cW + off + gap * 0.5;
        const y = r * rH + gap * 0.5;
        const w = cW - gap;
        const h = rH - gap;
        const t = Math.round((rnd() - 0.5) * 28);
        a.fillStyle = `rgb(${214 + t}, ${202 + t}, ${182 + t})`;
        a.fillRect(x, y, w, h);

        const bv = Math.round(188 + (rnd() - 0.5) * 34);
        b.fillStyle = `rgb(${bv},${bv},${bv})`;
        b.fillRect(x, y, w, h);
      }
    }

    return [aC, bC];
  });

  return {
    map: finalizeTexture(albedoC, anisotropy, true, repeatX, repeatY),
    bumpMap: finalizeTexture(bumpC, anisotropy, false, repeatX, repeatY),
  };
}

/**
 * Natural alpine meadow grass with mottled olive patches and fine blades.
 */
export function createMeadowGrassPBR(
  anisotropy: number,
  repeatX = 3,
  repeatY = 3,
  size = 192
): PBRTextureSet {
  const [albedoC, bumpC] = getOrCreateCanvases(`grass2d-${size}`, () => {
    const [aC, a] = makeCanvas(size);
    const [bC, b] = makeCanvas(size);
    const rnd = seededRand(3);

    a.fillStyle = '#53733B';
    a.fillRect(0, 0, size, size);
    b.fillStyle = '#808080';
    b.fillRect(0, 0, size, size);

    for (let i = 0; i < 95; i++) {
      const x = rnd() * size;
      const y = rnd() * size;
      const r = (0.06 + rnd() * 0.14) * size;
      const shade = rnd();
      a.fillStyle =
        shade < 0.35
          ? 'rgba(108, 134, 68, 0.36)'
          : shade < 0.7
          ? 'rgba(62, 92, 42, 0.34)'
          : 'rgba(136, 152, 82, 0.25)';
      a.beginPath();
      a.ellipse(x, y, r * 1.25, r * 0.75, rnd() * Math.PI, 0, Math.PI * 2);
      a.fill();

      b.fillStyle = shade < 0.5 ? 'rgba(185,185,185,0.22)' : 'rgba(60,60,60,0.22)';
      b.beginPath();
      b.arc(x, y, r * 0.65, 0, Math.PI * 2);
      b.fill();
    }

    a.lineWidth = 1;
    for (let i = 0; i < 380; i++) {
      const x = rnd() * size;
      const y = rnd() * size;
      a.strokeStyle = i % 2 === 0 ? 'rgba(154,174,98,0.42)' : 'rgba(46,72,32,0.42)';
      a.beginPath();
      a.moveTo(x, y);
      a.lineTo(x + (rnd() - 0.5) * 4, y - 4 - rnd() * 5);
      a.stroke();
    }

    return [aC, bC];
  });

  return {
    map: finalizeTexture(albedoC, anisotropy, true, repeatX, repeatY),
    bumpMap: finalizeTexture(bumpC, anisotropy, false, repeatX, repeatY),
  };
}

/**
 * Layered natural granite/limestone cliff strata with top moss lip and fissures.
 */
export function createCliffRockPBR(
  anisotropy: number,
  repeatX = 2,
  repeatY = 1,
  size = 192
): PBRTextureSet {
  const [albedoC, bumpC] = getOrCreateCanvases(`cliff2d-${size}`, () => {
    const [aC, a] = makeCanvas(size);
    const [bC, b] = makeCanvas(size);
    const rnd = seededRand(41);

    const g = a.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, '#57713C');
    g.addColorStop(0.14, '#7E705F');
    g.addColorStop(0.55, '#685B4E');
    g.addColorStop(1, '#473D34');
    a.fillStyle = g;
    a.fillRect(0, 0, size, size);

    b.fillStyle = '#808080';
    b.fillRect(0, 0, size, size);

    // Layered horizontal rock strata slabs
    for (let i = 0; i < 75; i++) {
      const x = rnd() * size;
      const y = size * 0.08 + rnd() * size * 0.88;
      const w = (0.14 + rnd() * 0.28) * size;
      const h = (0.04 + rnd() * 0.08) * size;
      const shade = rnd();
      a.fillStyle =
        shade < 0.4
          ? 'rgba(138,124,106,0.34)'
          : shade < 0.75
          ? 'rgba(72,62,53,0.38)'
          : 'rgba(54,46,39,0.42)';
      a.fillRect(x, y, w, h);

      b.fillStyle = shade < 0.5 ? 'rgba(205,205,205,0.4)' : 'rgba(55,55,55,0.45)';
      b.fillRect(x, y, w, h);
    }

    // Overhanging olive moss drapes at top edge
    for (let i = 0; i < 36; i++) {
      const x = (i / 36) * size;
      const len = (0.08 + rnd() * 0.14) * size;
      a.fillStyle = i % 2 === 0 ? '#4D6B36' : '#5E7C40';
      a.fillRect(x, 0, size / 24, len);
    }

    return [aC, bC];
  });

  return {
    map: finalizeTexture(albedoC, anisotropy, true, repeatX, repeatY),
    bumpMap: finalizeTexture(bumpC, anisotropy, false, repeatX, repeatY),
  };
}

/**
 * Architectural scalloped roof tiles in weathered champagne-gold or muted castle slate blue.
 */
export function createRoofTilePBR(
  anisotropy: number,
  style: 'champagne' | 'slate',
  repeatX = 3,
  repeatY = 2,
  size = 192
): PBRTextureSet {
  const [albedoC, bumpC] = getOrCreateCanvases(`roof2d-${style}-${size}`, () => {
    const [aC, a] = makeCanvas(size);
    const [bC, b] = makeCanvas(size);
    const rnd = seededRand(style === 'champagne' ? 31 : 47);

    a.fillStyle = style === 'champagne' ? '#B9985F' : '#55657E';
    a.fillRect(0, 0, size, size);
    b.fillStyle = '#404040';
    b.fillRect(0, 0, size, size);

    const rows = 12;
    const cols = 10;
    const rH = size / rows;
    const cW = size / cols;

    for (let r = 0; r < rows; r++) {
      const off = (r & 1) * (cW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cW + off;
        const y = r * rH;
        const t = Math.round((rnd() - 0.5) * 22);
        a.fillStyle =
          style === 'champagne'
            ? `rgb(${212 + t}, ${180 + t}, ${124 + t})`
            : `rgb(${94 + t}, ${112 + t}, ${138 + t})`;
        a.fillRect(x + 1, y + 1, cW - 2, rH - 2);
        a.fillStyle = 'rgba(0,0,0,0.16)';
        a.fillRect(x, y + rH - 2, cW, 2);

        const bv = Math.round(165 + (rnd() - 0.5) * 38);
        b.fillStyle = `rgb(${bv},${bv},${bv})`;
        b.fillRect(x + 1, y + 1, cW - 2, rH - 2);
      }
    }

    return [aC, bC];
  });

  return {
    map: finalizeTexture(albedoC, anisotropy, true, repeatX, repeatY),
    bumpMap: finalizeTexture(bumpC, anisotropy, false, repeatX, repeatY),
  };
}

/**
 * Furrowed vertical tree bark albedo & bump map.
 */
export function createBarkPBR(anisotropy: number, size = 128): PBRTextureSet {
  const [albedoC, bumpC] = getOrCreateCanvases(`bark2d-${size}`, () => {
    const [aC, a] = makeCanvas(size);
    const [bC, b] = makeCanvas(size);
    const rnd = seededRand(83);

    a.fillStyle = '#564336';
    a.fillRect(0, 0, size, size);
    b.fillStyle = '#707070';
    b.fillRect(0, 0, size, size);

    for (let i = 0; i < 90; i++) {
      const x = rnd() * size;
      const w = 1.5 + rnd() * 4;
      a.fillStyle = i % 2 === 0 ? '#6E5646' : '#3C2E24';
      a.fillRect(x, 0, w, size);
      b.fillStyle = i % 2 === 0 ? '#B8B8B8' : '#383838';
      b.fillRect(x, 0, w, size);
    }

    return [aC, bC];
  });

  return {
    map: finalizeTexture(albedoC, anisotropy, true, 1, 2),
    bumpMap: finalizeTexture(bumpC, anisotropy, false, 1, 2),
  };
}

/**
 * Fast Canvas 2D ripple bump map for sunlit water pools & distant sea.
 */
export function createWaterNormalMap(
  anisotropy: number,
  repeatX = 4,
  repeatY = 4,
  size = 128
): THREE.CanvasTexture {
  const [canvas] = getOrCreateCanvases(`water2d-${size}`, () => {
    const [c, ctx] = makeCanvas(size);
    const rnd = seededRand(15);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 80; i++) {
      const x = rnd() * size;
      const y = rnd() * size;
      const w = 14 + rnd() * 34;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(210,210,210,0.34)' : 'rgba(65,65,65,0.28)';
      ctx.beginPath();
      ctx.ellipse(x, y, w * 0.5, 2.5 + rnd() * 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return [c];
  });

  return finalizeTexture(canvas, anisotropy, false, repeatX, repeatY);
}

/**
 * Translucent aerated whitewater cascade texture with feathered foam edges.
 */
export function createRealisticWaterfallTexture(
  anisotropy: number,
  size = 128
): THREE.CanvasTexture {
  const [canvas] = getOrCreateCanvases(`wf2d-${size}`, () => {
    const [c, ctx] = makeCanvas(size);
    const rnd = seededRand(37);
    const g = ctx.createLinearGradient(0, 0, size, 0);
    g.addColorStop(0, 'rgba(220,244,252,0)');
    g.addColorStop(0.18, 'rgba(186,232,246,0.78)');
    g.addColorStop(0.5, 'rgba(244,252,255,0.92)');
    g.addColorStop(0.82, 'rgba(186,232,246,0.78)');
    g.addColorStop(1, 'rgba(220,244,252,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 48; i++) {
      const x = (0.14 + rnd() * 0.72) * size;
      const y = rnd() * size;
      const h = (0.16 + rnd() * 0.34) * size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.5)' : 'rgba(130,204,228,0.34)';
      ctx.fillRect(x, y, 2 + rnd() * 3, h);
    }
    return [c];
  });

  return finalizeTexture(canvas, anisotropy, true, 1, 2);
}

/**
 * Mullioned Gothic leaded glass window texture with warm amber depth and dark iron tracery.
 */
export function createGothicWindowTexture(): THREE.CanvasTexture {
  const [canvas] = getOrCreateCanvases('gothic-win-128x256', () => {
    const w = 128;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#2B2420';
    ctx.fillRect(0, 0, w, h);

    const g = ctx.createLinearGradient(0, 20, 0, h);
    g.addColorStop(0, '#FFF5D6');
    g.addColorStop(0.32, '#FFD282');
    g.addColorStop(0.75, '#C98A42');
    g.addColorStop(1, '#684426');

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(11, h - 9);
    ctx.lineTo(11, 82);
    ctx.quadraticCurveTo(11, 24, w / 2, 9);
    ctx.quadraticCurveTo(w - 11, 24, w - 11, 82);
    ctx.lineTo(w - 11, h - 9);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.clip();

    ctx.strokeStyle = 'rgba(42, 30, 22, 0.42)';
    ctx.lineWidth = 1.5;
    for (let d = -h; d < h + w; d += 18) {
      ctx.beginPath();
      ctx.moveTo(0, d);
      ctx.lineTo(w, d + w);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w, d);
      ctx.lineTo(0, d + w);
      ctx.stroke();
    }

    ctx.strokeStyle = '#332822';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 8);
    ctx.lineTo(w * 0.5, h);
    ctx.moveTo(8, 105);
    ctx.lineTo(w - 8, 105);
    ctx.moveTo(8, 178);
    ctx.lineTo(w - 8, 178);
    ctx.stroke();

    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w * 0.5, 64, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = '#4A3C32';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(11, h - 9);
    ctx.lineTo(11, 82);
    ctx.quadraticCurveTo(11, 24, w / 2, 9);
    ctx.quadraticCurveTo(w - 11, 24, w - 11, 82);
    ctx.lineTo(w - 11, h - 9);
    ctx.closePath();
    ctx.stroke();

    return [c];
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft multi-lobe volumetric cloud puff sprite texture.
 */
export function createSoftCloudTexture(): THREE.CanvasTexture {
  const [canvas] = getOrCreateCanvases('soft-cloud-128', () => {
    const size = 128;
    const [c, ctx] = makeCanvas(size);
    const lobes = [
      { x: 64, y: 62, r: 39, a: 0.55 },
      { x: 42, y: 70, r: 31, a: 0.45 },
      { x: 87, y: 69, r: 32, a: 0.46 },
      { x: 54, y: 52, r: 27, a: 0.5 },
      { x: 75, y: 54, r: 26, a: 0.48 },
      { x: 29, y: 77, r: 22, a: 0.34 },
      { x: 99, y: 77, r: 23, a: 0.34 },
    ];
    for (const l of lobes) {
      const g = ctx.createRadialGradient(l.x, l.y - l.r * 0.18, l.r * 0.08, l.x, l.y, l.r);
      g.addColorStop(0, `rgba(255, 252, 246, ${l.a})`);
      g.addColorStop(0.55, `rgba(242, 238, 242, ${l.a * 0.62})`);
      g.addColorStop(1, 'rgba(220, 224, 236, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    }
    return [c];
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft atmospheric dust/bokeh/firefly glow sprite texture.
 */
export function createSparkleTexture(): THREE.CanvasTexture {
  const [canvas] = getOrCreateCanvases('sparkle-64', () => {
    const [c, ctx] = makeCanvas(64);
    const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
    glow.addColorStop(0, 'rgba(255, 250, 232, 1)');
    glow.addColorStop(0.22, 'rgba(255, 238, 192, 0.78)');
    glow.addColorStop(0.55, 'rgba(255, 220, 155, 0.24)');
    glow.addColorStop(1, 'rgba(255, 210, 140, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 64, 64);
    return [c];
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Delicate natural pale-blush blossom petal sprite texture.
 */
export function createPetalTexture(): THREE.CanvasTexture {
  const [canvas] = getOrCreateCanvases('petal-64', () => {
    const [c, ctx] = makeCanvas(64);
    const grad = ctx.createLinearGradient(18, 10, 46, 54);
    grad.addColorStop(0, 'rgba(255, 248, 244, 0.96)');
    grad.addColorStop(0.55, 'rgba(244, 214, 222, 0.92)');
    grad.addColorStop(1, 'rgba(222, 182, 198, 0.85)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(32, 12);
    ctx.bezierCurveTo(50, 16, 48, 44, 32, 54);
    ctx.bezierCurveTo(16, 44, 14, 16, 32, 12);
    ctx.fill();
    return [c];
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
