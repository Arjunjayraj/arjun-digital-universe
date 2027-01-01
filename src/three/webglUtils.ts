import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

let cachedSoftwareGl: boolean | null = null;

function checkGlRendererString(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

/**
 * Inspect an already-created Three.js WebGLRenderer context without creating
 * a throwaway WebGL context (avoids 300-600ms macOS/mobile GPU stall).
 */
export function detectSoftwareGlFromRenderer(renderer: THREE.WebGLRenderer): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  try {
    cachedSoftwareGl = checkGlRendererString(renderer.getContext());
    return cachedSoftwareGl;
  } catch {
    return false;
  }
}

export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    cachedSoftwareGl = checkGlRendererString(gl);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export function attachStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): THREE.Texture | null {
  try {
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const env = new RoomEnvironment();
    const renderTarget = pmremGenerator.fromScene(env, 0.04);
    scene.environment = renderTarget.texture;
    env.dispose();
    pmremGenerator.dispose();
    return renderTarget.texture;
  } catch {
    return null;
  }
}

let cachedSkyEnvData: Uint8Array | null = null;

function buildSkyEnvData(w: number, h: number): Uint8Array {
  if (cachedSkyEnvData) return cachedSkyEnvData;
  const data = new Uint8Array(w * h * 4);
  const sunDx = -0.68;
  const sunDy = 0.34;
  const sunDz = 0.65;
  const sunLen = Math.hypot(sunDx, sunDy, sunDz);
  const sx = sunDx / sunLen;
  const sy = sunDy / sunLen;
  const sz = sunDz / sunLen;

  for (let y = 0; y < h; y++) {
    const v = 1 - y / (h - 1); // 1 top -> 0 bottom
    const phi = (1 - v) * Math.PI;
    const sinP = Math.sin(phi);
    const dy = Math.cos(phi);

    for (let x = 0; x < w; x++) {
      const theta = (x / w) * Math.PI * 2;
      const dx = sinP * Math.cos(theta);
      const dz = sinP * Math.sin(theta);

      let r: number;
      let g: number;
      let b: number;
      if (dy >= 0) {
        const t = Math.pow(Math.max(0, Math.min(1, dy)), 0.58);
        // Horizon warm cream -> zenith sunlit azure
        r = 0.94 + (0.26 - 0.94) * t;
        g = 0.89 + (0.48 - 0.89) * t;
        b = 0.8 + (0.8 - 0.8) * t;
      } else {
        const t = Math.min(1, -dy * 2.2);
        // Horizon -> warm cloud bounce below
        r = 0.94 + (0.72 - 0.94) * t;
        g = 0.89 + (0.69 - 0.89) * t;
        b = 0.8 + (0.65 - 0.8) * t;
      }

      const sunDot = Math.max(0, dx * sx + dy * sy + dz * sz);
      const halo = Math.pow(sunDot, 10) * 0.45 + Math.pow(sunDot, 48) * 0.65;
      r = Math.min(1, r + halo * 1.0);
      g = Math.min(1, g + halo * 0.92);
      b = Math.min(1, b + halo * 0.72);

      const i = (y * w + x) * 4;
      data[i] = Math.round(r * 255);
      data[i + 1] = Math.round(g * 255);
      data[i + 2] = Math.round(b * 255);
      data[i + 3] = 255;
    }
  }
  cachedSkyEnvData = data;
  return data;
}

/**
 * Attaches a 0.2ms 64×32 equirectangular sky DataTexture as scene.environment —
 * crisp sunlit sky/horizon/sun reflections on gold, glass, water & limestone with
 * ZERO PMREMGenerator shader compile and ZERO cubemap render pass stall.
 */
export function attachOutdoorSkyEnvironment(
  _renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): THREE.Texture | null {
  try {
    const w = 64;
    const h = 32;
    const data = buildSkyEnvData(w, h);
    const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    scene.environment = tex;
    return tex;
  } catch {
    return null;
  }
}

export function scheduleAfterDraw(
  renderer: THREE.WebGLRenderer,
  onDone: () => void,
  registerTimer: (id: number) => void
): void {
  try {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          registerTimer(window.setTimeout(poll, 5));
        } else {
          if (sync) gl.deleteSync(sync);
          registerTimer(window.setTimeout(onDone, 80));
        }
      };
      registerTimer(window.setTimeout(poll, 5));
      return;
    }
  } catch {
    // Fallback if WebGL1 context without fenceSync
  }
  registerTimer(window.setTimeout(onDone, 80));
}
