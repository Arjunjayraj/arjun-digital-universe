import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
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

/**
 * Generates an outdoor sunlit sky IBL cubemap via PMREMGenerator so glass domes,
 * brushed champagne gold, water pools, and limestone reflect authentic sky, horizon,
 * solar specular highlights, and warm cloud bounce underneath.
 */
export function attachOutdoorSkyEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): THREE.Texture | null {
  try {
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();

    const envScene = new THREE.Scene();

    const domeGeo = new THREE.SphereGeometry(30, 32, 20);
    const domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uSunDir: { value: new THREE.Vector3(-0.68, 0.34, 0.65).normalize() },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 zenith = vec3(0.24, 0.46, 0.78);
          vec3 horizon = vec3(0.95, 0.89, 0.80);
          vec3 cloudBounce = vec3(0.76, 0.72, 0.68);
          vec3 col = h >= 0.0
            ? mix(horizon, zenith, pow(clamp(h, 0.0, 1.0), 0.58))
            : mix(horizon, cloudBounce, clamp(-h * 2.2, 0.0, 1.0));
          float sun = max(dot(d, uSunDir), 0.0);
          col += vec3(1.0, 0.91, 0.72) * pow(sun, 18.0) * 1.6;
          col += vec3(1.0, 0.96, 0.86) * pow(sun, 240.0) * 4.5;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const dome = new THREE.Mesh(domeGeo, domeMat);
    envScene.add(dome);

    // Subtle softbox-like cloud light cards for realistic architectural specular rolloff
    const cardGeo = new THREE.PlaneGeometry(14, 7);
    const cardMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.8, 1.72, 1.56),
      side: THREE.DoubleSide,
    });
    const card1 = new THREE.Mesh(cardGeo, cardMat);
    card1.position.set(-14, 10, 12);
    card1.lookAt(0, 0, 0);
    envScene.add(card1);

    const card2Mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.15, 1.32, 1.55),
      side: THREE.DoubleSide,
    });
    const card2 = new THREE.Mesh(cardGeo, card2Mat);
    card2.position.set(14, 8, -10);
    card2.lookAt(0, 0, 0);
    envScene.add(card2);

    const renderTarget = pmremGenerator.fromScene(envScene, 0.035);
    scene.environment = renderTarget.texture;

    domeGeo.dispose();
    domeMat.dispose();
    cardGeo.dispose();
    cardMat.dispose();
    card2Mat.dispose();
    pmremGenerator.dispose();

    return renderTarget.texture;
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
