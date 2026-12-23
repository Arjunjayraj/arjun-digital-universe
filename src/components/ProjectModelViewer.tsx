import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { ProjectItem } from '../data/portfolioData';
import {
  attachStudioEnvironment,
  detectSoftwareGl,
  scheduleAfterDraw,
} from '../three/webglUtils';

interface ProjectModelViewerProps {
  project: ProjectItem;
  reducedMotion?: boolean;
  heightClass?: string;
}

const DEFAULT_CAM_POS = new THREE.Vector3(0, 1.45, 4.35);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);

export function ProjectModelViewer({
  project,
  reducedMotion = false,
  heightClass = 'h-56',
}: ProjectModelViewerProps) {
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const [wireframe, setWireframe] = useState(false);
  const [autoSpin, setAutoSpin] = useState(!reducedMotion);
  const [contextLost, setContextLost] = useState(false);
  const stateRef = useRef({ wireframe: false, autoSpin: !reducedMotion });
  const resetRef = useRef<(() => void) | null>(null);

  stateRef.current.wireframe = wireframe;
  stateRef.current.autoSpin = autoSpin;

  useEffect(() => {
    setAutoSpin(!reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    const el = viewerRef.current;
    if (!el) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    let scene: THREE.Scene;
    let camera: THREE.PerspectiveCamera;
    let controls: OrbitControls;
    let envTex: THREE.Texture | null = null;
    let frameId = 0;
    let timerId = 0;
    let disposed = false;

    const disposables: Array<{ dispose: () => void }> = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };

    try {
      const w = el.clientWidth || 420;
      const h = el.clientHeight || 224;

      scene = new THREE.Scene();
      scene.background = new THREE.Color('#EAE6DF');

      camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 50);
      camera.position.copy(DEFAULT_CAM_POS);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(w, h);
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
      );

      el.innerHTML = '';
      el.appendChild(renderer.domElement);

      envTex = attachStudioEnvironment(renderer, scene);

      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.08;
      controls.minDistance = 2.4;
      controls.maxDistance = 6.8;

      const hemi = new THREE.HemisphereLight('#FBF8F3', '#C9BFB4', 1.1);
      scene.add(hemi);
      const key = new THREE.DirectionalLight('#FFF4E0', 2.15);
      key.position.set(4, 6.5, 4.5);
      key.castShadow = !isSoftwareGl;
      key.shadow.mapSize.width = 1024;
      key.shadow.mapSize.height = 1024;
      scene.add(key);
      const rim = new THREE.DirectionalLight('#BFD6EB', 0.95);
      rim.position.set(-4.5, 3, -4);
      scene.add(rim);

      // Soft studio floor disc catching grounded contact shadow
      const floorGeo = trackGeo(new THREE.CircleGeometry(3.2, 48));
      const floorMat = new THREE.MeshStandardMaterial({
        color: '#E6E0D6',
        roughness: 0.92,
        metalness: 0.02,
      });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -1.25;
      floor.receiveShadow = true;
      scene.add(floor);

      const mainGroup = new THREE.Group();
      const matGold = new THREE.MeshStandardMaterial({
        color: '#CFA968',
        roughness: 0.22,
        metalness: 0.9,
        envMapIntensity: 1.35,
      });
      const matGlass = new THREE.MeshPhysicalMaterial({
        color: '#DDEBF2',
        roughness: 0.06,
        metalness: 0.08,
        transparent: true,
        opacity: 0.56,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.6,
      });
      const matSage = new THREE.MeshStandardMaterial({
        color: '#5C7C5E',
        roughness: 0.58,
        metalness: 0.12,
      });
      const matLav = new THREE.MeshStandardMaterial({
        color: '#8D84A8',
        roughness: 0.52,
        metalness: 0.18,
      });
      const matCobalt = new THREE.MeshStandardMaterial({
        color: '#3D5D88',
        roughness: 0.34,
        metalness: 0.45,
      });
      const matIvory = new THREE.MeshStandardMaterial({
        color: '#F2ECE1',
        roughness: 0.68,
        metalness: 0.04,
      });
      const matRock = new THREE.MeshStandardMaterial({
        color: '#736558',
        roughness: 0.92,
        metalness: 0.03,
      });
      disposables.push(
        floorMat,
        matGold,
        matGlass,
        matSage,
        matLav,
        matCobalt,
        matIvory,
        matRock
      );

      switch (project.modelType) {
        case 'neural': {
          const core = new THREE.Mesh(
            trackGeo(new THREE.IcosahedronGeometry(0.82, 1)),
            matGlass
          );
          const ring1 = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(1.24, 0.04, 12, 48)),
            matGold
          );
          const ring2 = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(1.45, 0.032, 12, 48)),
            matLav
          );
          ring2.rotation.x = Math.PI / 3;
          const inner = new THREE.Mesh(
            trackGeo(new THREE.OctahedronGeometry(0.38, 0)),
            matGold
          );
          mainGroup.add(core, ring1, ring2, inner);

          const satGeo = trackGeo(new THREE.SphereGeometry(0.11, 12, 12));
          for (let i = 0; i < 4; i++) {
            const ang = (i / 4) * Math.PI * 2;
            const sat = new THREE.Mesh(
              satGeo,
              i % 2 === 0 ? matCobalt : matSage
            );
            sat.position.set(
              Math.cos(ang) * 1.35,
              (i % 2 === 0 ? 1 : -1) * 0.42,
              Math.sin(ang) * 1.35
            );
            mainGroup.add(sat);
          }
          break;
        }
        case 'commerce': {
          const box = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(1.08, 1.08, 1.08)),
            matGlass
          );
          const frame = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(1.16, 0.05, 10, 4)),
            matGold
          );
          frame.rotation.z = Math.PI / 4;
          const orb = new THREE.Mesh(
            trackGeo(new THREE.OctahedronGeometry(0.42, 0)),
            matGold
          );
          const base = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.95, 1.12, 0.14, 16)),
            matIvory
          );
          base.position.y = -0.86;
          mainGroup.add(box, frame, orb, base);

          const pkgGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.28, 0.28));
          [
            [-0.95, 0.55, 0.5, matSage],
            [0.95, 0.35, -0.45, matLav],
            [0.2, 0.95, -0.5, matCobalt],
          ].forEach(([px, py, pz, mat]) => {
            const pkg = new THREE.Mesh(pkgGeo, mat as THREE.Material);
            pkg.position.set(px as number, py as number, pz as number);
            pkg.rotation.set(0.3, 0.6, 0.2);
            mainGroup.add(pkg);
          });
          break;
        }
        case 'shelf': {
          const slabGeo = trackGeo(new THREE.BoxGeometry(2.15, 0.1, 0.9));
          const pillarGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 10));
          const itemGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.34, 0.48));
          const itemMats = [matSage, matGold, matLav, matCobalt];

          [-0.75, 0, 0.75].forEach((sy, rIdx) => {
            const slab = new THREE.Mesh(slabGeo, matIvory);
            slab.position.y = sy;
            mainGroup.add(slab);
            if (rIdx < 2) {
              for (let c = 0; c < 4; c++) {
                if ((rIdx + c) % 5 === 3) continue;
                const item = new THREE.Mesh(
                  itemGeo,
                  itemMats[(rIdx + c) % itemMats.length]
                );
                item.position.set(-0.72 + c * 0.48, sy + 0.22, 0);
                mainGroup.add(item);
              }
            }
          });
          [
            [-0.98, -0.36],
            [0.98, -0.36],
            [-0.98, 0.36],
            [0.98, 0.36],
          ].forEach(([px, pz]) => {
            const post = new THREE.Mesh(pillarGeo, matGold);
            post.position.set(px, 0, pz);
            mainGroup.add(post);
          });
          break;
        }
        case 'sanctuary': {
          const rock = new THREE.Mesh(
            trackGeo(new THREE.ConeGeometry(1.12, 1.35, 10)),
            matRock
          );
          rock.rotation.x = Math.PI;
          rock.position.y = -0.78;
          const cap = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(1.18, 1.05, 0.22, 12)),
            matSage
          );
          cap.position.y = -0.02;
          const keep = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.38, 0.46, 0.92, 10)),
            matIvory
          );
          keep.position.y = 0.54;
          const spire = new THREE.Mesh(
            trackGeo(new THREE.ConeGeometry(0.46, 0.85, 10)),
            matCobalt
          );
          spire.position.y = 1.4;
          const halo = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(1.38, 0.035, 10, 40)),
            matGold
          );
          halo.rotation.x = Math.PI / 2.3;
          halo.position.y = 0.25;
          mainGroup.add(rock, cap, keep, spire, halo);
          break;
        }
        case 'database': {
          const discGeo = trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 0.28, 28));
          [-0.62, 0, 0.62].forEach((dy, idx) => {
            const disc = new THREE.Mesh(discGeo, idx === 1 ? matGold : matGlass);
            disc.position.y = dy;
            mainGroup.add(disc);
          });
          const rodGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 1.65, 8));
          for (let r = 0; r < 4; r++) {
            const ang = (r / 4) * Math.PI * 2 + Math.PI / 4;
            const rod = new THREE.Mesh(rodGeo, matCobalt);
            rod.position.set(Math.cos(ang) * 0.72, 0, Math.sin(ang) * 0.72);
            mainGroup.add(rod);
          }
          const orbit = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(1.28, 0.03, 8, 40)),
            matGold
          );
          orbit.rotation.x = Math.PI / 2.5;
          mainGroup.add(orbit);
          break;
        }
        case 'cloud': {
          for (let i = 0; i < 3; i++) {
            const layer = new THREE.Mesh(
              trackGeo(
                new THREE.CylinderGeometry(1.02 - i * 0.2, 1.1 - i * 0.2, 0.26, 6)
              ),
              i === 1 ? matGold : matSage
            );
            layer.position.y = (i - 1) * 0.52;
            mainGroup.add(layer);
          }
          const pillarGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.25, 8));
          for (let p = 0; p < 3; p++) {
            const ang = (p / 3) * Math.PI * 2;
            const pillar = new THREE.Mesh(pillarGeo, matIvory);
            pillar.position.set(Math.cos(ang) * 0.68, 0, Math.sin(ang) * 0.68);
            mainGroup.add(pillar);
          }
          const crown = new THREE.Mesh(
            trackGeo(new THREE.OctahedronGeometry(0.28, 0)),
            matGlass
          );
          crown.position.y = 0.98;
          mainGroup.add(crown);
          break;
        }
        case 'analytics': {
          const plinth = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(2.2, 0.14, 1.0)),
            matIvory
          );
          plinth.position.y = -0.85;
          mainGroup.add(plinth);
          const heights = [0.55, 0.95, 0.72, 1.32, 1.62];
          const mats = [matSage, matLav, matSage, matCobalt, matGold];
          heights.forEach((bh, idx) => {
            const bar = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(0.3, bh, 0.4)),
              mats[idx]
            );
            bar.position.set(-0.76 + idx * 0.38, -0.78 + bh / 2, 0);
            mainGroup.add(bar);
          });
          const trendArc = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(1.18, 0.035, 10, 32, Math.PI * 0.75)),
            matGold
          );
          trendArc.rotation.z = Math.PI * 0.12;
          trendArc.position.set(0, 0.05, 0.34);
          mainGroup.add(trendArc);
          break;
        }
        case 'mobile':
        default: {
          const body = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(1.02, 1.85, 0.12)),
            matIvory
          );
          const frame = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(1.08, 1.91, 0.08)),
            matGold
          );
          const screen = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.88, 1.62, 0.13)),
            matGlass
          );
          mainGroup.add(frame, body, screen);

          [
            [0.12, 0.42, 0.28, matCobalt],
            [-0.1, 0.0, 0.42, matSage],
            [0.08, -0.45, 0.56, matLav],
          ].forEach(([cx, cy, cz, mat]) => {
            const card = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(0.76, 0.3, 0.05)),
              mat as THREE.Material
            );
            card.position.set(cx as number, cy as number, cz as number);
            mainGroup.add(card);
          });
          break;
        }
      }

      mainGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      scene.add(mainGroup);

      resetRef.current = () => {
        camera.position.copy(DEFAULT_CAM_POS);
        controls.target.copy(DEFAULT_TARGET);
        mainGroup.rotation.set(0, 0, 0);
        controls.update();
      };

      const handleLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleRestored = () => {
        setContextLost(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleRestored);

      const onResize = () => {
        if (!el || disposed) return;
        const nw = el.clientWidth || 420;
        const nh = el.clientHeight || 224;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      };
      window.addEventListener('resize', onResize);

      const clock = new THREE.Clock();
      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        mainGroup.traverse((obj) => {
          if (
            obj instanceof THREE.Mesh &&
            obj.material &&
            'wireframe' in obj.material
          ) {
            (obj.material as THREE.MeshStandardMaterial).wireframe =
              stateRef.current.wireframe;
          }
        });
        if (stateRef.current.autoSpin) {
          mainGroup.rotation.y += dt * 0.52;
        }
        controls.update();
        renderer.render(scene, camera);

        if (isSoftwareGl) {
          scheduleAfterDraw(renderer, tick, (id) => {
            timerId = id;
          });
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      tick();

      return () => {
        disposed = true;
        resetRef.current = null;
        cancelAnimationFrame(frameId);
        window.clearTimeout(timerId);
        window.removeEventListener('resize', onResize);
        renderer.domElement.removeEventListener('webglcontextlost', handleLost);
        renderer.domElement.removeEventListener(
          'webglcontextrestored',
          handleRestored
        );
        controls.dispose();
        disposables.forEach((d) => d.dispose());
        if (envTex) envTex.dispose();
        renderer.dispose();
      };
    } catch {
      setContextLost(true);
      return undefined;
    }
  }, [project.id, project.modelType]);

  return (
    <div className="rounded-md overflow-hidden border border-champagne-gold/45 bg-powder-blue/40 flex flex-col">
      {contextLost ? (
        <div
          className={`w-full ${heightClass} sky-backdrop flex flex-col items-center justify-center gap-2 p-4 text-center`}
        >
          <span
            className="material-symbols-outlined text-primary text-3xl"
            aria-hidden="true"
          >
            deployed_code
          </span>
          <span className="font-headline text-base font-semibold text-on-surface">
            {project.title}
          </span>
          <span className="font-label text-xs text-on-surface-variant">
            {project.category}
          </span>
        </div>
      ) : (
        <div
          ref={viewerRef}
          className={`w-full ${heightClass} cursor-grab active:cursor-grabbing`}
          aria-label={`Interactive 3D model for ${project.title}`}
        />
      )}
      <div className="px-4 py-2 bg-surface-container-low/90 border-t border-outline-variant/40 flex items-center justify-between gap-2">
        <span className="font-label text-xs text-on-surface-variant truncate">
          Drag · Scroll to zoom
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => resetRef.current?.()}
            className="px-2.5 py-1 rounded-full font-label text-xs border bg-surface-container border-outline-variant/60 text-on-surface hover:bg-primary-container transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => setWireframe((v) => !v)}
            aria-pressed={wireframe}
            className={`px-2.5 py-1 rounded-full font-label text-xs border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              wireframe
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container border-outline-variant/60 text-on-surface hover:bg-primary-container'
            }`}
          >
            Wireframe
          </button>
          <button
            type="button"
            onClick={() => setAutoSpin((v) => !v)}
            aria-pressed={autoSpin}
            className={`px-2.5 py-1 rounded-full font-label text-xs border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              autoSpin
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container border-outline-variant/60 text-on-surface hover:bg-primary-container'
            }`}
          >
            {autoSpin ? 'Spin' : 'Paused'}
          </button>
        </div>
      </div>
    </div>
  );
}
