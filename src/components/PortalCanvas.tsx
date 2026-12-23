import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  attachOutdoorSkyEnvironment,
  detectSoftwareGl,
  scheduleAfterDraw,
} from '../three/webglUtils';
import {
  createLimestonePBR,
  createSparkleTexture,
  disposePBRSet,
} from '../three/proceduralTextures';

export function PortalCanvas() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    let scene: THREE.Scene;
    let camera: THREE.PerspectiveCamera;
    let envTex: THREE.Texture | null = null;
    let frameId = 0;
    let timerId = 0;
    let disposed = false;

    const disposables: Array<{ dispose: () => void }> = [];

    try {
      const w = el.clientWidth || 380;
      const h = el.clientHeight || 208;

      scene = new THREE.Scene();
      scene.background = new THREE.Color('#DCE6EE');
      scene.fog = new THREE.Fog('#EADFD6', 9, 26);

      camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 60);
      camera.position.set(0, 2.35, 7.2);
      camera.lookAt(0, 1.5, 0);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));

      el.innerHTML = '';
      el.appendChild(renderer.domElement);

      envTex = attachOutdoorSkyEnvironment(renderer, scene);
      const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy() || 1);

      const limestone = createLimestonePBR(maxAniso, 2, 2);
      const sparkleTex = createSparkleTexture();
      disposables.push({ dispose: () => disposePBRSet(limestone) }, sparkleTex);

      scene.add(new THREE.HemisphereLight('#E6F1FC', '#D9C2B0', 1.1));
      const sun = new THREE.DirectionalLight('#FFF3DC', 2.4);
      sun.position.set(-4.5, 7.5, 5.5);
      sun.castShadow = !isSoftwareGl;
      sun.shadow.mapSize.width = 1024;
      sun.shadow.mapSize.height = 1024;
      scene.add(sun);

      const portalLight = new THREE.PointLight('#BCE6FA', 4.5, 10, 1.6);
      portalLight.position.set(0, 1.7, 1.1);
      scene.add(portalLight);

      const matLimestone = new THREE.MeshStandardMaterial({
        map: limestone.map,
        bumpMap: limestone.bumpMap,
        bumpScale: 0.06,
        roughnessMap: limestone.roughnessMap,
        color: '#FAF3E8',
        roughness: 0.72,
        metalness: 0.04,
      });
      const matGold = new THREE.MeshStandardMaterial({
        color: '#D2AD6C',
        roughness: 0.22,
        metalness: 0.88,
      });
      const veilMat = new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            vec2 p = vUv * 2.0 - 1.0;
            float r = length(p);
            float a = atan(p.y, p.x);
            float swirl = sin(r * 13.0 - uTime * 2.2 + a * 3.0) * 0.5 + 0.5;
            float ring = smoothstep(0.76, 0.92, r) * (1.0 - smoothstep(0.95, 1.0, r));
            vec3 col = mix(vec3(0.42, 0.70, 0.86), vec3(0.99, 0.95, 0.88), swirl * 0.65);
            col = mix(col, vec3(0.95, 0.82, 0.55), ring);
            float alpha = (1.0 - smoothstep(0.88, 1.0, r)) * 0.88;
            gl_FragColor = vec4(col, alpha);
          }
        `,
      });
      disposables.push(matLimestone, matGold, veilMat);

      const portal = new THREE.Group();

      const baseGeo = new THREE.CylinderGeometry(2.65, 2.25, 0.42, 32);
      const stepGeo = new THREE.CylinderGeometry(2.15, 2.3, 0.18, 32);
      const archGeo = new THREE.TorusGeometry(1.5, 0.18, 18, 48, Math.PI);
      const innerArchGeo = new THREE.TorusGeometry(1.3, 0.06, 12, 40, Math.PI);
      const colGeo = new THREE.CylinderGeometry(0.19, 0.24, 1.35, 18);
      const capGeo = new THREE.CylinderGeometry(0.28, 0.21, 0.16, 18);
      const veilGeo = new THREE.CircleGeometry(1.3, 36);
      disposables.push(baseGeo, stepGeo, archGeo, innerArchGeo, colGeo, capGeo, veilGeo);

      const base = new THREE.Mesh(baseGeo, matLimestone);
      base.receiveShadow = true;
      base.castShadow = true;
      const step = new THREE.Mesh(stepGeo, matLimestone);
      step.position.y = 0.26;
      step.receiveShadow = true;
      portal.add(base, step);

      const arch = new THREE.Mesh(archGeo, matGold);
      arch.position.y = 1.5;
      arch.castShadow = true;
      const innerArch = new THREE.Mesh(innerArchGeo, matLimestone);
      innerArch.position.y = 1.5;
      portal.add(arch, innerArch);

      [-1.5, 1.5].forEach((px) => {
        const col = new THREE.Mesh(colGeo, matLimestone);
        col.position.set(px, 0.9, 0);
        col.castShadow = true;
        const cap = new THREE.Mesh(capGeo, matGold);
        cap.position.set(px, 1.55, 0);
        portal.add(col, cap);
      });

      const veil = new THREE.Mesh(veilGeo, veilMat);
      veil.position.y = 1.5;
      portal.add(veil);

      // Drifting golden light motes around the portal
      const moteCount = 36;
      const moteGeo = new THREE.BufferGeometry();
      const motePos = new Float32Array(moteCount * 3);
      for (let i = 0; i < moteCount; i++) {
        const ang = (i / moteCount) * Math.PI * 2;
        const rad = 0.8 + (i % 4) * 0.45;
        motePos[i * 3] = Math.cos(ang) * rad;
        motePos[i * 3 + 1] = 0.6 + (i % 5) * 0.55;
        motePos[i * 3 + 2] = Math.sin(ang) * rad * 0.7;
      }
      moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
      const moteMat = new THREE.PointsMaterial({
        map: sparkleTex,
        color: '#FFE6A8',
        size: 0.24,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const motes = new THREE.Points(moteGeo, moteMat);
      portal.add(motes);
      disposables.push(moteGeo, moteMat);

      scene.add(portal);

      const onLost = (e: Event) => {
        e.preventDefault();
        setFallback(true);
      };
      const onRestored = () => setFallback(false);
      renderer.domElement.addEventListener('webglcontextlost', onLost);
      renderer.domElement.addEventListener('webglcontextrestored', onRestored);

      const onResize = () => {
        if (!el || disposed) return;
        const nw = el.clientWidth || 380;
        const nh = el.clientHeight || 208;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      };
      window.addEventListener('resize', onResize);

      const clock = new THREE.Clock();
      const animate = () => {
        if (disposed) return;
        const t = clock.getElapsedTime();
        veilMat.uniforms.uTime.value = t;
        portal.rotation.y = Math.sin(t * 0.35) * 0.32;
        motes.rotation.y = t * 0.22;
        renderer.render(scene, camera);

        if (isSoftwareGl) {
          scheduleAfterDraw(renderer, animate, (id) => {
            timerId = id;
          });
        } else {
          frameId = requestAnimationFrame(animate);
        }
      };
      animate();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        window.clearTimeout(timerId);
        window.removeEventListener('resize', onResize);
        renderer.domElement.removeEventListener('webglcontextlost', onLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
        disposables.forEach((d) => d.dispose());
        if (envTex) envTex.dispose();
        renderer.dispose();
      };
    } catch {
      setFallback(true);
      return undefined;
    }
  }, []);

  if (fallback) {
    return (
      <div className="w-full h-52 rounded-md overflow-hidden border border-champagne-gold/40 sky-backdrop-warm flex flex-col items-center justify-center gap-2 p-4 text-center">
        <span className="material-symbols-outlined text-primary text-3xl" aria-hidden="true">
          auto_awesome
        </span>
        <span className="font-headline text-base font-semibold text-on-surface">
          The Contact Portal
        </span>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-52 rounded-md overflow-hidden border border-champagne-gold/40"
      aria-label="3D Glowing Contact Portal"
    />
  );
}
