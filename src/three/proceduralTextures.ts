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

// Module-level raw canvas cache: re-entering the 3D world reuses canvases in <1ms
// while still handing out fresh CanvasTexture instances that can be safely disposed.
const canvasCache = new Map<string, HTMLCanvasElement[]>();

function makeCanvas(size = 192): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

// Fast deterministic 32-bit bitwise integer hash (zero Math.sin calls — ~10x faster in V8/Safari)
function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x | 0, 374761393);
  h = (h + Math.imul(y | 0, 668265263)) | 0;
  h = (h + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function valueNoise(x: number, y: number, period: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((yi % period) + period) % period;
  const y1 = (y0 + 1) % period;
  const a = hash2(x0, y0, seed);
  const b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed);
  const d = hash2(x1, y1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(
  u: number,
  v: number,
  basePeriod: number,
  octaves: number,
  seed: number
): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = basePeriod;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(u * freq, v * freq, freq, (seed + i * 17) | 0) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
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

function clampByte(n: number): number {
  return n <= 0 ? 0 : n >= 255 ? 255 : n | 0;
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
 * Warm sunlit travertine / carved ivory limestone masonry with fine stone pores,
 * subtle ashlar variation, recessed mortar bump map, and matte-to-satin roughness map.
 */
export function createLimestonePBR(
  anisotropy: number,
  repeatX = 2,
  repeatY = 2,
  size = 192
): PBRTextureSet {
  const [albedoC, bumpC, roughC] = getOrCreateCanvases(`limestone-${size}`, () => {
    const [aC, aCtx] = makeCanvas(size);
    const [bC, bCtx] = makeCanvas(size);
    const [rC, rCtx] = makeCanvas(size);

    const aImg = aCtx.createImageData(size, size);
    const bImg = bCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);

    const mortarW = Math.max(1, size * 0.005);
    const rows = 8;
    const cols = 4;
    const rowH = size / rows;
    const colW = size / cols;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      const row = Math.floor(y / rowH);
      const localY = y - row * rowH;
      const offset = (row & 1) * (colW * 0.5);

      for (let x = 0; x < size; x++) {
        const u = x / size;
        const sx = (x + offset) % size;
        const col = Math.floor(sx / colW);
        const localX = sx - col * colW;

        const blockTint = (hash2(col, row, 17) - 0.5) * 18;
        const nMacro = fbm(u, v, 8, 3, 21);
        const nPore = fbm(u, v, 24, 2, 53);

        const isMortar =
          localX < mortarW ||
          localX > colW - mortarW ||
          localY < mortarW ||
          localY > rowH - mortarW;
        const bevel = Math.min(
          1,
          Math.min(localX, colW - localX, localY, rowH - localY) / (rowH * 0.14)
        );
        const weather = (localY / rowH) * 8;

        let r = 236 + blockTint + (nMacro - 0.5) * 22 - weather;
        let g = 226 + blockTint + (nMacro - 0.5) * 20 - weather;
        let b = 207 + blockTint * 0.9 + (nMacro - 0.5) * 18 - weather * 1.1;

        if (nPore < 0.34) {
          const pore = (0.34 - nPore) * 32;
          r -= pore;
          g -= pore;
          b -= pore * 0.85;
        }

        let bump = 165 + (nMacro - 0.5) * 44 + (nPore - 0.5) * 30;
        let rough = 178 + (nPore - 0.5) * 28 - (nMacro - 0.5) * 16;

        if (isMortar) {
          r -= 38;
          g -= 40;
          b -= 36;
          bump = 42 + nPore * 22;
          rough = 232;
        } else {
          bump *= 0.72 + 0.28 * bevel;
        }

        const i = (y * size + x) * 4;
        aImg.data[i] = clampByte(r);
        aImg.data[i + 1] = clampByte(g);
        aImg.data[i + 2] = clampByte(b);
        aImg.data[i + 3] = 255;

        const bv = clampByte(bump);
        bImg.data[i] = bv;
        bImg.data[i + 1] = bv;
        bImg.data[i + 2] = bv;
        bImg.data[i + 3] = 255;

        const rv = clampByte(rough);
        rImg.data[i] = rv;
        rImg.data[i + 1] = rv;
        rImg.data[i + 2] = rv;
        rImg.data[i + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    return [aC, bC, rC];
  });

  return {
    map: finalizeTexture(albedoC, anisotropy, true, repeatX, repeatY),
    bumpMap: finalizeTexture(bumpC, anisotropy, false, repeatX, repeatY),
    roughnessMap: finalizeTexture(roughC, anisotropy, false, repeatX, repeatY),
  };
}

/**
 * Natural alpine meadow turf with organic soil/clover mottling and fine grass-blade strokes.
 */
export function createMeadowGrassPBR(
  anisotropy: number,
  repeatX = 3,
  repeatY = 3,
  size = 160
): PBRTextureSet {
  const [albedoC, bumpC] = getOrCreateCanvases(`grass-${size}`, () => {
    const [aC, aCtx] = makeCanvas(size);
    const [bC, bCtx] = makeCanvas(size);

    const aImg = aCtx.createImageData(size, size);
    const bImg = bCtx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const nMacro = fbm(u, v, 6, 3, 3);
        const nMid = fbm(u, v, 16, 2, 29);
        const nFine = hash2(x, y, 61);

        let r = 70 + nMacro * 34 + (nMid - 0.5) * 20 + (nFine - 0.5) * 14;
        let g = 104 + nMacro * 42 + (nMid - 0.5) * 26 + (nFine - 0.5) * 18;
        let b = 46 + nMacro * 18 + (nMid - 0.5) * 14;

        if (nMacro < 0.28) {
          const t = (0.28 - nMacro) * 1.4;
          r = r * (1 - t) + 92 * t;
          g = g * (1 - t) + 84 * t;
          b = b * (1 - t) + 58 * t;
        }

        const bump = clampByte(105 + nMid * 85 + nFine * 50);
        const i = (y * size + x) * 4;
        aImg.data[i] = clampByte(r);
        aImg.data[i + 1] = clampByte(g);
        aImg.data[i + 2] = clampByte(b);
        aImg.data[i + 3] = 255;

        bImg.data[i] = bump;
        bImg.data[i + 1] = bump;
        bImg.data[i + 2] = bump;
        bImg.data[i + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);

    aCtx.lineWidth = 1;
    bCtx.lineWidth = 1;
    const bladeCount = Math.round(size * 2.2);
    for (let i = 0; i < bladeCount; i++) {
      const x = hash2(i, 1, 7) * size;
      const y = hash2(i, 2, 13) * size;
      const dx = (hash2(i, 3, 19) - 0.5) * 4;
      const dy = -3 - hash2(i, 4, 23) * 5;
      aCtx.strokeStyle =
        i % 3 === 0
          ? 'rgba(130, 158, 78, 0.34)'
          : i % 3 === 1
          ? 'rgba(54, 82, 38, 0.35)'
          : 'rgba(156, 174, 96, 0.28)';
      aCtx.beginPath();
      aCtx.moveTo(x, y);
      aCtx.lineTo(x + dx, y + dy);
      aCtx.stroke();

      bCtx.strokeStyle = i % 2 === 0 ? 'rgba(235,235,235,0.32)' : 'rgba(40,40,40,0.28)';
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x + dx, y + dy);
      bCtx.stroke();
    }
    return [aC, bC];
  });

  return {
    map: finalizeTexture(albedoC, anisotropy, true, repeatX, repeatY),
    bumpMap: finalizeTexture(bumpC, anisotropy, false, repeatX, repeatY),
  };
}

/**
 * Layered natural granite/limestone cliff strata with fissures, top moss lip,
 * deep rock bump map, and matte roughness map.
 */
export function createCliffRockPBR(
  anisotropy: number,
  repeatX = 2,
  repeatY = 1,
  size = 160
): PBRTextureSet {
  const [albedoC, bumpC, roughC] = getOrCreateCanvases(`cliff-${size}`, () => {
    const [aC, aCtx] = makeCanvas(size);
    const [bC, bCtx] = makeCanvas(size);
    const [rC, rCtx] = makeCanvas(size);

    const aImg = aCtx.createImageData(size, size);
    const bImg = bCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const strata = fbm(u * 0.65, v * 3.8, 6, 3, 41);
        const cracks = fbm(u * 2.2, v * 1.4, 10, 2, 73);
        const grain = hash2(x, y, 103);

        const fissure = Math.abs(cracks - 0.5) < 0.036 ? 1 : 0;
        const mossMask = Math.max(0, 1 - v * 5.2 + (strata - 0.5) * 0.75);

        let r = 92 + strata * 52 + (cracks - 0.5) * 32 + (grain - 0.5) * 14 - v * 28;
        let g = 81 + strata * 45 + (cracks - 0.5) * 28 + (grain - 0.5) * 12 - v * 26;
        let b = 70 + strata * 36 + (cracks - 0.5) * 22 + (grain - 0.5) * 10 - v * 22;

        if (fissure) {
          r *= 0.58;
          g *= 0.56;
          b *= 0.55;
        }

        if (mossMask > 0.15) {
          const mt = Math.min(1, (mossMask - 0.15) * 1.5);
          r = r * (1 - mt) + (76 + grain * 18) * mt;
          g = g * (1 - mt) + (108 + grain * 22) * mt;
          b = b * (1 - mt) + (52 + grain * 14) * mt;
        }

        const bump = clampByte(
          118 + (strata - 0.5) * 110 + (cracks - 0.5) * 90 + (grain - 0.5) * 28 - fissure * 85
        );
        const rough = clampByte(226 + (grain - 0.5) * 24 - strata * 18);

        const i = (y * size + x) * 4;
        aImg.data[i] = clampByte(r);
        aImg.data[i + 1] = clampByte(g);
        aImg.data[i + 2] = clampByte(b);
        aImg.data[i + 3] = 255;

        bImg.data[i] = bump;
        bImg.data[i + 1] = bump;
        bImg.data[i + 2] = bump;
        bImg.data[i + 3] = 255;

        rImg.data[i] = rough;
        rImg.data[i + 1] = rough;
        rImg.data[i + 2] = rough;
        rImg.data[i + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    return [aC, bC, rC];
  });

  return {
    map: finalizeTexture(albedoC, anisotropy, true, repeatX, repeatY),
    bumpMap: finalizeTexture(bumpC, anisotropy, false, repeatX, repeatY),
    roughnessMap: finalizeTexture(roughC, anisotropy, false, repeatX, repeatY),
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
  const [albedoC, bumpC] = getOrCreateCanvases(`roof-${style}-${size}`, () => {
    const [aC, aCtx] = makeCanvas(size);
    const [bC, bCtx] = makeCanvas(size);

    const aImg = aCtx.createImageData(size, size);
    const bImg = bCtx.createImageData(size, size);

    const rows = 14;
    const cols = 10;
    const rowH = size / rows;
    const colW = size / cols;
    const seed = style === 'champagne' ? 31 : 47;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      const row = Math.floor(y / rowH);
      const ly = (y - row * rowH) / rowH;
      const off = (row & 1) * (colW * 0.5);

      for (let x = 0; x < size; x++) {
        const u = x / size;
        const sx = (x + off) % size;
        const col = Math.floor(sx / colW);
        const lx = (sx - col * colW) / colW;

        const tileVar = (hash2(col, row, seed) - 0.5) * 20;
        const patina = fbm(u, v, 8, 2, 67);
        const arch = Math.sin(lx * Math.PI);
        const overlapShadow = ly < 0.14 ? 0.72 + (ly / 0.14) * 0.28 : 1.0;

        let r: number;
        let g: number;
        let b: number;
        if (style === 'champagne') {
          r = (210 + tileVar + arch * 16 + (patina - 0.5) * 18) * overlapShadow;
          g = (178 + tileVar * 0.85 + arch * 14 + (patina - 0.5) * 16) * overlapShadow;
          b = (122 + tileVar * 0.6 + arch * 10 + (patina - 0.5) * 14) * overlapShadow;
        } else {
          r = (92 + tileVar * 0.7 + arch * 14 + (patina - 0.5) * 16) * overlapShadow;
          g = (108 + tileVar * 0.8 + arch * 16 + (patina - 0.5) * 18) * overlapShadow;
          b = (132 + tileVar + arch * 18 + (patina - 0.5) * 20) * overlapShadow;
        }

        const bump = clampByte(70 + arch * 115 + ly * 55 + (patina - 0.5) * 24);
        const i = (y * size + x) * 4;
        aImg.data[i] = clampByte(r);
        aImg.data[i + 1] = clampByte(g);
        aImg.data[i + 2] = clampByte(b);
        aImg.data[i + 3] = 255;

        bImg.data[i] = bump;
        bImg.data[i + 1] = bump;
        bImg.data[i + 2] = bump;
        bImg.data[i + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);
    return [aC, bC];
  });

  return {
    map: finalizeTexture(albedoC, anisotropy, true, repeatX, repeatY),
    bumpMap: finalizeTexture(bumpC, anisotropy, false, repeatX, repeatY),
  };
}

/**
 * Natural vertical furrowed tree bark albedo & bump map.
 */
export function createBarkPBR(anisotropy: number, size = 96): PBRTextureSet {
  const [albedoC, bumpC] = getOrCreateCanvases(`bark-${size}`, () => {
    const [aC, aCtx] = makeCanvas(size);
    const [bC, bCtx] = makeCanvas(size);

    const aImg = aCtx.createImageData(size, size);
    const bImg = bCtx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const furrow = fbm(u * 4.5, v * 0.7, 8, 3, 83);
        const grain = hash2(x, y, 59);

        const r = 74 + furrow * 42 + (grain - 0.5) * 12;
        const g = 58 + furrow * 34 + (grain - 0.5) * 10;
        const b = 46 + furrow * 26 + (grain - 0.5) * 8;
        const bump = clampByte(40 + furrow * 195);

        const i = (y * size + x) * 4;
        aImg.data[i] = clampByte(r);
        aImg.data[i + 1] = clampByte(g);
        aImg.data[i + 2] = clampByte(b);
        aImg.data[i + 3] = 255;

        bImg.data[i] = bump;
        bImg.data[i + 1] = bump;
        bImg.data[i + 2] = bump;
        bImg.data[i + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);
    return [aC, bC];
  });

  return {
    map: finalizeTexture(albedoC, anisotropy, true, 1, 2),
    bumpMap: finalizeTexture(bumpC, anisotropy, false, 1, 2),
  };
}

/**
 * Tileable tangent-space water ripple normal map for sunlit specular reflections.
 */
export function createWaterNormalMap(
  anisotropy: number,
  repeatX = 4,
  repeatY = 4,
  size = 96
): THREE.CanvasTexture {
  const [canvas] = getOrCreateCanvases(`waterN-${size}`, () => {
    const [c, ctx] = makeCanvas(size);
    const img = ctx.createImageData(size, size);

    const height = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        height[y * size + x] =
          fbm(u, v, 8, 3, 15) * 0.65 +
          Math.sin(u * Math.PI * 10 + v * Math.PI * 4) * 0.12 +
          Math.cos(v * Math.PI * 12 - u * Math.PI * 6) * 0.1;
      }
    }

    const strength = 2.6;
    for (let y = 0; y < size; y++) {
      const yUp = (y - 1 + size) % size;
      const yDn = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xLt = (x - 1 + size) % size;
        const xRt = (x + 1) % size;
        const dx = (height[y * size + xRt] - height[y * size + xLt]) * strength;
        const dy = (height[yDn * size + x] - height[yUp * size + x]) * strength;
        const nx = -dx;
        const ny = -dy;
        const nz = 1.0;
        const len = Math.hypot(nx, ny, nz);

        const i = (y * size + x) * 4;
        img.data[i] = clampByte(((nx / len) * 0.5 + 0.5) * 255);
        img.data[i + 1] = clampByte(((ny / len) * 0.5 + 0.5) * 255);
        img.data[i + 2] = clampByte(((nz / len) * 0.5 + 0.5) * 255);
        img.data[i + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    return [c];
  });

  return finalizeTexture(canvas, anisotropy, false, repeatX, repeatY);
}

/**
 * Translucent aerated whitewater cascade texture with feathered foam edges.
 */
export function createRealisticWaterfallTexture(
  anisotropy: number,
  size = 160
): THREE.CanvasTexture {
  const [canvas] = getOrCreateCanvases(`waterfall-${size}`, () => {
    const [c, ctx] = makeCanvas(size);
    const img = ctx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const edgeFade = Math.sin(u * Math.PI);
        const streak = fbm(u * 5.0, v * 0.85, 6, 3, 37);
        const fineFoam = fbm(u * 12.0, v * 2.2, 8, 2, 71);
        const foam = Math.max(0, Math.min(1, streak * 0.72 + fineFoam * 0.45));

        const i = (y * size + x) * 4;
        img.data[i] = clampByte(165 + foam * 88);
        img.data[i + 1] = clampByte(216 + foam * 38);
        img.data[i + 2] = clampByte(232 + foam * 22);
        img.data[i + 3] = clampByte(Math.pow(edgeFade, 0.7) * (0.34 + foam * 0.58) * 255);
      }
    }

    ctx.putImageData(img, 0, 0);
    return [c];
  });

  return finalizeTexture(canvas, anisotropy, true, 1, 2);
}

/**
 * Refined carved palace travertine facade with ashlar courses and horizontal stringcourse moldings.
 */
export function createCastleFacadePBR(
  anisotropy: number,
  repeatX = 2,
  repeatY = 2,
  size = 192
): PBRTextureSet {
  const [albedoC, bumpC, roughC] = getOrCreateCanvases(`facade-${size}`, () => {
    const [aC, aCtx] = makeCanvas(size);
    const [bC, bCtx] = makeCanvas(size);
    const [rC, rCtx] = makeCanvas(size);

    const aImg = aCtx.createImageData(size, size);
    const bImg = bCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);

    const mortarF = Math.max(1, size * 0.0042);
    const rows = 12;
    const cols = 6;
    const rowH = size / rows;
    const colW = size / cols;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      const row = Math.floor(y / rowH);
      const localY = y - row * rowH;
      const offset = (row & 1) * (colW * 0.5);
      const isStringcourse = row === 4 || row === 8;

      for (let x = 0; x < size; x++) {
        const u = x / size;
        const sx = (x + offset) % size;
        const col = Math.floor(sx / colW);
        const localX = sx - col * colW;

        const blockTint = (hash2(col, row, 43) - 0.5) * 14;
        const nFine = fbm(u, v, 18, 2, 71);
        const isMortar =
          localY < mortarF ||
          localY > rowH - mortarF ||
          (!isStringcourse && (localX < mortarF || localX > colW - mortarF));

        let r = 240 + blockTint + (nFine - 0.5) * 16;
        let g = 231 + blockTint + (nFine - 0.5) * 15;
        let b = 213 + blockTint * 0.85 + (nFine - 0.5) * 14;

        let bump = 160 + (nFine - 0.5) * 34;
        let rough = 168 + (nFine - 0.5) * 26;

        if (isStringcourse) {
          const band = Math.sin((localY / rowH) * Math.PI);
          r += 10 * band;
          g += 8 * band;
          b += 4 * band;
          bump = 210 + band * 40;
          rough = 145;
        } else if (isMortar) {
          r -= 32;
          g -= 34;
          b -= 32;
          bump = 46;
          rough = 228;
        }

        const i = (y * size + x) * 4;
        aImg.data[i] = clampByte(r);
        aImg.data[i + 1] = clampByte(g);
        aImg.data[i + 2] = clampByte(b);
        aImg.data[i + 3] = 255;

        const bv = clampByte(bump);
        bImg.data[i] = bv;
        bImg.data[i + 1] = bv;
        bImg.data[i + 2] = bv;
        bImg.data[i + 3] = 255;

        const rv = clampByte(rough);
        rImg.data[i] = rv;
        rImg.data[i + 1] = rv;
        rImg.data[i + 2] = rv;
        rImg.data[i + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    return [aC, bC, rC];
  });

  return {
    map: finalizeTexture(albedoC, anisotropy, true, repeatX, repeatY),
    bumpMap: finalizeTexture(bumpC, anisotropy, false, repeatX, repeatY),
    roughnessMap: finalizeTexture(roughC, anisotropy, false, repeatX, repeatY),
  };
}

/**
 * Staggered warm travertine courtyard cobblestones for terraces, stairs, and viaduct decks.
 */
export function createCobblestonePBR(
  anisotropy: number,
  repeatX = 3,
  repeatY = 3,
  size = 192
): PBRTextureSet {
  const [albedoC, bumpC, roughC] = getOrCreateCanvases(`cobble-${size}`, () => {
    const [aC, aCtx] = makeCanvas(size);
    const [bC, bCtx] = makeCanvas(size);
    const [rC, rCtx] = makeCanvas(size);

    const aImg = aCtx.createImageData(size, size);
    const bImg = bCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);

    const groutW = Math.max(1, size * 0.0058);
    const rows = 14;
    const cols = 10;
    const rowH = size / rows;
    const colW = size / cols;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      const row = Math.floor(y / rowH);
      const ly = y - row * rowH;
      const off = (row & 1) * (colW * 0.5);

      for (let x = 0; x < size; x++) {
        const u = x / size;
        const sx = (x + off) % size;
        const col = Math.floor(sx / colW);
        const lx = sx - col * colW;

        const tint = (hash2(col, row, 27) - 0.5) * 26;
        const grain = fbm(u, v, 20, 2, 61);
        const edge = Math.min(lx, colW - lx, ly, rowH - ly);
        const isGrout = edge < groutW;
        const dome = Math.min(1, edge / (rowH * 0.24));

        let r = 214 + tint + (grain - 0.5) * 18;
        let g = 202 + tint * 0.92 + (grain - 0.5) * 16;
        let b = 183 + tint * 0.85 + (grain - 0.5) * 14;

        let bump = 135 + dome * 92 + (grain - 0.5) * 24;
        let rough = 176 + (grain - 0.5) * 32 - dome * 18;

        if (isGrout) {
          r = 128 + grain * 18;
          g = 120 + grain * 18;
          b = 106 + grain * 16;
          bump = 32 + grain * 18;
          rough = 240;
        }

        const i = (y * size + x) * 4;
        aImg.data[i] = clampByte(r);
        aImg.data[i + 1] = clampByte(g);
        aImg.data[i + 2] = clampByte(b);
        aImg.data[i + 3] = 255;

        const bv = clampByte(bump);
        bImg.data[i] = bv;
        bImg.data[i + 1] = bv;
        bImg.data[i + 2] = bv;
        bImg.data[i + 3] = 255;

        const rv = clampByte(rough);
        rImg.data[i] = rv;
        rImg.data[i + 1] = rv;
        rImg.data[i + 2] = rv;
        rImg.data[i + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    return [aC, bC, rC];
  });

  return {
    map: finalizeTexture(albedoC, anisotropy, true, repeatX, repeatY),
    bumpMap: finalizeTexture(bumpC, anisotropy, false, repeatX, repeatY),
    roughnessMap: finalizeTexture(roughC, anisotropy, false, repeatX, repeatY),
  };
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
