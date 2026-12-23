import { useEffect, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  INTRO_CAMERA,
  ISLANDS,
  OVERVIEW_CAMERA,
  SKILLS_ORBIT,
  type IslandId,
  type TimeOfDay,
} from '../data/portfolioData';
import {
  createBarkPBR,
  createCastleFacadePBR,
  createCliffRockPBR,
  createCobblestonePBR,
  createGothicWindowTexture,
  createLimestonePBR,
  createMeadowGrassPBR,
  createPetalTexture,
  createRealisticWaterfallTexture,
  createRoofTilePBR,
  createSoftCloudTexture,
  createSparkleTexture,
  createWaterNormalMap,
  disposePBRSet,
} from '../three/proceduralTextures';
import {
  attachOutdoorSkyEnvironment,
  detectSoftwareGl,
  scheduleAfterDraw,
} from '../three/webglUtils';

interface AetherWorldCanvasProps {
  entered: boolean;
  activeIslandId: IslandId | null;
  onSelectIsland: (id: IslandId) => void;
  reducedMotion: boolean;
  onSceneReady: () => void;
  onHoverIsland: (id: IslandId | null) => void;
  timeOfDay: TimeOfDay;
  selectedSkillIdx: number | null;
  onSelectSkill: (idx: number | null) => void;
  tourActive: boolean;
  onTourStopChange?: (id: IslandId) => void;
  compassNeedleRef?: RefObject<HTMLDivElement | null>;
}

interface CameraAnim {
  endPos: THREE.Vector3;
  endLook: THREE.Vector3;
  active: boolean;
}

interface FloatingOrb {
  mesh: THREE.Object3D;
  baseY: number;
  speed: number;
  phase: number;
  orbitAngle?: number;
  orbitRadius?: number;
  parentGroup?: THREE.Group;
  skillIndex?: number;
}

// Physically-calibrated lighting & atmospheric presets matching the hero travertine artwork
const SKY_PRESETS: Record<
  TimeOfDay,
  {
    bg: string;
    fog: string;
    fogDensity: number;
    top: string;
    mid: string;
    rose: string;
    horizon: string;
    sunDir: [number, number, number];
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    sunColor: string;
    sunIntensity: number;
    fillColor: string;
    fillIntensity: number;
    exposure: number;
    envIntensity: number;
    windowEmissive: number;
    accentLightIntensity: number;
    cloudTint: string;
    cloudOpacity: number;
    rayOpacity: number;
    nightMix: number;
    starOpacity: number;
    fireflyOpacity: number;
    oceanColor: string;
  }
> = {
  day: {
    bg: '#8FB2D6',
    fog: '#EDE2D6',
    fogDensity: 0.0044,
    top: '#3B6EA8',
    mid: '#7FA9D6',
    rose: '#E8D1CE',
    horizon: '#F7EBD8',
    sunDir: [-0.72, 0.34, -0.60],
    hemiSky: '#DCEBFF',
    hemiGround: '#CBB89E',
    hemiIntensity: 0.95,
    sunColor: '#FFF3DC',
    sunIntensity: 2.65,
    fillColor: '#9BC0E8',
    fillIntensity: 0.65,
    exposure: 1.08,
    envIntensity: 0.9,
    windowEmissive: 0.65,
    accentLightIntensity: 1.6,
    cloudTint: '#FAF3EA',
    cloudOpacity: 0.56,
    rayOpacity: 0.06,
    nightMix: 0,
    starOpacity: 0,
    fireflyOpacity: 0.14,
    oceanColor: '#3B7EA1',
  },
  sunset: {
    bg: '#B88488',
    fog: '#E7B49A',
    fogDensity: 0.0054,
    top: '#2D2856',
    mid: '#87547E',
    rose: '#DF8A79',
    horizon: '#FFD79E',
    sunDir: [-0.88, 0.11, -0.46],
    hemiSky: '#F5BA9E',
    hemiGround: '#7B566E',
    hemiIntensity: 0.78,
    sunColor: '#FFC478',
    sunIntensity: 2.95,
    fillColor: '#8B87C4',
    fillIntensity: 0.58,
    exposure: 1.12,
    envIntensity: 0.68,
    windowEmissive: 2.1,
    accentLightIntensity: 5.5,
    cloudTint: '#F5CEB8',
    cloudOpacity: 0.6,
    rayOpacity: 0.14,
    nightMix: 0.25,
    starOpacity: 0.22,
    fireflyOpacity: 0.68,
    oceanColor: '#3C5B7A',
  },
  night: {
    bg: '#0E1730',
    fog: '#19223E',
    fogDensity: 0.0046,
    top: '#060A18',
    mid: '#122044',
    rose: '#282C58',
    horizon: '#403F6B',
    sunDir: [0.62, 0.44, -0.65],
    hemiSky: '#6886CF',
    hemiGround: '#242038',
    hemiIntensity: 0.52,
    sunColor: '#B8CEFF',
    sunIntensity: 1.25,
    fillColor: '#415596',
    fillIntensity: 0.38,
    exposure: 0.96,
    envIntensity: 0.32,
    windowEmissive: 3.1,
    accentLightIntensity: 8.5,
    cloudTint: '#59638A',
    cloudOpacity: 0.42,
    rayOpacity: 0.02,
    nightMix: 1,
    starOpacity: 0.92,
    fireflyOpacity: 0.92,
    oceanColor: '#132642',
  },
};

const _projVec = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function seededNoise(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function sculptOrganicIslandTop(
  geo: THREE.CylinderGeometry,
  seedOffset: number,
  radius: number
): THREE.CylinderGeometry {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > radius * 0.32) {
      const ang = Math.atan2(z, x);
      const lobe =
        Math.sin(ang * 4 + seedOffset) * 0.1 +
        Math.cos(ang * 7 - seedOffset * 1.4) * 0.065 +
        Math.sin(ang * 11 + seedOffset * 2.1) * 0.03;
      const factor = 1 + lobe;
      pos.setX(i, x * factor);
      pos.setZ(i, z * factor);
      if (y > 0) {
        pos.setY(i, y + Math.sin(ang * 3 + seedOffset) * 0.055);
      }
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function sculptCraggyConeGeometry(
  geo: THREE.ConeGeometry,
  seedOffset: number,
  radius: number
): THREE.ConeGeometry {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.05) {
      const angle = Math.atan2(z, x);
      const ridge =
        Math.sin(angle * 5 + seedOffset) * 0.18 +
        Math.cos(angle * 9 - seedOffset * 1.7 + y * 0.65) * 0.11 +
        Math.sin(y * 1.65 + seedOffset * 0.5) * 0.09 +
        Math.cos(angle * 13 + y * 2.1) * 0.045;
      const scale = 1 + ridge * Math.min(1, r / (radius * 0.4));
      pos.setX(i, x * scale);
      pos.setZ(i, z * scale);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function AetherWorldCanvas({
  entered,
  activeIslandId,
  onSelectIsland,
  reducedMotion,
  onSceneReady,
  onHoverIsland,
  timeOfDay,
  selectedSkillIdx,
  onSelectSkill,
  tourActive,
  onTourStopChange,
  compassNeedleRef,
}: AetherWorldCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelLayerRef = useRef<HTMLDivElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);

  const callbacksRef = useRef({
    onSelectIsland,
    onSceneReady,
    onHoverIsland,
    onSelectSkill,
    onTourStopChange,
    compassNeedleRef,
  });
  callbacksRef.current = {
    onSelectIsland,
    onSceneReady,
    onHoverIsland,
    onSelectSkill,
    onTourStopChange,
    compassNeedleRef,
  };

  const stateRef = useRef<{
    entered: boolean;
    activeIslandId: IslandId | null;
    reducedMotion: boolean;
    timeOfDay: TimeOfDay;
    selectedSkillIdx: number | null;
    tourActive: boolean;
    tourIndex: number;
    tourTimer: number;
    camera: THREE.PerspectiveCamera | null;
    controls: OrbitControls | null;
    cameraAnim: CameraAnim | null;
    hoveredId: IslandId | null;
    islandGroups: Partial<Record<IslandId, THREE.Group>>;
  }>({
    entered,
    activeIslandId,
    reducedMotion,
    timeOfDay,
    selectedSkillIdx,
    tourActive,
    tourIndex: 0,
    tourTimer: 0,
    camera: null,
    controls: null,
    cameraAnim: null,
    hoveredId: null,
    islandGroups: {},
  });

  stateRef.current.entered = entered;
  stateRef.current.activeIslandId = activeIslandId;
  stateRef.current.reducedMotion = reducedMotion;
  stateRef.current.timeOfDay = timeOfDay;
  stateRef.current.selectedSkillIdx = selectedSkillIdx;
  if (stateRef.current.tourActive !== tourActive) {
    stateRef.current.tourActive = tourActive;
    stateRef.current.tourTimer = 0;
    if (tourActive) {
      const idx = activeIslandId
        ? Math.max(0, ISLANDS.findIndex((i) => i.id === activeIslandId))
        : 0;
      stateRef.current.tourIndex = idx;
      callbacksRef.current.onTourStopChange?.(ISLANDS[idx].id);
    }
  }

  useEffect(() => {
    const st = stateRef.current;
    if (!st.camera || !st.controls) return;

    let targetPos: [number, number, number];
    let targetLook: [number, number, number];

    if (!entered) {
      targetPos = INTRO_CAMERA.pos;
      targetLook = INTRO_CAMERA.target;
    } else if (activeIslandId) {
      const isl = ISLANDS.find((i) => i.id === activeIslandId);
      if (!isl) return;
      targetPos = isl.cameraPos;
      targetLook = isl.cameraTarget;
    } else {
      targetPos = OVERVIEW_CAMERA.pos;
      targetLook = OVERVIEW_CAMERA.target;
    }

    if (reducedMotion) {
      st.camera.position.set(targetPos[0], targetPos[1], targetPos[2]);
      st.controls.target.set(targetLook[0], targetLook[1], targetLook[2]);
      st.controls.update();
      st.cameraAnim = null;
    } else {
      st.cameraAnim = {
        endPos: new THREE.Vector3(targetPos[0], targetPos[1], targetPos[2]),
        endLook: new THREE.Vector3(targetLook[0], targetLook[1], targetLook[2]),
        active: true,
      };
    }
  }, [entered, activeIslandId, reducedMotion]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) {
      callbacksRef.current.onSceneReady();
      return;
    }

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    let scene: THREE.Scene;
    let camera: THREE.PerspectiveCamera;
    let controls: OrbitControls;
    let frameId = 0;
    let timerId = 0;
    let disposed = false;

    const disposables: Array<{ dispose: () => void }> = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      disposables.push(t);
      return t;
    };

    try {
      const initialPreset = SKY_PRESETS[stateRef.current.timeOfDay];

      scene = new THREE.Scene();
      scene.background = new THREE.Color(initialPreset.bg);
      scene.fog = new THREE.FogExp2(initialPreset.fog, initialPreset.fogDensity);

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;
      const isCompactDevice =
        width < 768 ||
        (typeof window !== 'undefined' &&
          window.matchMedia('(pointer: coarse)').matches);
      const texSize = isCompactDevice ? 128 : 256;

      camera = new THREE.PerspectiveCamera(42, width / height, 0.15, 360);
      const startIsl = stateRef.current.activeIslandId
        ? ISLANDS.find((i) => i.id === stateRef.current.activeIslandId)
        : null;
      if (stateRef.current.entered && startIsl) {
        camera.position.set(...startIsl.cameraPos);
      } else if (stateRef.current.entered) {
        camera.position.set(
          INTRO_CAMERA.pos[0],
          INTRO_CAMERA.pos[1] + 2,
          INTRO_CAMERA.pos[2] + 2
        );
      } else {
        camera.position.set(...INTRO_CAMERA.pos);
      }

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = initialPreset.exposure;
      renderer.setSize(width, height);
      renderer.setPixelRatio(
        isSoftwareGl
          ? 1
          : Math.min(window.devicePixelRatio || 1, isCompactDevice ? 1.5 : 2)
      );
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const envTex = attachOutdoorSkyEnvironment(renderer, scene);
      if (envTex) disposables.push(envTex);
      if ('environmentIntensity' in scene) {
        scene.environmentIntensity = initialPreset.envIntensity;
      }

      const maxAnisotropy = Math.min(
        isCompactDevice ? 4 : 8,
        renderer.capabilities.getMaxAnisotropy() || 1
      );

      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.055;
      controls.maxPolarAngle = Math.PI * 0.49;
      controls.minPolarAngle = 0.16;
      controls.minDistance = 6;
      controls.maxDistance = 76;
      if (stateRef.current.entered && startIsl) {
        controls.target.set(...startIsl.cameraTarget);
      } else if (stateRef.current.entered) {
        controls.target.set(...OVERVIEW_CAMERA.target);
        if (stateRef.current.reducedMotion) {
          camera.position.set(...OVERVIEW_CAMERA.pos);
        } else {
          stateRef.current.cameraAnim = {
            endPos: new THREE.Vector3(...OVERVIEW_CAMERA.pos),
            endLook: new THREE.Vector3(...OVERVIEW_CAMERA.target),
            active: true,
          };
        }
      } else {
        controls.target.set(...INTRO_CAMERA.target);
      }
      controls.update();

      const onControlsStart = () => {
        if (stateRef.current.cameraAnim) {
          stateRef.current.cameraAnim.active = false;
        }
      };
      controls.addEventListener('start', onControlsStart);

      stateRef.current.camera = camera;
      stateRef.current.controls = controls;

      // -----------------------------------------------------------------------
      // SHARED TEXTURES
      // -----------------------------------------------------------------------
      const sparkleTex = trackTex(createSparkleTexture());
      const petalTex = trackTex(createPetalTexture());
      const cloudTex = trackTex(createSoftCloudTexture());
      const waterfallTex = trackTex(
        createRealisticWaterfallTexture(maxAnisotropy, texSize)
      );
      const waterNormal = trackTex(
        createWaterNormalMap(maxAnisotropy, 6, 6, isCompactDevice ? 96 : 128)
      );
      const poolNormal = trackTex(
        createWaterNormalMap(maxAnisotropy, 2, 2, isCompactDevice ? 96 : 128)
      );

      const grassPBR = createMeadowGrassPBR(maxAnisotropy, 3, 3, texSize);
      const cliffPBR = createCliffRockPBR(maxAnisotropy, 2, 1, texSize);
      const limestonePBR = createLimestonePBR(maxAnisotropy, 2, 2, texSize);
      const castleFacadePBR = createCastleFacadePBR(maxAnisotropy, 2, 2, texSize);
      const cobblePBR = createCobblestonePBR(maxAnisotropy, 3, 3, texSize);
      const gothicWinTex = trackTex(createGothicWindowTexture());
      const champagneRoofPBR = createRoofTilePBR(
        maxAnisotropy,
        'champagne',
        3,
        2,
        texSize
      );
      const slateRoofPBR = createRoofTilePBR(
        maxAnisotropy,
        'slate',
        3,
        2,
        texSize
      );
      const barkPBR = createBarkPBR(maxAnisotropy, isCompactDevice ? 96 : 128);
      disposables.push(
        { dispose: () => disposePBRSet(grassPBR) },
        { dispose: () => disposePBRSet(cliffPBR) },
        { dispose: () => disposePBRSet(limestonePBR) },
        { dispose: () => disposePBRSet(castleFacadePBR) },
        { dispose: () => disposePBRSet(cobblePBR) },
        { dispose: () => disposePBRSet(champagneRoofPBR) },
        { dispose: () => disposePBRSet(slateRoofPBR) },
        { dispose: () => disposePBRSet(barkPBR) }
      );

      // -----------------------------------------------------------------------
      // PHYSICALLY-INSPIRED ATMOSPHERIC SKY DOME SHADER (Day / Sunset / Night)
      // -----------------------------------------------------------------------
      const skyGeo = trackGeo(new THREE.SphereGeometry(195, 42, 28));
      const skyMat = trackMat(
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          depthWrite: false,
          uniforms: {
            uTop: { value: new THREE.Color(initialPreset.top) },
            uMid: { value: new THREE.Color(initialPreset.mid) },
            uRose: { value: new THREE.Color(initialPreset.rose) },
            uHorizon: { value: new THREE.Color(initialPreset.horizon) },
            uSunDir: {
              value: new THREE.Vector3(...initialPreset.sunDir).normalize(),
            },
            uNightMix: { value: initialPreset.nightMix },
            uTime: { value: 0 },
          },
          vertexShader: `
            varying vec3 vWorldPos;
            void main() {
              vec4 wp = modelMatrix * vec4(position, 1.0);
              vWorldPos = wp.xyz;
              gl_Position = projectionMatrix * viewMatrix * wp;
            }
          `,
          fragmentShader: `
            uniform vec3 uTop;
            uniform vec3 uMid;
            uniform vec3 uRose;
            uniform vec3 uHorizon;
            uniform vec3 uSunDir;
            uniform float uNightMix;
            uniform float uTime;
            varying vec3 vWorldPos;

            float hash21(vec2 p) {
              p = fract(p * vec2(127.1, 311.7));
              p += dot(p, p + 34.53);
              return fract(p.x * p.y);
            }

            float noise2D(vec2 p) {
              vec2 i = floor(p);
              vec2 f = fract(p);
              f = f * f * (3.0 - 2.0 * f);
              float a = hash21(i);
              float b = hash21(i + vec2(1.0, 0.0));
              float c = hash21(i + vec2(0.0, 1.0));
              float d = hash21(i + vec2(1.0, 1.0));
              return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
            }

            float fbm5(vec2 p) {
              float s = 0.0;
              float a = 0.5;
              mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
              for (int i = 0; i < 5; i++) {
                s += a * noise2D(p);
                p = rot * p * 2.03 + 1.7;
                a *= 0.5;
              }
              return s;
            }

            void main() {
              vec3 dir = normalize(vWorldPos);
              float h = clamp(dir.y, -0.06, 1.0);

              vec3 col = mix(uHorizon, uRose, smoothstep(-0.02, 0.14, h));
              col = mix(col, uMid, smoothstep(0.11, 0.42, h));
              col = mix(col, uTop, smoothstep(0.38, 0.90, h));

              // Atmospheric Mie scattering & soft solar halo
              float sunAmt = max(dot(dir, uSunDir), 0.0);
              vec3 mieColor = mix(vec3(1.0, 0.92, 0.74), vec3(0.66, 0.78, 1.0), uNightMix);
              col += mieColor * pow(sunAmt, 7.0) * mix(0.42, 0.24, uNightMix);
              col += mieColor * pow(sunAmt, 80.0) * mix(0.55, 0.30, uNightMix);
              col = mix(col, mix(vec3(1.0, 0.98, 0.92), vec3(0.92, 0.96, 1.0), uNightMix), smoothstep(0.9965, 0.9992, sunAmt));

              // Realistic high-altitude wispy cirrus clouds with forward scattering
              if (h > 0.02) {
                vec2 cloudUv = dir.xz / (h + 0.18) * 1.15 + vec2(uTime * 0.0025, 0.0);
                float c1 = fbm5(cloudUv * 1.4);
                float c2 = fbm5(cloudUv * 2.8 + vec2(3.1, -1.9));
                float density = smoothstep(0.48, 0.78, c1 * 0.7 + c2 * 0.3);
                float horizonMask = smoothstep(0.02, 0.16, h) * (1.0 - smoothstep(0.75, 0.98, h));
                vec3 cloudLit = mix(vec3(1.0, 0.97, 0.93), vec3(0.28, 0.34, 0.54), uNightMix);
                vec3 cloudShade = mix(vec3(0.76, 0.80, 0.88), vec3(0.14, 0.18, 0.32), uNightMix);
                vec3 cCol = mix(cloudShade, cloudLit, smoothstep(0.35, 0.75, c2 + sunAmt * 0.35));
                col = mix(col, cCol, density * horizonMask * mix(0.56, 0.22, uNightMix));
              }

              // Subtle Milky Way ribbon & crisp twinkling stars in twilight/night
              if (uNightMix > 0.05 && h > 0.05) {
                float mw = exp(-pow(dir.x * 1.2 + dir.z * 0.65 - 0.18, 2.0) * 14.0);
                col += vec3(0.11, 0.13, 0.24) * mw * uNightMix * smoothstep(0.05, 0.4, h);
                vec2 sc = vec2(atan(dir.z, dir.x) * 42.0, dir.y * 92.0);
                vec2 cell = floor(sc);
                float r = hash21(cell);
                if (r > 0.978) {
                  float tw = 0.55 + 0.45 * sin(uTime * 2.2 + r * 140.0);
                  vec2 local = fract(sc) - 0.5;
                  float dotStar = smoothstep(0.28, 0.04, length(local));
                  col += vec3(0.94, 0.96, 1.0) * dotStar * tw * uNightMix * smoothstep(0.05, 0.22, h);
                }
              }

              gl_FragColor = vec4(col, 1.0);
            }
          `,
        })
      );
      scene.add(new THREE.Mesh(skyGeo, skyMat));

      // 3D Starfield
      const starCount = isCompactDevice ? 220 : 420;
      const starGeo = trackGeo(new THREE.BufferGeometry());
      const starPos = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const theta = seededNoise(i * 7.3) * Math.PI * 2;
        const phi = seededNoise(i * 13.1) * Math.PI * 0.46;
        const rad = 152 + seededNoise(i * 3.9) * 16;
        starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * rad;
        starPos[i * 3 + 1] = Math.cos(phi) * rad + 8;
        starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * rad;
      }
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
      const starMat = trackMat(
        new THREE.PointsMaterial({
          map: sparkleTex,
          color: '#E8F1FF',
          size: 1.15,
          transparent: true,
          opacity: initialPreset.starOpacity,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      const starField = new THREE.Points(starGeo, starMat);
      scene.add(starField);

      // Soft Luminous Moon
      const moonMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: '#F2F6FF',
          transparent: true,
          opacity: initialPreset.nightMix,
        })
      );
      const moonMesh = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(4.8, 28, 22)),
        moonMat
      );
      moonMesh.position.set(86, 58, -82);
      scene.add(moonMesh);

      // Subtle atmospheric crepuscular sun rays
      const rayMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: '#FFEBC4',
          transparent: true,
          opacity: initialPreset.rayOpacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      for (let r = 0; r < 3; r++) {
        const beam = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(18 + r * 5, 118)),
          rayMat
        );
        beam.position.set(-48 + r * 16, 18 - r * 3, -64 + r * 8);
        beam.rotation.z = -0.72 - r * 0.05;
        beam.rotation.y = 0.35;
        scene.add(beam);
      }

      // -----------------------------------------------------------------------
      // PHOTOREALISTIC LIGHTING RIG
      // -----------------------------------------------------------------------
      const hemiLight = new THREE.HemisphereLight(
        initialPreset.hemiSky,
        initialPreset.hemiGround,
        initialPreset.hemiIntensity
      );
      hemiLight.position.set(0, 60, 0);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(
        initialPreset.sunColor,
        initialPreset.sunIntensity
      );
      sunLight.position.set(-38, 34, 24);
      sunLight.castShadow = !isSoftwareGl;
      sunLight.shadow.mapSize.width = isCompactDevice ? 1024 : 2048;
      sunLight.shadow.mapSize.height = isCompactDevice ? 1024 : 2048;
      sunLight.shadow.camera.near = 6;
      sunLight.shadow.camera.far = 140;
      const d = 42;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0004;
      sunLight.shadow.normalBias = 0.025;
      sunLight.shadow.radius = 3;
      scene.add(sunLight);

      const fillLight = new THREE.DirectionalLight(
        initialPreset.fillColor,
        initialPreset.fillIntensity
      );
      fillLight.position.set(30, 20, -26);
      scene.add(fillLight);

      const accentLights: THREE.PointLight[] = [];
      const addWarmPointLight = (
        parent: THREE.Object3D,
        x: number,
        y: number,
        z: number,
        color: string,
        distance = 14
      ) => {
        const pl = new THREE.PointLight(
          color,
          initialPreset.accentLightIntensity,
          distance,
          1.8
        );
        pl.position.set(x, y, z);
        parent.add(pl);
        accentLights.push(pl);
      };

      // -----------------------------------------------------------------------
      // PBR ARCHITECTURAL & NATURAL MATERIALS (Zero cartoon outlines)
      // -----------------------------------------------------------------------
      const matGrass = trackMat(
        new THREE.MeshStandardMaterial({
          map: grassPBR.map,
          bumpMap: grassPBR.bumpMap,
          bumpScale: 0.08,
          roughness: 0.92,
          metalness: 0.02,
        })
      );
      const matGrassLush = trackMat(
        new THREE.MeshStandardMaterial({
          map: grassPBR.map,
          bumpMap: grassPBR.bumpMap,
          bumpScale: 0.09,
          color: '#E6F0D8',
          roughness: 0.9,
          metalness: 0.02,
        })
      );
      const matCliffRock = trackMat(
        new THREE.MeshStandardMaterial({
          map: cliffPBR.map,
          bumpMap: cliffPBR.bumpMap,
          bumpScale: 0.24,
          roughnessMap: cliffPBR.roughnessMap,
          roughness: 0.95,
          metalness: 0.03,
        })
      );
      const matDarkRock = trackMat(
        new THREE.MeshStandardMaterial({
          map: cliffPBR.map,
          bumpMap: cliffPBR.bumpMap,
          bumpScale: 0.22,
          color: '#B5A89B',
          roughness: 0.96,
          metalness: 0.02,
        })
      );
      const matIvory = trackMat(
        new THREE.MeshStandardMaterial({
          map: limestonePBR.map,
          bumpMap: limestonePBR.bumpMap,
          bumpScale: 0.075,
          roughnessMap: limestonePBR.roughnessMap,
          color: '#FAF4EA',
          roughness: 0.72,
          metalness: 0.04,
        })
      );
      const matWarmStone = trackMat(
        new THREE.MeshStandardMaterial({
          map: limestonePBR.map,
          bumpMap: limestonePBR.bumpMap,
          bumpScale: 0.08,
          roughnessMap: limestonePBR.roughnessMap,
          color: '#E8D8BE',
          roughness: 0.76,
          metalness: 0.04,
        })
      );
      const matCastleWall = trackMat(
        new THREE.MeshStandardMaterial({
          map: castleFacadePBR.map,
          bumpMap: castleFacadePBR.bumpMap,
          bumpScale: 0.09,
          roughnessMap: castleFacadePBR.roughnessMap,
          color: '#FBF5EA',
          roughness: 0.7,
          metalness: 0.04,
        })
      );
      const matCobble = trackMat(
        new THREE.MeshStandardMaterial({
          map: cobblePBR.map,
          bumpMap: cobblePBR.bumpMap,
          bumpScale: 0.1,
          roughnessMap: cobblePBR.roughnessMap,
          color: '#EFE5D5',
          roughness: 0.82,
          metalness: 0.03,
        })
      );
      const matGothicGlass = trackMat(
        new THREE.MeshStandardMaterial({
          map: gothicWinTex,
          emissiveMap: gothicWinTex,
          emissive: '#FFC266',
          emissiveIntensity: initialPreset.windowEmissive * 0.85,
          roughness: 0.14,
          metalness: 0.28,
        })
      );
      const matChampagneRoof = trackMat(
        new THREE.MeshStandardMaterial({
          map: champagneRoofPBR.map,
          bumpMap: champagneRoofPBR.bumpMap,
          bumpScale: 0.065,
          roughness: 0.36,
          metalness: 0.56,
        })
      );
      const matSlateRoof = trackMat(
        new THREE.MeshStandardMaterial({
          map: slateRoofPBR.map,
          bumpMap: slateRoofPBR.bumpMap,
          bumpScale: 0.06,
          roughness: 0.44,
          metalness: 0.34,
        })
      );
      const matGold = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#D2AD6C',
          roughness: 0.24,
          metalness: 0.88,
        })
      );
      const matBronze = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#7A6750',
          roughness: 0.38,
          metalness: 0.72,
        })
      );
      const matWindowGlow = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#FFF2CF',
          emissive: '#FFBA52',
          emissiveIntensity: initialPreset.windowEmissive,
          roughness: 0.2,
          metalness: 0.05,
        })
      );
      const matGlass = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: '#E2F1F8',
          roughness: 0.06,
          metalness: 0.08,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          transparent: true,
          opacity: 0.44,
          envMapIntensity: 1.75,
        })
      );
      const matTreeTrunk = trackMat(
        new THREE.MeshStandardMaterial({
          map: barkPBR.map,
          bumpMap: barkPBR.bumpMap,
          bumpScale: 0.1,
          roughness: 0.94,
          metalness: 0.02,
        })
      );
      const matForestFoliage = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#3F6632',
          roughness: 0.88,
          metalness: 0.02,
        })
      );
      const matOliveFoliage = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#5B7E3E',
          roughness: 0.86,
          metalness: 0.02,
        })
      );
      const matCypressFoliage = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#304E2A',
          roughness: 0.9,
          metalness: 0.02,
        })
      );
      const matBlossomPale = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#E8C5CF',
          roughness: 0.84,
          metalness: 0.02,
        })
      );
      const matBlossomWarm = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#D4A5B5',
          roughness: 0.84,
          metalness: 0.02,
        })
      );
      const matBannerBurgundy = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#8D3A46',
          roughness: 0.78,
          metalness: 0.05,
          side: THREE.DoubleSide,
        })
      );
      const matBannerSlate = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#344B6E',
          roughness: 0.78,
          metalness: 0.08,
          side: THREE.DoubleSide,
        })
      );
      const matWaterfall = trackMat(
        new THREE.MeshStandardMaterial({
          map: waterfallTex,
          color: '#EBF8FC',
          emissive: '#B6DCE8',
          emissiveIntensity: 0.14,
          transparent: true,
          opacity: 0.84,
          roughness: 0.18,
          metalness: 0.05,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      const matWaterPool = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#3B8FA6',
          normalMap: poolNormal,
          normalScale: new THREE.Vector2(0.42, 0.42),
          roughness: 0.12,
          metalness: 0.24,
          transparent: true,
          opacity: 0.92,
        })
      );

      // Luminous swirling portal shader
      const portalShaderMat = trackMat(
        new THREE.ShaderMaterial({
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
              float swirl1 = sin(r * 12.0 - uTime * 2.4 + a * 3.0) * 0.5 + 0.5;
              float swirl2 = cos(r * 18.0 - uTime * 1.6 - a * 2.0) * 0.5 + 0.5;
              float ring = smoothstep(0.76, 0.92, r) * (1.0 - smoothstep(0.95, 1.0, r));
              vec3 core = mix(vec3(0.46, 0.72, 0.88), vec3(0.98, 0.95, 0.88), swirl1 * 0.6 + swirl2 * 0.3);
              core = mix(core, vec3(0.98, 0.86, 0.62), ring * 0.9);
              float alpha = (1.0 - smoothstep(0.88, 1.0, r)) * 0.86;
              gl_FragColor = vec4(core, alpha);
            }
          `,
        })
      );

      // -----------------------------------------------------------------------
      // DISTANT SUNLIT OCEAN & HAZY MOUNTAIN HORIZON
      // -----------------------------------------------------------------------
      const oceanMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: initialPreset.oceanColor,
          normalMap: waterNormal,
          normalScale: new THREE.Vector2(0.55, 0.55),
          roughness: 0.16,
          metalness: 0.28,
        })
      );
      const oceanDisc = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(190, 56)),
        oceanMat
      );
      oceanDisc.rotation.x = -Math.PI / 2;
      oceanDisc.position.y = -22;
      oceanDisc.receiveShadow = true;
      scene.add(oceanDisc);

      const mountainMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#73829A',
          roughness: 0.96,
          metalness: 0.02,
        })
      );
      for (let m = 0; m < 22; m++) {
        const ang = (m / 22) * Math.PI * 2 + 0.12;
        const dist = 92 + (m % 3) * 16;
        const mh = 18 + (m % 4) * 8;
        const mr = 12 + (m % 3) * 4.5;
        const peak = new THREE.Mesh(
          sculptCraggyConeGeometry(
            trackGeo(new THREE.ConeGeometry(mr, mh, 10, 4)),
            m * 1.9,
            mr
          ),
          mountainMat
        );
        peak.position.set(
          Math.cos(ang) * dist,
          -21 + mh * 0.42,
          Math.sin(ang) * dist
        );
        peak.rotation.y = m * 0.7;
        scene.add(peak);
      }

      const clickableMeshes: THREE.Object3D[] = [];
      const islandGroups: Partial<Record<IslandId, THREE.Group>> = {};
      const floatingOrbs: FloatingOrb[] = [];
      const waterfallMistSprites: Array<{
        sprite: THREE.Sprite;
        baseY: number;
        phase: number;
      }> = [];
      const flags: Array<{ mesh: THREE.Mesh; phase: number }> = [];
      const floatingShards: Array<{
        mesh: THREE.Mesh;
        baseY: number;
        phase: number;
      }> = [];

      // Subtle glowing selection ring
      const ringGeo = trackGeo(new THREE.RingGeometry(6.15, 6.42, 64));
      const ringMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: '#E6C27A',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0,
        })
      );
      const selectionRing = new THREE.Mesh(ringGeo, ringMat);
      selectionRing.rotation.x = -Math.PI / 2;
      selectionRing.position.y = 0.6;
      scene.add(selectionRing);
      stateRef.current.islandGroups = islandGroups;

      // -----------------------------------------------------------------------
      // REALISTIC ARCHITECTURAL & BOTANICAL BUILDERS
      // -----------------------------------------------------------------------
      const addTree = (
        parent: THREE.Group,
        x: number,
        y: number,
        z: number,
        scale: number,
        foliageMat: THREE.Material
      ) => {
        const tree = new THREE.Group();
        tree.position.set(x, y, z);

        const trunk = new THREE.Mesh(
          trackGeo(
            new THREE.CylinderGeometry(0.08 * scale, 0.2 * scale, 1.45 * scale, 9)
          ),
          matTreeTrunk
        );
        trunk.position.y = 0.7 * scale;
        trunk.castShadow = true;
        trunk.receiveShadow = true;
        tree.add(trunk);

        // Two angled branches for organic silhouette
        const b1 = new THREE.Mesh(
          trackGeo(
            new THREE.CylinderGeometry(0.04 * scale, 0.08 * scale, 0.72 * scale, 7)
          ),
          matTreeTrunk
        );
        b1.position.set(0.18 * scale, 1.2 * scale, 0.06 * scale);
        b1.rotation.z = -0.58;
        const b2 = b1.clone();
        b2.position.set(-0.16 * scale, 1.15 * scale, -0.08 * scale);
        b2.rotation.z = 0.54;
        tree.add(b1, b2);

        const puffGeo = trackGeo(new THREE.IcosahedronGeometry(0.68 * scale, 2));
        const clusters: Array<[number, number, number, number, number, number]> = [
          [0, 1.52, 0, 1.2, 0.78, 1.15],
          [0.42, 1.66, 0.16, 0.85, 0.65, 0.82],
          [-0.38, 1.58, -0.18, 0.8, 0.62, 0.78],
          [0.14, 1.92, -0.22, 0.7, 0.58, 0.68],
          [-0.12, 1.38, 0.34, 0.72, 0.56, 0.72],
        ];
        clusters.forEach(([cx, cy, cz, sx, sy, sz]) => {
          const leaf = new THREE.Mesh(puffGeo, foliageMat);
          leaf.position.set(cx * scale, cy * scale, cz * scale);
          leaf.scale.set(sx, sy, sz);
          leaf.castShadow = true;
          leaf.receiveShadow = true;
          tree.add(leaf);
        });
        parent.add(tree);
      };

      const addCypress = (
        parent: THREE.Group,
        x: number,
        y: number,
        z: number,
        scale: number
      ) => {
        const trunk = new THREE.Mesh(
          trackGeo(
            new THREE.CylinderGeometry(0.05 * scale, 0.09 * scale, 0.55 * scale, 7)
          ),
          matTreeTrunk
        );
        trunk.position.set(x, y + 0.28 * scale, z);
        const cone = new THREE.Mesh(
          trackGeo(
            new THREE.ConeGeometry(0.32 * scale, 1.95 * scale, 10)
          ),
          matCypressFoliage
        );
        cone.position.set(x, y + 1.35 * scale, z);
        cone.castShadow = true;
        cone.receiveShadow = true;
        parent.add(trunk, cone);
      };

      const addSpireRoof = (
        parent: THREE.Group,
        x: number,
        y: number,
        z: number,
        radius: number,
        height: number,
        roofMat: THREE.Material,
        withFlag = true
      ) => {
        const cornice = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(radius * 1.12, radius * 1.04, 0.14, 16)),
          matWarmStone
        );
        cornice.position.set(x, y, z);
        cornice.castShadow = true;

        const collar = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(radius * 1.02, radius * 0.08, 10, 20)),
          matGold
        );
        collar.rotation.x = Math.PI / 2;
        collar.position.set(x, y + 0.06, z);

        const eaves = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(radius * 1.2, height * 0.25, 16)),
          roofMat
        );
        eaves.position.set(x, y + height * 0.12, z);
        eaves.castShadow = true;

        const cone = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(radius * 0.88, height, 16)),
          roofMat
        );
        cone.position.set(x, y + height * 0.52, z);
        cone.castShadow = true;

        const finialBase = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(radius * 0.16, 12, 10)),
          matGold
        );
        finialBase.position.set(x, y + height * 1.02, z);

        const needle = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(radius * 0.09, height * 0.36, 8)),
          matGold
        );
        needle.position.set(x, y + height * 1.18, z);

        parent.add(cornice, collar, eaves, cone, finialBase, needle);

        if (withFlag) {
          const pennant = new THREE.Mesh(
            trackGeo(new THREE.PlaneGeometry(radius * 0.72, radius * 0.26)),
            matBannerSlate
          );
          pennant.position.set(x + radius * 0.36, y + height * 1.22, z);
          parent.add(pennant);
          flags.push({ mesh: pennant, phase: x + z });
        }
      };

      const addLantern = (
        parent: THREE.Group,
        x: number,
        y: number,
        z: number
      ) => {
        const base = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 0.16, 8)),
          matBronze
        );
        base.position.set(x, y + 0.08, z);
        const post = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.04, 0.055, 0.92, 8)),
          matBronze
        );
        post.position.set(x, y + 0.54, z);
        const bulb = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.11, 10, 10)),
          matWindowGlow
        );
        bulb.position.set(x, y + 1.05, z);
        const cap = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(0.15, 0.12, 6)),
          matGold
        );
        cap.position.set(x, y + 1.17, z);
        parent.add(base, post, bulb, cap);
      };

      const addWaterfall = (
        parent: THREE.Group,
        x: number,
        y: number,
        z: number,
        wWidth: number,
        wHeight: number,
        rotY: number,
        mistCount = 5
      ) => {
        const wfGroup = new THREE.Group();
        wfGroup.position.set(x, y, z);
        wfGroup.rotation.y = rotY;

        const crest = new THREE.Mesh(
          trackGeo(
            new THREE.CylinderGeometry(wWidth * 0.52, wWidth * 0.62, 0.22, 14)
          ),
          matWaterPool
        );
        crest.position.set(0, 0.06, -0.14);
        wfGroup.add(crest);

        const ribbonGeo = trackGeo(new THREE.PlaneGeometry(wWidth, wHeight, 6, 12));
        const pos = ribbonGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const py = pos.getY(i);
          const topRatio = Math.max(0, (py + wHeight * 0.5) / wHeight);
          pos.setZ(i, Math.sin(topRatio * Math.PI * 0.5) * 0.28);
        }
        ribbonGeo.computeVertexNormals();

        const ribbon = new THREE.Mesh(ribbonGeo, matWaterfall);
        ribbon.position.set(0, -wHeight * 0.5 + 0.06, 0.05);
        wfGroup.add(ribbon);

        // Secondary recessed cascade layer for volumetric depth
        const ribbonBack = new THREE.Mesh(ribbonGeo, matWaterfall);
        ribbonBack.position.set(0.06, -wHeight * 0.5 + 0.02, -0.1);
        ribbonBack.scale.set(0.84, 1.0, 1);
        wfGroup.add(ribbonBack);

        for (let m = 0; m < mistCount; m++) {
          const mistMat = trackMat(
            new THREE.SpriteMaterial({
              map: cloudTex,
              color: '#F4F8FA',
              transparent: true,
              opacity: 0.45,
              depthWrite: false,
            })
          );
          const sp = new THREE.Sprite(mistMat);
          const s = wWidth * (1.2 + (m % 2) * 0.55);
          sp.scale.set(s * 1.4, s * 0.9, 1);
          sp.position.set(
            (seededNoise(m * 3.7 + x) - 0.5) * wWidth * 0.9,
            -wHeight + 0.4 + (m % 3) * 0.5,
            0.25 + (m % 2) * 0.35
          );
          wfGroup.add(sp);
          waterfallMistSprites.push({
            sprite: sp,
            baseY: sp.position.y,
            phase: m * 1.3 + x,
          });
        }

        parent.add(wfGroup);
      };

      const flowerColors = [
        '#EAE3D2',
        '#DFB7C1',
        '#C8A878',
        '#B8B6CA',
        '#9FB28A',
      ];
      const flowerGeo = trackGeo(new THREE.IcosahedronGeometry(0.14, 1));
      const flowerMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#FFFFFF',
          roughness: 0.88,
          metalness: 0.02,
        })
      );
      const addFlowerBeds = (
        parent: THREE.Group,
        radius: number,
        minR: number,
        count: number,
        seedBase: number
      ) => {
        const inst = new THREE.InstancedMesh(flowerGeo, flowerMat, count);
        for (let i = 0; i < count; i++) {
          const ang = seededNoise(seedBase + i * 1.37) * Math.PI * 2;
          const dist =
            minR + seededNoise(seedBase + i * 2.91) * Math.max(0.4, radius - minR);
          const sc = 0.65 + seededNoise(seedBase + i * 4.13) * 0.85;
          _dummy.position.set(Math.cos(ang) * dist, 0.46, Math.sin(ang) * dist);
          _dummy.rotation.set(0, ang, 0);
          _dummy.scale.set(sc * 1.15, sc * 0.7, sc * 1.15);
          _dummy.updateMatrix();
          inst.setMatrixAt(i, _dummy.matrix);
          _color.set(flowerColors[i % flowerColors.length]);
          inst.setColorAt(i, _color);
        }
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        inst.computeBoundingSphere();
        parent.add(inst);
      };

      const createIslandBase = (
        id: IslandId,
        pos: [number, number, number],
        radius: number,
        topMat: THREE.Material,
        seed: number,
        cliffDepthMult = 1.7
      ) => {
        const group = new THREE.Group();
        group.position.set(pos[0], pos[1], pos[2]);
        group.userData = { islandId: id, baseY: pos[1] };

        const topGeo = sculptOrganicIslandTop(
          trackGeo(
            new THREE.CylinderGeometry(radius, radius * 0.94, 0.78, 32, 1)
          ),
          seed,
          radius
        );
        const topMesh = new THREE.Mesh(topGeo, topMat);
        topMesh.position.y = 0.1;
        topMesh.receiveShadow = true;
        topMesh.castShadow = true;
        topMesh.userData = { islandId: id };
        group.add(topMesh);
        clickableMeshes.push(topMesh);

        // Hanging natural moss & shrub clusters along cliff rim
        const mossGeo = trackGeo(new THREE.IcosahedronGeometry(0.48, 1));
        for (let m = 0; m < 28; m++) {
          const ang =
            (m / 28) * Math.PI * 2 + seededNoise(seed + m) * 0.25;
          const moss = new THREE.Mesh(
            mossGeo,
            m % 3 === 0 ? matOliveFoliage : matForestFoliage
          );
          const sc = 0.8 + seededNoise(seed + m * 3.1) * 0.95;
          moss.scale.set(sc * 1.25, sc * 1.05, sc * 0.95);
          moss.position.set(
            Math.cos(ang) * radius * 0.96,
            0.06 - (m % 3) * 0.18,
            Math.sin(ang) * radius * 0.96
          );
          moss.castShadow = true;
          moss.receiveShadow = true;
          group.add(moss);
        }

        const skirtMesh = new THREE.Mesh(
          sculptCraggyConeGeometry(
            trackGeo(new THREE.ConeGeometry(radius * 0.95, 1.25, 22, 3)),
            seed + 1.5,
            radius
          ),
          matCliffRock
        );
        skirtMesh.rotation.x = Math.PI;
        skirtMesh.position.y = -0.72;
        skirtMesh.castShadow = true;
        skirtMesh.receiveShadow = true;
        skirtMesh.userData = { islandId: id };
        group.add(skirtMesh);
        clickableMeshes.push(skirtMesh);

        const cliffH = radius * cliffDepthMult;
        const rockGeo = sculptCraggyConeGeometry(
          trackGeo(new THREE.ConeGeometry(radius * 0.88, cliffH, 22, 8)),
          seed,
          radius
        );
        const rockMesh = new THREE.Mesh(rockGeo, matCliffRock);
        rockMesh.rotation.x = Math.PI;
        rockMesh.position.y = -(cliffH * 0.5 + 0.72);
        rockMesh.castShadow = true;
        rockMesh.receiveShadow = true;
        rockMesh.userData = { islandId: id };
        group.add(rockMesh);
        clickableMeshes.push(rockMesh);

        // Secondary layered crag spires
        for (let s = 0; s < 6; s++) {
          const ang = (s / 6) * Math.PI * 2 + seed * 0.3;
          const subR = radius * (0.28 + (s % 2) * 0.12);
          const subH = cliffH * (0.52 + (s % 3) * 0.16);
          const spireGeo = sculptCraggyConeGeometry(
            trackGeo(new THREE.ConeGeometry(subR, subH, 10, 4)),
            seed + s * 4.2,
            subR
          );
          const spire = new THREE.Mesh(
            spireGeo,
            s % 2 === 0 ? matDarkRock : matCliffRock
          );
          spire.rotation.x = Math.PI;
          spire.position.set(
            Math.cos(ang) * radius * 0.48,
            -(subH * 0.5 + 0.62),
            Math.sin(ang) * radius * 0.48
          );
          spire.castShadow = true;
          spire.receiveShadow = true;
          group.add(spire);
        }

        // Small levitating rock shards beneath each island for realistic gravity magic
        for (let f = 0; f < 3; f++) {
          const ang = seed + f * 2.1;
          const shard = new THREE.Mesh(
            sculptCraggyConeGeometry(
              trackGeo(new THREE.ConeGeometry(0.45 + f * 0.12, 1.15 + f * 0.3, 7, 2)),
              seed + f * 5,
              0.5
            ),
            matDarkRock
          );
          shard.rotation.x = Math.PI;
          shard.position.set(
            Math.cos(ang) * radius * 0.62,
            -cliffH * 0.72 - f * 0.9,
            Math.sin(ang) * radius * 0.62
          );
          group.add(shard);
          floatingShards.push({
            mesh: shard,
            baseY: shard.position.y,
            phase: seed + f * 1.7,
          });
        }

        scene.add(group);
        islandGroups[id] = group;
        return group;
      };

      // -----------------------------------------------------------------------
      // TRUE EUROPEAN GOTHIC-RENAISSANCE CASTLE ARCHITECTURAL HELPERS
      // -----------------------------------------------------------------------
      const addGothicWindow = (
        parent: THREE.Object3D,
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        rotY = 0
      ) => {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.rotation.y = rotY;

        const pane = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(w, h)),
          matGothicGlass
        );
        pane.position.z = 0.02;
        g.add(pane);

        // Carved stone side jambs, protruding sill, and arched hood molding
        const jambGeo = trackGeo(new THREE.BoxGeometry(0.06, h + 0.06, 0.09));
        const jL = new THREE.Mesh(jambGeo, matWarmStone);
        jL.position.set(-w * 0.5 - 0.025, 0, 0.035);
        const jR = new THREE.Mesh(jambGeo, matWarmStone);
        jR.position.set(w * 0.5 + 0.025, 0, 0.035);
        const sill = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(w + 0.16, 0.06, 0.15)),
          matWarmStone
        );
        sill.position.set(0, -h * 0.5 - 0.02, 0.055);
        const hood = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(w * 0.52, 0.04, 6, 16, Math.PI)),
          matWarmStone
        );
        hood.position.set(0, h * 0.34, 0.045);
        g.add(jL, jR, sill, hood);
        parent.add(g);
      };

      const addBattlementRing = (
        parent: THREE.Object3D,
        x: number,
        y: number,
        z: number,
        radius: number,
        count: number
      ) => {
        const ring = new THREE.Group();
        ring.position.set(x, y, z);

        // Flared machicolation cornice ledge
        const ledge = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(radius * 1.16, radius * 1.02, 0.24, Math.max(12, count))),
          matWarmStone
        );
        ledge.castShadow = true;
        ledge.receiveShadow = true;
        ring.add(ledge);

        const corbelGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.18, 0.16));
        const merlonGeo = trackGeo(new THREE.BoxGeometry(radius * 0.34, 0.24, 0.12));
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2;
          const corbel = new THREE.Mesh(corbelGeo, matWarmStone);
          corbel.position.set(
            Math.cos(ang) * radius * 1.03,
            -0.17,
            Math.sin(ang) * radius * 1.03
          );
          corbel.lookAt(0, -0.17, 0);
          ring.add(corbel);

          const merlon = new THREE.Mesh(merlonGeo, matCastleWall);
          merlon.position.set(
            Math.cos(ang) * radius * 1.1,
            0.22,
            Math.sin(ang) * radius * 1.1
          );
          merlon.lookAt(0, 0.22, 0);
          merlon.castShadow = true;
          ring.add(merlon);
        }
        parent.add(ring);
      };

      const addWallBattlements = (
        parent: THREE.Object3D,
        x: number,
        y: number,
        z: number,
        length: number,
        rotY = 0
      ) => {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.rotation.y = rotY;
        const ledge = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(length, 0.14, 0.34)),
          matWarmStone
        );
        ledge.castShadow = true;
        g.add(ledge);
        const count = Math.max(3, Math.floor(length / 0.42));
        const merlonGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.22, 0.2));
        for (let i = 0; i < count; i++) {
          const mx = -length * 0.45 + (i / Math.max(1, count - 1)) * length * 0.9;
          const merlon = new THREE.Mesh(merlonGeo, matCastleWall);
          merlon.position.set(mx, 0.18, 0);
          merlon.castShadow = true;
          g.add(merlon);
        }
        parent.add(g);
      };

      const addButtress = (
        parent: THREE.Object3D,
        x: number,
        y: number,
        z: number,
        height: number,
        rotY = 0
      ) => {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.rotation.y = rotY;
        const lower = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.28, height * 0.56, 0.48)),
          matWarmStone
        );
        lower.position.set(0, height * 0.28, 0.14);
        lower.castShadow = true;
        const upper = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.24, height * 0.42, 0.3)),
          matCastleWall
        );
        upper.position.set(0, height * 0.72, 0.06);
        upper.castShadow = true;
        const cap = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(0.18, 0.32, 4)),
          matGold
        );
        cap.rotation.y = Math.PI / 4;
        cap.position.set(0, height * 0.98, 0.06);
        g.add(lower, upper, cap);
        parent.add(g);
      };

      const addDormer = (
        parent: THREE.Object3D,
        x: number,
        y: number,
        z: number,
        scale: number,
        rotY: number,
        roofMat: THREE.Material
      ) => {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.rotation.y = rotY;
        g.scale.setScalar(scale);
        const body = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.36, 0.44, 0.42)),
          matCastleWall
        );
        body.castShadow = true;
        const win = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(0.18, 0.28)),
          matGothicGlass
        );
        win.position.set(0, -0.02, 0.22);
        const roof = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(0.28, 0.38, 4)),
          roofMat
        );
        roof.rotation.y = Math.PI / 4;
        roof.position.set(0, 0.38, 0);
        const fin = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(0.035, 0.2, 6)),
          matGold
        );
        fin.position.set(0, 0.65, 0);
        g.add(body, win, roof, fin);
        parent.add(g);
      };

      const addArchedLoggia = (
        parent: THREE.Object3D,
        x: number,
        y: number,
        z: number,
        bays: number,
        bayWidth: number,
        height: number,
        rotY = 0
      ) => {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.rotation.y = rotY;
        const totalW = bays * bayWidth;

        const base = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(totalW + 0.3, 0.22, 0.72)),
          matCobble
        );
        base.position.y = 0.11;
        base.receiveShadow = true;
        g.add(base);

        const colGeoL = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, height - 0.5, 12));
        const capGeoL = trackGeo(new THREE.CylinderGeometry(0.14, 0.09, 0.1, 10));
        for (let i = 0; i <= bays; i++) {
          const cx = -totalW * 0.5 + i * bayWidth;
          const col = new THREE.Mesh(colGeoL, matIvory);
          col.position.set(cx, 0.22 + (height - 0.5) * 0.5, 0.22);
          col.castShadow = true;
          const cap = new THREE.Mesh(capGeoL, matGold);
          cap.position.set(cx, height - 0.26, 0.22);
          g.add(col, cap);

          if (i < bays) {
            const arch = new THREE.Mesh(
              trackGeo(new THREE.TorusGeometry(bayWidth * 0.5, 0.075, 8, 20, Math.PI)),
              matWarmStone
            );
            arch.position.set(cx + bayWidth * 0.5, height - 0.28, 0.22);
            arch.castShadow = true;
            g.add(arch);
          }
        }

        // Back wall with warm recessed windows
        const back = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(totalW, height, 0.18)),
          matCastleWall
        );
        back.position.set(0, height * 0.5 + 0.1, -0.25);
        back.receiveShadow = true;
        g.add(back);
        for (let b = 0; b < bays; b++) {
          const wx = -totalW * 0.5 + (b + 0.5) * bayWidth;
          const wPane = new THREE.Mesh(
            trackGeo(new THREE.PlaneGeometry(bayWidth * 0.45, height * 0.56)),
            matGothicGlass
          );
          wPane.position.set(wx, height * 0.48, -0.15);
          g.add(wPane);
        }

        // Entablature & parapet balustrade above loggia
        const frieze = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(totalW + 0.36, 0.24, 0.84)),
          matWarmStone
        );
        frieze.position.set(0, height + 0.22, 0.02);
        frieze.castShadow = true;
        g.add(frieze);
        addWallBattlements(g, 0, height + 0.38, 0.3, totalW + 0.2, 0);
        parent.add(g);
      };

      const addRibbedCupolaDome = (
        parent: THREE.Group,
        x: number,
        baseY: number,
        z: number,
        radius: number,
        drumH: number,
        islandId: IslandId
      ) => {
        const g = new THREE.Group();
        g.position.set(x, baseY, z);

        // Windowed limestone drum (tambour)
        const drum = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(radius, radius * 1.05, drumH, 28)),
          matCastleWall
        );
        drum.position.y = drumH * 0.5;
        drum.castShadow = true;
        drum.receiveShadow = true;
        drum.userData = { islandId };
        g.add(drum);
        clickableMeshes.push(drum);

        const drumCornice = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(radius * 1.04, 0.1, 10, 32)),
          matGold
        );
        drumCornice.rotation.x = Math.PI / 2;
        drumCornice.position.y = drumH;
        g.add(drumCornice);

        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const pil = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.06, 0.07, drumH, 8)),
            matWarmStone
          );
          pil.position.set(
            Math.cos(ang) * radius * 1.01,
            drumH * 0.5,
            Math.sin(ang) * radius * 1.01
          );
          g.add(pil);

          const wAng = ang + Math.PI / 8;
          addGothicWindow(
            g,
            Math.cos(wAng) * radius * 1.02,
            drumH * 0.52,
            Math.sin(wAng) * radius * 1.02,
            0.28,
            drumH * 0.55,
            -wAng + Math.PI / 2
          );
        }

        // Scalloped champagne-gold cupola dome
        const dome = new THREE.Mesh(
          trackGeo(
            new THREE.SphereGeometry(radius * 1.02, 32, 22, 0, Math.PI * 2, 0, Math.PI / 2)
          ),
          matChampagneRoof
        );
        dome.scale.set(1, 1.18, 1);
        dome.position.y = drumH;
        dome.castShadow = true;
        dome.userData = { islandId };
        g.add(dome);
        clickableMeshes.push(dome);

        // 12 raised metallic gold meridian ribs hugging the cupola
        const ribGeo = trackGeo(
          new THREE.TorusGeometry(radius * 1.03, 0.036, 8, 28, Math.PI * 0.5)
        );
        for (let r = 0; r < 12; r++) {
          const rib = new THREE.Mesh(ribGeo, matGold);
          rib.scale.set(1, 1.18, 1);
          rib.position.y = drumH;
          rib.rotation.y = (r / 12) * Math.PI * 2;
          g.add(rib);
        }

        // Upper gilded lantern cupola & needle spire
        const lanternY = drumH + radius * 1.18;
        const lanternBase = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(radius * 0.28, radius * 0.34, 0.22, 12)),
          matGold
        );
        lanternBase.position.y = lanternY;
        const lanternShaft = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(radius * 0.22, radius * 0.24, 0.58, 10)),
          matWindowGlow
        );
        lanternShaft.position.y = lanternY + 0.34;
        for (let l = 0; l < 6; l++) {
          const la = (l / 6) * Math.PI * 2;
          const lc = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.03, 0.035, 0.58, 6)),
            matGold
          );
          lc.position.set(
            Math.cos(la) * radius * 0.25,
            lanternY + 0.34,
            Math.sin(la) * radius * 0.25
          );
          g.add(lc);
        }
        const lanternCap = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(radius * 0.26, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
          matGold
        );
        lanternCap.position.y = lanternY + 0.62;
        const needle = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(0.055, 1.15, 8)),
          matGold
        );
        needle.position.y = lanternY + 1.3;
        g.add(lanternBase, lanternShaft, lanternCap, needle);

        parent.add(g);
      };

      const addPitchedPalaceHall = (
        parent: THREE.Group,
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        dLen: number,
        roofMat: THREE.Material,
        islandId: IslandId,
        rotY = 0
      ) => {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.rotation.y = rotY;

        const wing = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(w, h, dLen)),
          matCastleWall
        );
        wing.position.y = h * 0.5;
        wing.castShadow = true;
        wing.receiveShadow = true;
        wing.userData = { islandId };
        g.add(wing);
        clickableMeshes.push(wing);

        const plinth = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(w + 0.18, 0.26, dLen + 0.18)),
          matWarmStone
        );
        plinth.position.y = 0.13;
        const cornice = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(w + 0.24, 0.16, dLen + 0.24)),
          matWarmStone
        );
        cornice.position.y = h + 0.04;
        g.add(plinth, cornice);

        // True extruded triangular gable pitched roof (not a pyramid!)
        const roofH = Math.min(dLen * 0.82, 1.75);
        const roofShape = new THREE.Shape();
        roofShape.moveTo(-dLen * 0.54, 0);
        roofShape.lineTo(dLen * 0.54, 0);
        roofShape.lineTo(0, roofH);
        roofShape.closePath();

        const roofGeo = trackGeo(
          new THREE.ExtrudeGeometry(roofShape, {
            depth: w + 0.28,
            bevelEnabled: false,
          })
        );
        roofGeo.translate(0, 0, -(w + 0.28) * 0.5);
        roofGeo.rotateY(Math.PI / 2);
        const roofMesh = new THREE.Mesh(roofGeo, roofMat);
        roofMesh.position.y = h + 0.1;
        roofMesh.castShadow = true;
        roofMesh.receiveShadow = true;
        g.add(roofMesh);

        // Ornamental gilded roof ridge bar & cresting finials
        const ridge = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.05, 0.05, w + 0.34, 8)),
          matGold
        );
        ridge.rotation.z = Math.PI / 2;
        ridge.position.y = h + roofH + 0.1;
        g.add(ridge);
        [-w * 0.5, w * 0.5].forEach((fx) => {
          const rf = new THREE.Mesh(
            trackGeo(new THREE.ConeGeometry(0.07, 0.45, 6)),
            matGold
          );
          rf.position.set(fx, h + roofH + 0.32, 0);
          g.add(rf);
        });

        // Recessed Gothic window bays & buttresses front/back
        const bays = Math.max(2, Math.floor(w / 0.82));
        for (let b = 0; b < bays; b++) {
          const wx = -w * 0.36 + (b / Math.max(1, bays - 1)) * w * 0.72;
          addGothicWindow(g, wx, h * 0.56, dLen * 0.5, 0.32, h * 0.52, 0);
          addGothicWindow(g, wx, h * 0.56, -dLen * 0.5, 0.32, h * 0.52, Math.PI);
          if (b < bays - 1) {
            const bx = wx + (w * 0.72) / (bays - 1) * 0.5;
            addButtress(g, bx, 0, dLen * 0.5, h * 0.86, 0);
          }
          addDormer(g, wx, h + roofH * 0.45, dLen * 0.32, 0.78, 0, roofMat);
          addDormer(g, wx, h + roofH * 0.45, -dLen * 0.32, 0.78, Math.PI, roofMat);
        }

        parent.add(g);
      };

      const addOrnateCastleTower = (
        parent: THREE.Group,
        x: number,
        baseY: number,
        z: number,
        r: number,
        h: number,
        spireH: number,
        roofMat: THREE.Material,
        islandId: IslandId,
        withFlag = true,
        withBalcony = true
      ) => {
        // Battered limestone plinth
        const plinth = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(r * 1.06, r * 1.24, Math.min(0.65, h * 0.25), 18)),
          matWarmStone
        );
        plinth.position.set(x, baseY + Math.min(0.325, h * 0.125), z);
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        parent.add(plinth);

        const shaft = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(r * 0.92, r * 1.04, h, 20)),
          matCastleWall
        );
        shaft.position.set(x, baseY + h * 0.5, z);
        shaft.castShadow = true;
        shaft.receiveShadow = true;
        shaft.userData = { islandId };
        parent.add(shaft);
        clickableMeshes.push(shaft);

        // Two carved stringcourse bands
        [0.36, 0.72].forEach((frac) => {
          const band = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(r * (1.04 - frac * 0.1), 0.045, 8, 24)),
            matWarmStone
          );
          band.rotation.x = Math.PI / 2;
          band.position.set(x, baseY + h * frac, z);
          parent.add(band);
        });

        // Recessed Gothic windows on front & sides
        [0, 1.35, -1.35].forEach((ang) => {
          addGothicWindow(
            parent,
            x + Math.sin(ang) * r * 0.98,
            baseY + h * 0.58,
            z + Math.cos(ang) * r * 0.98,
            Math.max(0.2, r * 0.34),
            Math.max(0.45, Math.min(0.85, h * 0.28)),
            ang
          );
        });

        // Corbeled battlement gallery ring
        if (withBalcony) {
          addBattlementRing(
            parent,
            x,
            baseY + h - 0.1,
            z,
            r * 0.96,
            Math.max(8, Math.round(r * 14))
          );
          if (r >= 0.52) {
            [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((da) => {
              addDormer(
                parent,
                x + Math.sin(da) * r * 0.74,
                baseY + h + spireH * 0.24,
                z + Math.cos(da) * r * 0.74,
                Math.min(0.92, r * 0.95),
                da,
                roofMat
              );
            });
          }
        }

        addSpireRoof(
          parent,
          x,
          baseY + h + (withBalcony ? 0.12 : 0),
          z,
          r * 0.98,
          spireH,
          roofMat,
          withFlag
        );
      };

      const addCastleTower = addOrnateCastleTower;

      // -----------------------------------------------------------------------
      // 1. THE HOME (HYPER-DETAILED GOTHIC-RENAISSANCE ROYAL PALACE CITADEL)
      // -----------------------------------------------------------------------
      const homeGroup = createIslandBase(
        'home',
        [0, 2.6, -2.5],
        7.8,
        matGrass,
        1.1,
        1.68
      );

      // Lower cobbled forecourt plaza
      const forecourt = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(5.8, 6.1, 0.22, 32)),
        matCobble
      );
      forecourt.position.set(0, 0.42, 0.5);
      forecourt.receiveShadow = true;
      homeGroup.add(forecourt);

      // Multi-tier fortified travertine bastion wall crowned with battlements
      const bastionLower = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(4.95, 5.45, 0.85, 28)),
        matCastleWall
      );
      bastionLower.position.set(0, 0.86, -1.05);
      bastionLower.castShadow = true;
      bastionLower.receiveShadow = true;
      bastionLower.userData = { islandId: 'home' };
      homeGroup.add(bastionLower);
      clickableMeshes.push(bastionLower);

      const upperDeck = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(4.98, 4.98, 0.16, 28)),
        matCobble
      );
      upperDeck.position.set(0, 1.32, -1.05);
      upperDeck.receiveShadow = true;
      homeGroup.add(upperDeck);

      // Perimeter battlement ring around the upper palace terrace
      addBattlementRing(homeGroup, 0, 1.34, -1.05, 4.55, 26);

      // Grand stepped marble staircase ascending from forecourt to gatehouse
      for (let st = 0; st < 7; st++) {
        const step = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(2.35 - st * 0.04, 0.14, 0.36)),
          matCobble
        );
        step.position.set(0, 0.54 + st * 0.12, 3.65 - st * 0.32);
        step.receiveShadow = true;
        step.castShadow = true;
        homeGroup.add(step);
      }
      [-1.26, 1.26].forEach((sx) => {
        const railWall = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.18, 0.9, 2.25)),
          matWarmStone
        );
        railWall.position.set(sx, 0.92, 2.72);
        railWall.rotation.x = -0.34;
        railWall.castShadow = true;
        homeGroup.add(railWall);
        addLantern(homeGroup, sx, 0.52, 3.78);
      });

      // Monumental Gothic Portal Gatehouse Facade + Rose Window
      const gateFacade = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.85, 3.6, 1.35)),
        matCastleWall
      );
      gateFacade.position.set(0, 3.1, 0.85);
      gateFacade.castShadow = true;
      gateFacade.receiveShadow = true;
      gateFacade.userData = { islandId: 'home' };
      homeGroup.add(gateFacade);
      clickableMeshes.push(gateFacade);

      // Triangular Gothic gable pediment above gatehouse
      const pedShape = new THREE.Shape();
      pedShape.moveTo(-1.55, 0);
      pedShape.lineTo(1.55, 0);
      pedShape.lineTo(0, 1.55);
      pedShape.closePath();
      const pedGeo = trackGeo(
        new THREE.ExtrudeGeometry(pedShape, { depth: 1.48, bevelEnabled: false })
      );
      pedGeo.translate(0, 0, -0.74);
      const pedMesh = new THREE.Mesh(pedGeo, matChampagneRoof);
      pedMesh.position.set(0, 4.9, 0.85);
      pedMesh.castShadow = true;
      homeGroup.add(pedMesh);

      const pedFinial = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.1, 0.72, 8)),
        matGold
      );
      pedFinial.position.set(0, 6.72, 0.85);
      homeGroup.add(pedFinial);

      // Multi-order recessed Gothic entrance archway
      [
        [1.06, 0.14, matWarmStone, 1.58],
        [0.9, 0.11, matGold, 1.56],
        [0.78, 0.08, matWarmStone, 1.54],
      ].forEach(([rad, tube, mat, pz]) => {
        const orderArch = new THREE.Mesh(
          trackGeo(
            new THREE.TorusGeometry(rad as number, tube as number, 12, 32, Math.PI)
          ),
          mat as THREE.Material
        );
        orderArch.position.set(0, 2.25, pz as number);
        orderArch.castShadow = true;
        homeGroup.add(orderArch);
      });
      const portalGlow = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(1.48, 1.95)),
        matWindowGlow
      );
      portalGlow.position.set(0, 2.25, 1.53);
      homeGroup.add(portalGlow);
      // Carved Gothic double-door mullion crossbars
      const doorBar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.08, 1.92, 0.08)),
        matBronze
      );
      doorBar.position.set(0, 2.25, 1.56);
      homeGroup.add(doorBar);
      addWarmPointLight(homeGroup, 0, 2.6, 2.4, '#FFD28A', 18);

      // Ornate Circular Carved Rose Window above the portal
      const roseOuter = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.56, 0.075, 10, 28)),
        matGold
      );
      roseOuter.position.set(0, 4.08, 1.56);
      const rosePane = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(0.52, 24)),
        matGothicGlass
      );
      rosePane.position.set(0, 4.08, 1.54);
      homeGroup.add(roseOuter, rosePane);
      for (let sp = 0; sp < 6; sp++) {
        const spoke = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.035, 1.04, 0.05)),
          matBronze
        );
        spoke.position.set(0, 4.08, 1.57);
        spoke.rotation.z = (sp / 6) * Math.PI;
        homeGroup.add(spoke);
      }

      // Central Gilded Ribbed Cupola Dome directly behind gatehouse
      addRibbedCupolaDome(homeGroup, 0, 1.4, -1.65, 1.72, 3.35, 'home');

      // Soaring High Royal Keep (tallest architectural crown in skyline)
      addOrnateCastleTower(homeGroup, -1.95, 1.4, -2.55, 0.92, 4.65, 3.45, matChampagneRoof, 'home', true, true);
      addOrnateCastleTower(homeGroup, 2.15, 1.4, -2.45, 0.72, 3.85, 2.65, matSlateRoof, 'home', true, true);

      // Twin Slender Gatehouse Spire Turrets
      addOrnateCastleTower(homeGroup, -1.52, 1.4, 1.25, 0.46, 3.35, 2.15, matChampagneRoof, 'home', true, true);
      addOrnateCastleTower(homeGroup, 1.52, 1.4, 1.25, 0.46, 3.35, 2.15, matChampagneRoof, 'home', true, true);

      // Left Wing: Pitched-roof Gothic Great Hall + buttresses + outer watch bastion
      addPitchedPalaceHall(homeGroup, -2.85, 1.4, -0.55, 2.45, 2.15, 1.65, matSlateRoof, 'home', 0.22);
      addOrnateCastleTower(homeGroup, -4.15, 1.0, 0.65, 0.62, 2.65, 1.85, matChampagneRoof, 'home', true, true);

      // Right Wing: Open Arched Renaissance Colonnade Loggia + Belvedere Rotunda
      addArchedLoggia(homeGroup, 2.75, 1.38, 0.35, 4, 0.66, 1.62, -0.28);
      addRibbedCupolaDome(homeGroup, 3.85, 1.0, -0.45, 0.78, 1.95, 'home');
      addOrnateCastleTower(homeGroup, 3.45, 1.2, -2.95, 0.56, 2.85, 1.95, matChampagneRoof, 'home', false, true);
      addOrnateCastleTower(homeGroup, -3.55, 1.2, -2.95, 0.56, 2.95, 2.05, matSlateRoof, 'home', false, true);

      // Connecting crenellated curtain walls
      addWallBattlements(homeGroup, -3.15, 2.15, 1.35, 2.15, 0.42);
      addWallBattlements(homeGroup, 3.1, 2.15, 1.35, 2.05, -0.42);

      // Multi-tier sculpted marble courtyard fountain
      const poolRim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.48, 0.16, 12, 36)),
        matIvory
      );
      poolRim.rotation.x = Math.PI / 2;
      poolRim.position.set(0, 0.54, 4.95);
      poolRim.receiveShadow = true;
      homeGroup.add(poolRim);

      const pool = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.42, 1.42, 0.14, 32)),
        matWaterPool
      );
      pool.position.set(0, 0.5, 4.95);
      homeGroup.add(pool);

      const fBase = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.18, 0.32, 0.78, 14)),
        matIvory
      );
      fBase.position.set(0, 0.88, 4.95);
      const fBowl = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.58, 0.22, 0.22, 18)),
        matGold
      );
      fBowl.position.set(0, 1.25, 4.95);
      const fSpire = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.12, 0.55, 10)),
        matGold
      );
      fSpire.position.set(0, 1.58, 4.95);
      homeGroup.add(fBase, fBowl, fSpire);

      // Carved stone waterfall sluice aqueduct arches built directly into cliff edge
      [
        [2.55, 0.44, 6.22, 1.65, 9.4, 0.3],
        [-2.75, 0.44, 6.08, 1.42, 8.8, -0.35],
      ].forEach(([wx, wy, wz, ww, wh, rot]) => {
        const sluice = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(ww * 0.56, 0.14, 10, 24, Math.PI)),
          matWarmStone
        );
        sluice.position.set(wx, wy + 0.1, wz - 0.18);
        sluice.rotation.y = rot;
        homeGroup.add(sluice);
        addWaterfall(homeGroup, wx, wy, wz, ww, wh, rot, 6);
      });

      // Royal garden trees & cypresses framing the palace
      addTree(homeGroup, -5.25, 0.44, -1.2, 1.28, matForestFoliage);
      addTree(homeGroup, 5.25, 0.44, -1.0, 1.22, matBlossomPale);
      addTree(homeGroup, -4.75, 0.44, 2.55, 1.08, matOliveFoliage);
      addTree(homeGroup, 4.85, 0.44, 2.45, 1.06, matBlossomWarm);
      addCypress(homeGroup, -2.1, 0.44, 4.5, 1.2);
      addCypress(homeGroup, 2.1, 0.44, 4.5, 1.15);
      addCypress(homeGroup, -5.0, 0.44, 0.85, 1.05);
      addCypress(homeGroup, 5.0, 0.44, 0.85, 1.05);
      addFlowerBeds(homeGroup, 7.1, 4.7, 64, 11);

      // -----------------------------------------------------------------------
      // 2. THE KNOWLEDGE GARDEN (Architectural Glass Conservatory & Gemstone Crystals)
      // -----------------------------------------------------------------------
      const gardenGroup = createIslandBase(
        'garden',
        [12.5, 1.4, -3.5],
        5.4,
        matGrassLush,
        2.3,
        1.65
      );

      const gardenTerrace = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(3.25, 3.65, 0.5, 24)),
        matIvory
      );
      gardenTerrace.position.set(0, 0.62, -0.3);
      gardenTerrace.receiveShadow = true;
      gardenGroup.add(gardenTerrace);

      const consBase = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.65, 2.8, 1.18, 24)),
        matGlass
      );
      consBase.position.set(0, 1.4, -0.3);
      consBase.userData = { islandId: 'garden' };
      gardenGroup.add(consBase);
      clickableMeshes.push(consBase);

      const consDome = new THREE.Mesh(
        trackGeo(
          new THREE.SphereGeometry(2.65, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2)
        ),
        matGlass
      );
      consDome.position.set(0, 1.95, -0.3);
      consDome.userData = { islandId: 'garden' };
      gardenGroup.add(consDome);
      clickableMeshes.push(consDome);

      const consRibGeo = trackGeo(
        new THREE.TorusGeometry(2.69, 0.065, 10, 44, Math.PI)
      );
      for (let a = 0; a < 6; a++) {
        const rib = new THREE.Mesh(consRibGeo, matGold);
        rib.position.set(0, 1.95, -0.3);
        rib.rotation.y = (a / 6) * Math.PI;
        gardenGroup.add(rib);
      }
      const consRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(2.72, 0.09, 10, 40)),
        matGold
      );
      consRing.rotation.x = Math.PI / 2;
      consRing.position.set(0, 1.95, -0.3);
      gardenGroup.add(consRing);

      addSpireRoof(gardenGroup, 0, 4.48, -0.3, 0.5, 1.0, matChampagneRoof, true);
      addTree(gardenGroup, 0, 0.85, -0.3, 1.12, matForestFoliage);
      addTree(gardenGroup, -3.5, 0.45, -1.7, 1.24, matBlossomPale);
      addTree(gardenGroup, 3.6, 0.45, -1.3, 1.18, matOliveFoliage);
      addCypress(gardenGroup, -3.1, 0.45, 2.3, 1.05);
      addCypress(gardenGroup, 3.1, 0.45, 2.2, 1.05);
      addLantern(gardenGroup, -1.3, 0.45, 3.3);
      addLantern(gardenGroup, 1.3, 0.45, 3.3);
      addFlowerBeds(gardenGroup, 4.9, 3.3, 52, 29);
      addWaterfall(gardenGroup, 1.6, 0.4, 4.7, 1.35, 8.0, 0.35, 5);

      // 8 Orbiting Faceted Gemstone Skill Crystals
      const skillCrystalGeo = trackGeo(new THREE.OctahedronGeometry(0.36, 0));
      const skillRingGeo = trackGeo(new THREE.TorusGeometry(0.52, 0.032, 10, 28));
      const jewelColors = [
        '#3D74B8',
        '#3A9FB0',
        '#C9869E',
        '#CFA658',
        '#8A79B8',
        '#4C946B',
        '#C47D64',
        '#4B8FBE',
      ];
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const r = 4.0;
        const crystalGroup = new THREE.Group();
        crystalGroup.position.set(
          Math.cos(angle) * r,
          2.65 + (i % 2) * 0.45,
          Math.sin(angle) * r
        );
        const jewelMat = trackMat(
          new THREE.MeshPhysicalMaterial({
            color: jewelColors[i],
            emissive: jewelColors[i],
            emissiveIntensity: 0.28,
            roughness: 0.08,
            metalness: 0.12,
            clearcoat: 1.0,
            transparent: true,
            opacity: 0.9,
            envMapIntensity: 1.6,
          })
        );
        const crystal = new THREE.Mesh(skillCrystalGeo, jewelMat);
        crystal.castShadow = true;
        crystal.userData = { islandId: 'garden', skillIndex: i };
        const ring = new THREE.Mesh(skillRingGeo, matGold);
        ring.rotation.x = Math.PI / 3;
        crystalGroup.add(crystal, ring);
        gardenGroup.add(crystalGroup);
        clickableMeshes.push(crystal);

        floatingOrbs.push({
          mesh: crystalGroup,
          baseY: crystalGroup.position.y,
          speed: 1.5,
          phase: i * 0.8,
          orbitAngle: angle,
          orbitRadius: r,
          parentGroup: gardenGroup,
          skillIndex: i,
        });
      }

      // -----------------------------------------------------------------------
      // 3. THE PROJECT GALLERY (Crystal Museum Pavilion)
      // -----------------------------------------------------------------------
      const galleryGroup = createIslandBase(
        'gallery',
        [-12.5, 2.2, -5.0],
        5.3,
        matGrass,
        3.7,
        1.65
      );

      const galPlinth = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(3.45, 3.8, 0.44, 24)),
        matIvory
      );
      galPlinth.position.set(0, 0.6, 0);
      galPlinth.receiveShadow = true;
      galleryGroup.add(galPlinth);

      const glassCyl = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.55, 2.7, 1.88, 24)),
        matGlass
      );
      glassCyl.position.set(0, 1.72, 0);
      glassCyl.userData = { islandId: 'gallery' };
      galleryGroup.add(glassCyl);
      clickableMeshes.push(glassCyl);

      const glassDome = new THREE.Mesh(
        trackGeo(
          new THREE.SphereGeometry(2.55, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2)
        ),
        matGlass
      );
      glassDome.position.set(0, 2.64, 0);
      glassDome.userData = { islandId: 'gallery' };
      galleryGroup.add(glassDome);
      clickableMeshes.push(glassDome);

      const galArchGeo = trackGeo(
        new THREE.TorusGeometry(2.61, 0.075, 12, 44, Math.PI)
      );
      for (let a = 0; a < 6; a++) {
        const archRib = new THREE.Mesh(galArchGeo, matGold);
        archRib.position.set(0, 2.64, 0);
        archRib.rotation.y = (a / 6) * Math.PI;
        galleryGroup.add(archRib);
      }

      addSpireRoof(galleryGroup, 0, 5.1, 0, 0.48, 1.32, matSlateRoof, true);
      addCastleTower(galleryGroup, -2.6, 0.72, -2.1, 0.48, 2.4, 1.65, matSlateRoof, 'gallery', true);
      addCastleTower(galleryGroup, 2.6, 0.72, -2.1, 0.48, 2.4, 1.65, matChampagneRoof, 'gallery', true);
      addCastleTower(galleryGroup, -2.6, 0.72, 2.1, 0.42, 2.0, 1.35, matChampagneRoof, 'gallery', false);
      addCastleTower(galleryGroup, 2.6, 0.72, 2.1, 0.42, 2.0, 1.35, matSlateRoof, 'gallery', false);

      const centerPrism = new THREE.Mesh(
        trackGeo(new THREE.IcosahedronGeometry(0.75, 0)),
        portalShaderMat
      );
      centerPrism.position.set(0, 2.45, 0);
      galleryGroup.add(centerPrism);
      addWarmPointLight(galleryGroup, 0, 2.4, 0, '#CBE9FA', 12);
      floatingOrbs.push({
        mesh: centerPrism,
        baseY: 2.45,
        speed: 1.3,
        phase: 0.2,
      });

      const holoGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.9, 0.08));
      for (let p = 0; p < 4; p++) {
        const ang = (p / 4) * Math.PI * 2 + 0.4;
        const holo = new THREE.Mesh(
          holoGeo,
          p % 2 === 0 ? matGold : matGlass
        );
        holo.position.set(Math.cos(ang) * 1.65, 1.82, Math.sin(ang) * 1.65);
        holo.lookAt(0, 1.82, 0);
        galleryGroup.add(holo);
        floatingOrbs.push({
          mesh: holo,
          baseY: 1.82,
          speed: 1.2,
          phase: p * 1.4,
        });
      }
      addTree(galleryGroup, -4.0, 0.45, 0.5, 1.04, matForestFoliage);
      addTree(galleryGroup, 4.0, 0.45, 0.5, 1.04, matBlossomPale);
      addFlowerBeds(galleryGroup, 4.8, 3.4, 42, 43);
      addWaterfall(galleryGroup, -1.8, 0.4, 4.4, 1.25, 7.6, -0.35, 5);

      // -----------------------------------------------------------------------
      // 4. THE HALL OF ACHIEVEMENTS (Grand Marble Colonnade)
      // -----------------------------------------------------------------------
      const achGroup = createIslandBase(
        'achievements',
        [8.8, -1.0, 9.5],
        5.0,
        matGrass,
        4.9,
        1.6
      );

      const achStep1 = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(3.25, 3.6, 0.3, 28)),
        matIvory
      );
      achStep1.position.set(0, 0.55, 0);
      achStep1.receiveShadow = true;
      achGroup.add(achStep1);

      const achStep2 = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.85, 3.05, 0.28, 28)),
        matWarmStone
      );
      achStep2.position.set(0, 0.82, 0);
      achStep2.receiveShadow = true;
      achGroup.add(achStep2);

      const colGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.25, 2.6, 16));
      const capGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.22, 0.22, 16));
      const bannerGeo = trackGeo(new THREE.PlaneGeometry(0.42, 1.22));
      for (let c = 0; c < 10; c++) {
        const ang = (c / 10) * Math.PI * 2;
        const col = new THREE.Mesh(colGeo, matIvory);
        col.position.set(Math.cos(ang) * 2.4, 2.2, Math.sin(ang) * 2.4);
        col.castShadow = true;
        col.receiveShadow = true;
        achGroup.add(col);

        const cap = new THREE.Mesh(capGeo, matGold);
        cap.position.set(Math.cos(ang) * 2.4, 3.5, Math.sin(ang) * 2.4);
        achGroup.add(cap);

        if (c % 2 === 0) {
          const bAng = ang + Math.PI / 10;
          const banner = new THREE.Mesh(
            bannerGeo,
            c % 4 === 0 ? matBannerBurgundy : matBannerSlate
          );
          banner.position.set(
            Math.cos(bAng) * 2.38,
            2.7,
            Math.sin(bAng) * 2.38
          );
          banner.lookAt(0, 2.7, 0);
          achGroup.add(banner);
        }
      }

      const achEntablature = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(2.4, 0.24, 14, 40)),
        matIvory
      );
      achEntablature.rotation.x = Math.PI / 2;
      achEntablature.position.set(0, 3.7, 0);
      achEntablature.castShadow = true;
      achEntablature.userData = { islandId: 'achievements' };
      achGroup.add(achEntablature);
      clickableMeshes.push(achEntablature);

      addSpireRoof(achGroup, 0, 3.82, -2.1, 0.52, 1.15, matChampagneRoof, true);

      // Center gilded trophy chalice
      const achPedestal = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.55, 0.78, 0.85, 16)),
        matIvory
      );
      achPedestal.position.set(0, 1.32, 0);
      achPedestal.castShadow = true;
      achGroup.add(achPedestal);

      const trophyGroup = new THREE.Group();
      trophyGroup.position.set(0, 2.3, 0);
      const cupStem = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.16, 0.32, 0.55, 14)),
        matGold
      );
      cupStem.position.y = -0.3;
      const cupBowl = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.68, 0.24, 0.85, 20)),
        matGold
      );
      cupBowl.position.y = 0.25;
      cupBowl.castShadow = true;
      const handleGeo = trackGeo(
        new THREE.TorusGeometry(0.32, 0.055, 10, 20, Math.PI)
      );
      const hLeft = new THREE.Mesh(handleGeo, matGold);
      hLeft.rotation.z = Math.PI / 2;
      hLeft.position.set(-0.54, 0.35, 0);
      const hRight = new THREE.Mesh(handleGeo, matGold);
      hRight.rotation.z = -Math.PI / 2;
      hRight.position.set(0.54, 0.35, 0);
      const trophyStar = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.24, 0)),
        matWindowGlow
      );
      trophyStar.position.y = 0.95;
      trophyGroup.add(cupStem, cupBowl, hLeft, hRight, trophyStar);
      achGroup.add(trophyGroup);
      floatingOrbs.push({
        mesh: trophyGroup,
        baseY: 2.3,
        speed: 1.4,
        phase: 0.5,
      });

      addTree(achGroup, -3.7, 0.45, -1.6, 1.05, matForestFoliage);
      addTree(achGroup, 3.7, 0.45, -1.4, 1.1, matBlossomPale);
      addCypress(achGroup, 3.4, 0.45, 2.2, 1.05);
      addLantern(achGroup, -3.0, 0.45, 2.3);
      addLantern(achGroup, 3.0, 0.45, 2.3);
      addFlowerBeds(achGroup, 4.6, 3.1, 44, 57);
      addWaterfall(achGroup, -1.2, 0.4, 4.4, 1.3, 7.2, -0.25, 5);

      // -----------------------------------------------------------------------
      // 5. THE LIBRARY (Warm Limestone Observatory Rotunda)
      // -----------------------------------------------------------------------
      const libGroup = createIslandBase(
        'library',
        [-8.2, -1.2, 9.2],
        4.9,
        matGrassLush,
        6.1,
        1.6
      );

      const libPlinth = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.95, 3.25, 0.38, 24)),
        matWarmStone
      );
      libPlinth.position.set(0, 0.6, 0);
      libPlinth.receiveShadow = true;
      libGroup.add(libPlinth);

      const libTier1 = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.35, 2.55, 1.55, 24)),
        matIvory
      );
      libTier1.position.set(0, 1.48, 0);
      libTier1.castShadow = true;
      libTier1.receiveShadow = true;
      libTier1.userData = { islandId: 'library' };
      libGroup.add(libTier1);
      clickableMeshes.push(libTier1);

      for (let lw = 0; lw < 10; lw++) {
        const ang = (lw / 10) * Math.PI * 2;
        const win1 = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.28, 0.78, 0.12)),
          matWindowGlow
        );
        win1.position.set(Math.cos(ang) * 2.42, 1.48, Math.sin(ang) * 2.42);
        win1.lookAt(0, 1.48, 0);
        libGroup.add(win1);

        const win2 = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.22, 0.56, 0.12)),
          matWindowGlow
        );
        win2.position.set(Math.cos(ang) * 1.68, 2.85, Math.sin(ang) * 1.68);
        win2.lookAt(0, 2.85, 0);
        libGroup.add(win2);
      }

      const libBalcony = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(2.4, 0.11, 10, 36)),
        matGold
      );
      libBalcony.rotation.x = Math.PI / 2;
      libBalcony.position.set(0, 2.28, 0);
      libGroup.add(libBalcony);

      const libTier2 = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.58, 1.8, 1.38, 24)),
        matWarmStone
      );
      libTier2.position.set(0, 2.9, 0);
      libTier2.castShadow = true;
      libTier2.userData = { islandId: 'library' };
      libGroup.add(libTier2);
      clickableMeshes.push(libTier2);

      const libDome = new THREE.Mesh(
        trackGeo(
          new THREE.SphereGeometry(1.6, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2)
        ),
        matSlateRoof
      );
      libDome.position.set(0, 3.55, 0);
      libDome.castShadow = true;
      libGroup.add(libDome);

      addSpireRoof(libGroup, 0, 4.95, 0, 0.42, 1.25, matGold, true);
      addWarmPointLight(libGroup, 0, 2.5, 2.2, '#FFCA7A', 13);

      for (let ln = 0; ln < 6; ln++) {
        const ang = (ln / 6) * Math.PI * 2;
        const lantern = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.16, 10, 10)),
          matWindowGlow
        );
        lantern.position.set(
          Math.cos(ang) * 3.15,
          2.65 + (ln % 2) * 0.5,
          Math.sin(ang) * 3.15
        );
        libGroup.add(lantern);
        floatingOrbs.push({
          mesh: lantern,
          baseY: lantern.position.y,
          speed: 1.5,
          phase: ln * 1.1,
        });
      }
      addTree(libGroup, -3.5, 0.45, -1.8, 1.1, matBlossomPale);
      addTree(libGroup, 3.5, 0.45, -1.6, 1.05, matForestFoliage);
      addFlowerBeds(libGroup, 4.5, 3.0, 38, 71);
      addWaterfall(libGroup, 1.1, 0.4, 4.2, 1.3, 7.2, 0.25, 5);

      // -----------------------------------------------------------------------
      // 6. THE CONTACT PORTAL (Twin-Tower Temple Gateway)
      // -----------------------------------------------------------------------
      const portalGroup = createIslandBase(
        'contact',
        [-14.2, 0.4, 2.8],
        5.0,
        matGrass,
        7.7,
        1.7
      );

      const portalDais1 = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(3.2, 3.55, 0.34, 28)),
        matWarmStone
      );
      portalDais1.position.set(0, 0.55, 0);
      portalDais1.receiveShadow = true;
      portalGroup.add(portalDais1);

      const portalDais2 = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.6, 2.85, 0.28, 28)),
        matIvory
      );
      portalDais2.position.set(0, 0.84, 0);
      portalDais2.receiveShadow = true;
      portalGroup.add(portalDais2);

      const arch = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(2.05, 0.24, 18, 48, Math.PI)),
        matGold
      );
      arch.position.set(0, 2.18, 0);
      arch.castShadow = true;
      arch.userData = { islandId: 'contact' };
      portalGroup.add(arch);
      clickableMeshes.push(arch);

      const innerArch = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.72, 0.08, 12, 40, Math.PI)),
        matIvory
      );
      innerArch.position.set(0, 2.18, 0);
      portalGroup.add(innerArch);

      addCastleTower(portalGroup, -2.25, 0.9, 0, 0.56, 2.0, 1.45, matChampagneRoof, 'contact', true);
      addCastleTower(portalGroup, 2.25, 0.9, 0, 0.56, 2.0, 1.45, matChampagneRoof, 'contact', true);

      const portalCrown = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.32, 0)),
        matWindowGlow
      );
      portalCrown.position.set(0, 4.6, 0);
      portalGroup.add(portalCrown);

      const portalVeil = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(1.72, 36)),
        portalShaderMat
      );
      portalVeil.position.set(0, 2.18, 0);
      portalVeil.userData = { islandId: 'contact' };
      portalGroup.add(portalVeil);
      clickableMeshes.push(portalVeil);
      addWarmPointLight(portalGroup, 0, 2.3, 1.5, '#DDF0FF', 14);

      addTree(portalGroup, -3.7, 0.45, -1.4, 1.1, matBlossomPale);
      addTree(portalGroup, 3.7, 0.45, -1.4, 1.1, matForestFoliage);
      addLantern(portalGroup, -3.0, 0.45, 1.9);
      addLantern(portalGroup, 3.0, 0.45, 1.9);
      addFlowerBeds(portalGroup, 4.6, 3.0, 40, 89);
      addWaterfall(portalGroup, 0.0, 0.4, 4.4, 1.4, 8.0, 0, 5);

      // -----------------------------------------------------------------------
      // ARCHITECTURAL COBBLED STONE VIADUCT BRIDGES WITH PARAPETS & KEYSTONES
      // -----------------------------------------------------------------------
      const createViaductBridge = (
        p1: [number, number, number],
        p2: [number, number, number]
      ) => {
        const v1 = new THREE.Vector3(p1[0], p1[1] + 0.45, p1[2]);
        const v2 = new THREE.Vector3(p2[0], p2[1] + 0.45, p2[2]);
        const dir = v2.clone().sub(v1).normalize();
        const perp = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(0.5);

        const mid = v1.clone().add(v2).multiplyScalar(0.5);
        mid.y += 1.5;
        const curve = new THREE.QuadraticBezierCurve3(v1, mid, v2);

        // True cobbled stone roadway built from aligned masonry segments flush with curve height
        const deckSegs = 18;
        for (let s = 0; s < deckSegs; s++) {
          const t0 = s / deckSegs;
          const t1 = (s + 1) / deckSegs;
          const a = curve.getPoint(t0);
          const b = curve.getPoint(t1);
          const segLen = a.distanceTo(b) + 0.08;
          const segMid = a.clone().add(b).multiplyScalar(0.5);
          const slab = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.98, 0.24, segLen)),
            matCobble
          );
          slab.position.copy(segMid);
          slab.lookAt(b);
          slab.castShadow = true;
          slab.receiveShadow = true;
          scene.add(slab);
        }

        // Heavy curved underside masonry arch vault
        const underMid = mid.clone();
        underMid.y += 0.96;
        const underCurve = new THREE.QuadraticBezierCurve3(
          v1.clone().add(new THREE.Vector3(0, -1.35, 0)),
          underMid,
          v2.clone().add(new THREE.Vector3(0, -1.35, 0))
        );
        const archSupport = new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(underCurve, 26, 0.28, 8, false)),
          matCastleWall
        );
        archSupport.castShadow = true;
        scene.add(archSupport);

        // Vertical carved spandrel piers tying deck to underside arch
        [0.18, 0.34, 0.5, 0.66, 0.82].forEach((t) => {
          const topPt = curve.getPoint(t);
          const botPt = underCurve.getPoint(t);
          const h = Math.max(0.18, topPt.y - botPt.y);
          const pier = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.22, h, 0.56)),
            matWarmStone
          );
          pier.position.set(topPt.x, botPt.y + h * 0.5, topPt.z);
          pier.rotation.y = Math.atan2(dir.x, dir.z);
          pier.castShadow = true;
          scene.add(pier);
        });

        [-1, 1].forEach((side) => {
          const offset = perp.clone().multiplyScalar(side);
          // Continuous sculpted limestone parapet wall flush on bridge deck
          const parapetCurve = new THREE.QuadraticBezierCurve3(
            v1.clone().add(offset).add(new THREE.Vector3(0, 0.26, 0)),
            mid.clone().add(offset).add(new THREE.Vector3(0, 0.26, 0)),
            v2.clone().add(offset).add(new THREE.Vector3(0, 0.26, 0))
          );
          const parapet = new THREE.Mesh(
            trackGeo(new THREE.TubeGeometry(parapetCurve, 28, 0.095, 6, false)),
            matCastleWall
          );
          parapet.castShadow = true;
          scene.add(parapet);

          const capRailCurve = new THREE.QuadraticBezierCurve3(
            v1.clone().add(offset).add(new THREE.Vector3(0, 0.4, 0)),
            mid.clone().add(offset).add(new THREE.Vector3(0, 0.4, 0)),
            v2.clone().add(offset).add(new THREE.Vector3(0, 0.4, 0))
          );
          const capRail = new THREE.Mesh(
            trackGeo(new THREE.TubeGeometry(capRailCurve, 28, 0.052, 8, false)),
            matGold
          );
          scene.add(capRail);

          [0.25, 0.5, 0.75].forEach((t) => {
            const pt = capRailCurve.getPoint(t);
            const post = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(0.14, 0.52, 0.14)),
              matWarmStone
            );
            post.position.set(pt.x, pt.y - 0.16, pt.z);
            scene.add(post);
            if (t === 0.5) {
              const orb = new THREE.Mesh(
                trackGeo(new THREE.SphereGeometry(0.085, 10, 10)),
                matWindowGlow
              );
              orb.position.set(pt.x, pt.y + 0.18, pt.z);
              scene.add(orb);
            }
          });
        });
      };

      createViaductBridge([0, 2.6, -2.5], [12.5, 1.4, -3.5]);
      createViaductBridge([0, 2.6, -2.5], [-12.5, 2.2, -5.0]);
      createViaductBridge([0, 2.6, -2.5], [8.8, -1.0, 9.5]);
      createViaductBridge([0, 2.6, -2.5], [-8.2, -1.2, 9.2]);
      createViaductBridge([-8.2, -1.2, 9.2], [-14.2, 0.4, 2.8]);
      createViaductBridge([-12.5, 2.2, -5.0], [-14.2, 0.4, 2.8]);

      // -----------------------------------------------------------------------
      // DISTANT FLOATING CITADELS (Layered Atmospheric Depth)
      // -----------------------------------------------------------------------
      [
        { pos: [-38, 6, -36], r: 4.5, h: 7.4, wf: true },
        { pos: [38, 7, -32], r: 5.2, h: 8.4, wf: true },
        { pos: [28, 4, 4], r: 4.0, h: 6.2, wf: true },
        { pos: [-45, 1, 15], r: 3.8, h: 5.6, wf: false },
        { pos: [44, 1, 18], r: 4.2, h: 6.0, wf: true },
        { pos: [4, 8, -54], r: 5.8, h: 9.2, wf: true },
      ].forEach((dIsl, idx) => {
        const dg = new THREE.Group();
        dg.position.set(dIsl.pos[0], dIsl.pos[1], dIsl.pos[2]);
        const dTop = new THREE.Mesh(
          sculptOrganicIslandTop(
            trackGeo(new THREE.CylinderGeometry(dIsl.r, dIsl.r * 0.88, 0.8, 16, 1)),
            idx * 2.1,
            dIsl.r
          ),
          matGrass
        );
        const dRock = new THREE.Mesh(
          sculptCraggyConeGeometry(
            trackGeo(new THREE.ConeGeometry(dIsl.r * 0.88, dIsl.h, 12, 4)),
            idx * 3.7,
            dIsl.r
          ),
          matCliffRock
        );
        dRock.rotation.x = Math.PI;
        dRock.position.y = -(dIsl.h * 0.5 + 0.35);
        const dTower = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.7, 1.0, 2.9, 12)),
          matIvory
        );
        dTower.position.y = 1.65;
        dg.add(dTop, dRock, dTower);
        addSpireRoof(
          dg,
          0,
          3.05,
          0,
          0.92,
          1.95,
          idx % 2 === 0 ? matChampagneRoof : matSlateRoof,
          false
        );
        if (dIsl.wf) {
          addWaterfall(dg, 0, 0.3, dIsl.r * 0.82, 1.15, 7.4, 0, 3);
        }
        scene.add(dg);
      });

      // -----------------------------------------------------------------------
      // TWO DISTANT IVORY-GOLD SKY AIRSHIPS (Matching Panorama Artwork)
      // -----------------------------------------------------------------------
      const airships: Array<{
        group: THREE.Group;
        radius: number;
        angle: number;
        speed: number;
        yBase: number;
      }> = [];
      [
        { r: 22, a: 0.9, y: 12.2, s: 0.032, sc: 0.95 },
        { r: 29, a: 3.6, y: 10.6, s: -0.025, sc: 0.8 },
      ].forEach((cfg) => {
        const ship = new THREE.Group();
        const balloon = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(1.1, 18, 14)),
          matIvory
        );
        balloon.scale.set(1.9, 0.95, 0.95);
        const band = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.95, 0.05, 8, 24)),
          matGold
        );
        band.rotation.y = Math.PI / 2;
        const gondola = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.15, 0.34, 0.44)),
          matBronze
        );
        gondola.position.y = -1.45;
        const fin = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.65, 0.55, 0.06)),
          matChampagneRoof
        );
        fin.position.set(-1.65, 0, 0);
        ship.add(balloon, band, gondola, fin);
        ship.scale.setScalar(cfg.sc);
        ship.position.set(
          Math.cos(cfg.a) * cfg.r,
          cfg.y,
          Math.sin(cfg.a) * cfg.r
        );
        scene.add(ship);
        airships.push({
          group: ship,
          radius: cfg.r,
          angle: cfg.a,
          speed: cfg.s,
          yBase: cfg.y,
        });
      });

      // -----------------------------------------------------------------------
      // VOLUMETRIC-FEELING SOFT-SPRITE CLOUD SEA
      // -----------------------------------------------------------------------
      const cloudSprites: Array<{ sprite: THREE.Sprite; speed: number }> = [];
      const sharedCloudMat = trackMat(
        new THREE.SpriteMaterial({
          map: cloudTex,
          color: initialPreset.cloudTint,
          transparent: true,
          opacity: initialPreset.cloudOpacity,
          depthWrite: false,
        })
      );
      const cloudCount = isCompactDevice ? 44 : 80;
      for (let i = 0; i < cloudCount; i++) {
        const sp = new THREE.Sprite(sharedCloudMat);
        const angle = seededNoise(i * 11.3) * Math.PI * 2;
        const dist = 6 + seededNoise(i * 13.7) * 76;
        const w = 14 + seededNoise(i * 5.3) * 18;
        sp.scale.set(w, w * (0.42 + seededNoise(i * 3.1) * 0.14), 1);
        sp.position.set(
          Math.cos(angle) * dist,
          -12.8 + seededNoise(i * 17.1) * 6.8,
          Math.sin(angle) * dist
        );
        scene.add(sp);
        cloudSprites.push({
          sprite: sp,
          speed: 0.12 + seededNoise(i * 19.3) * 0.24,
        });
      }

      // -----------------------------------------------------------------------
      // ATMOSPHERIC DUST MOTES, BLOSSOM PETALS, FIREFLIES & BIRDS
      // -----------------------------------------------------------------------
      const moteCount = isCompactDevice ? 70 : 140;
      const moteGeo = trackGeo(new THREE.BufferGeometry());
      const motePos = new Float32Array(moteCount * 3);
      for (let i = 0; i < moteCount; i++) {
        motePos[i * 3] = (seededNoise(i * 1.1) - 0.5) * 68;
        motePos[i * 3 + 1] = -3 + seededNoise(i * 2.2) * 22;
        motePos[i * 3 + 2] = (seededNoise(i * 3.3) - 0.5) * 68;
      }
      moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
      const moteMat = trackMat(
        new THREE.PointsMaterial({
          map: sparkleTex,
          color: '#FFF5DA',
          size: 0.42,
          transparent: true,
          opacity: 0.46,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const particles = new THREE.Points(moteGeo, moteMat);
      scene.add(particles);

      const petalCount = isCompactDevice ? 50 : 100;
      const petalGeo = trackGeo(new THREE.BufferGeometry());
      const petalPos = new Float32Array(petalCount * 3);
      for (let i = 0; i < petalCount; i++) {
        petalPos[i * 3] = (seededNoise(i * 4.7) - 0.5) * 64;
        petalPos[i * 3 + 1] = -2 + seededNoise(i * 5.9) * 20;
        petalPos[i * 3 + 2] = (seededNoise(i * 6.3) - 0.5) * 64;
      }
      petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
      const petalMat = trackMat(
        new THREE.PointsMaterial({
          map: petalTex,
          color: '#FFFFFF',
          size: 0.5,
          transparent: true,
          opacity: 0.78,
          alphaTest: 0.08,
          depthWrite: false,
        })
      );
      const petals = new THREE.Points(petalGeo, petalMat);
      scene.add(petals);

      const fireflyCount = 85;
      const fireflyGeo = trackGeo(new THREE.BufferGeometry());
      const fireflyPos = new Float32Array(fireflyCount * 3);
      for (let i = 0; i < fireflyCount; i++) {
        fireflyPos[i * 3] = (seededNoise(i * 9.1) - 0.5) * 44;
        fireflyPos[i * 3 + 1] = -1 + seededNoise(i * 10.7) * 11;
        fireflyPos[i * 3 + 2] = (seededNoise(i * 11.9) - 0.5) * 40;
      }
      fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3));
      const fireflyMat = trackMat(
        new THREE.PointsMaterial({
          map: sparkleTex,
          color: '#FFE099',
          size: 0.85,
          transparent: true,
          opacity: initialPreset.fireflyOpacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const fireflies = new THREE.Points(fireflyGeo, fireflyMat);
      scene.add(fireflies);

      const birds: Array<{
        group: THREE.Group;
        leftWing: THREE.Mesh;
        rightWing: THREE.Mesh;
        radius: number;
        angle: number;
        speed: number;
        yBase: number;
      }> = [];
      const wingGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.03, 0.14));
      for (let b = 0; b < 10; b++) {
        const bird = new THREE.Group();
        const leftWing = new THREE.Mesh(wingGeo, matIvory);
        leftWing.position.x = -0.28;
        const rightWing = new THREE.Mesh(wingGeo, matIvory);
        rightWing.position.x = 0.28;
        bird.add(leftWing, rightWing);
        const r = 11 + b * 2.8;
        const a = b * 0.85;
        bird.position.set(
          Math.cos(a) * r,
          7.8 + (b % 3) * 1.6,
          Math.sin(a) * r
        );
        scene.add(bird);
        birds.push({
          group: bird,
          leftWing,
          rightWing,
          radius: r,
          angle: a,
          speed: 0.15 + (b % 3) * 0.035,
          yBase: bird.position.y,
        });
      }

      // -----------------------------------------------------------------------
      // RAYCASTING FOR CLICK & HOVER
      // -----------------------------------------------------------------------
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downPos = { x: 0, y: 0 };
      let lastHoverCheck = 0;

      const getPointerHit = (
        clientX: number,
        clientY: number
      ): { islandId: IslandId; skillIndex?: number } | null => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0 && hits[0].object.userData?.islandId) {
          return {
            islandId: hits[0].object.userData.islandId as IslandId,
            skillIndex:
              typeof hits[0].object.userData.skillIndex === 'number'
                ? (hits[0].object.userData.skillIndex as number)
                : undefined,
          };
        }
        return null;
      };

      const onPointerDown = (ev: PointerEvent) => {
        downPos = { x: ev.clientX, y: ev.clientY };
      };

      const onPointerMove = (ev: PointerEvent) => {
        if (!stateRef.current.entered) return;
        const now = performance.now();
        if (now - lastHoverCheck < 40) return;
        lastHoverCheck = now;

        const hit = getPointerHit(ev.clientX, ev.clientY);
        const hitId = hit ? hit.islandId : null;
        renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
        if (stateRef.current.hoveredId !== hitId) {
          stateRef.current.hoveredId = hitId;
          callbacksRef.current.onHoverIsland(hitId);
        }
      };

      const onPointerUp = (ev: PointerEvent) => {
        if (!stateRef.current.entered) return;
        const dx = ev.clientX - downPos.x;
        const dy = ev.clientY - downPos.y;
        if (Math.hypot(dx, dy) < 6) {
          const hit = getPointerHit(ev.clientX, ev.clientY);
          if (hit) {
            if (typeof hit.skillIndex === 'number') {
              callbacksRef.current.onSelectIsland('garden');
              callbacksRef.current.onSelectSkill(hit.skillIndex);
            } else {
              callbacksRef.current.onSelectIsland(hit.islandId);
            }
          }
        }
      };

      const onContextLost = (e: Event) => {
        e.preventDefault();
        setWebglFallback(true);
      };
      const onContextRestored = () => setWebglFallback(false);

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener(
        'webglcontextrestored',
        onContextRestored
      );

      const onResize = () => {
        if (!container || disposed) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);

      if (!isSoftwareGl && !isCompactDevice) {
        renderer.compile(scene, camera);
      }

      callbacksRef.current.onSceneReady();

      const clock = new THREE.Clock();
      const targetColor = new THREE.Color();
      const targetSunDir = new THREE.Vector3();
      const tourPos = new THREE.Vector3();
      const tourLook = new THREE.Vector3();

      const animate = () => {
        if (disposed) return;

        const dt = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.getElapsedTime();
        const rm = stateRef.current.reducedMotion;
        const skyLerp = rm ? 1 : 1 - Math.exp(-2.4 * dt);
        const preset = SKY_PRESETS[stateRef.current.timeOfDay];

        portalShaderMat.uniforms.uTime.value = elapsed;
        skyMat.uniforms.uTime.value = elapsed;

        // Smooth atmospheric transition across Day / Sunset / Night
        targetColor.set(preset.top);
        skyMat.uniforms.uTop.value.lerp(targetColor, skyLerp);
        targetColor.set(preset.mid);
        skyMat.uniforms.uMid.value.lerp(targetColor, skyLerp);
        targetColor.set(preset.rose);
        skyMat.uniforms.uRose.value.lerp(targetColor, skyLerp);
        targetColor.set(preset.horizon);
        skyMat.uniforms.uHorizon.value.lerp(targetColor, skyLerp);
        targetSunDir.set(...preset.sunDir).normalize();
        skyMat.uniforms.uSunDir.value.lerp(targetSunDir, skyLerp);
        skyMat.uniforms.uNightMix.value +=
          (preset.nightMix - skyMat.uniforms.uNightMix.value) * skyLerp;

        targetColor.set(preset.bg);
        if (scene.background instanceof THREE.Color) {
          scene.background.lerp(targetColor, skyLerp);
        }
        if (scene.fog instanceof THREE.FogExp2) {
          targetColor.set(preset.fog);
          scene.fog.color.lerp(targetColor, skyLerp);
          scene.fog.density += (preset.fogDensity - scene.fog.density) * skyLerp;
        }
        targetColor.set(preset.hemiSky);
        hemiLight.color.lerp(targetColor, skyLerp);
        targetColor.set(preset.hemiGround);
        hemiLight.groundColor.lerp(targetColor, skyLerp);
        hemiLight.intensity += (preset.hemiIntensity - hemiLight.intensity) * skyLerp;
        targetColor.set(preset.sunColor);
        sunLight.color.lerp(targetColor, skyLerp);
        sunLight.intensity += (preset.sunIntensity - sunLight.intensity) * skyLerp;
        targetColor.set(preset.fillColor);
        fillLight.color.lerp(targetColor, skyLerp);
        fillLight.intensity += (preset.fillIntensity - fillLight.intensity) * skyLerp;

        renderer.toneMappingExposure +=
          (preset.exposure - renderer.toneMappingExposure) * skyLerp;
        if ('environmentIntensity' in scene) {
          scene.environmentIntensity +=
            (preset.envIntensity - scene.environmentIntensity) * skyLerp;
        }
        matWindowGlow.emissiveIntensity +=
          (preset.windowEmissive - matWindowGlow.emissiveIntensity) * skyLerp;
        matGothicGlass.emissiveIntensity +=
          (preset.windowEmissive * 0.85 - matGothicGlass.emissiveIntensity) * skyLerp;
        accentLights.forEach((pl) => {
          pl.intensity += (preset.accentLightIntensity - pl.intensity) * skyLerp;
        });

        targetColor.set(preset.cloudTint);
        sharedCloudMat.color.lerp(targetColor, skyLerp);
        sharedCloudMat.opacity +=
          (preset.cloudOpacity - sharedCloudMat.opacity) * skyLerp;
        rayMat.opacity += (preset.rayOpacity - rayMat.opacity) * skyLerp;
        targetColor.set(preset.oceanColor);
        oceanMat.color.lerp(targetColor, skyLerp);
        starMat.opacity += (preset.starOpacity - starMat.opacity) * skyLerp;
        moonMat.opacity += (preset.nightMix - moonMat.opacity) * skyLerp;
        fireflyMat.opacity += (preset.fireflyOpacity - fireflyMat.opacity) * skyLerp;

        // Cinematic Auto-Tour mode
        if (stateRef.current.tourActive) {
          stateRef.current.tourTimer += dt;
          if (stateRef.current.tourTimer >= 7.0) {
            stateRef.current.tourTimer = 0;
            stateRef.current.tourIndex =
              (stateRef.current.tourIndex + 1) % ISLANDS.length;
            callbacksRef.current.onTourStopChange?.(
              ISLANDS[stateRef.current.tourIndex].id
            );
          }
          const stop = ISLANDS[stateRef.current.tourIndex];
          const baseDx = stop.cameraPos[0] - stop.cameraTarget[0];
          const baseDz = stop.cameraPos[2] - stop.cameraTarget[2];
          const orbitRad = Math.hypot(baseDx, baseDz);
          const driftAngle =
            Math.atan2(baseDx, baseDz) +
            Math.sin(stateRef.current.tourTimer * 0.45) * 0.52;
          tourPos.set(
            stop.cameraTarget[0] + Math.sin(driftAngle) * orbitRad * 0.96,
            stop.cameraPos[1] + Math.cos(elapsed * 0.45) * 0.42,
            stop.cameraTarget[2] + Math.cos(driftAngle) * orbitRad * 0.96
          );
          tourLook.set(...stop.cameraTarget);
          const tourAlpha = rm ? 1 : 1 - Math.exp(-1.9 * dt);
          camera.position.lerp(tourPos, tourAlpha);
          controls.target.lerp(tourLook, tourAlpha);
        } else {
          const anim = stateRef.current.cameraAnim;
          if (anim && anim.active) {
            const alpha = 1 - Math.exp(-3.4 * dt);
            camera.position.lerp(anim.endPos, alpha);
            controls.target.lerp(anim.endLook, alpha);
            if (
              camera.position.distanceTo(anim.endPos) < 0.06 &&
              controls.target.distanceTo(anim.endLook) < 0.06
            ) {
              camera.position.copy(anim.endPos);
              controls.target.copy(anim.endLook);
              anim.active = false;
            }
          } else if (!stateRef.current.entered && !rm) {
            camera.position.x = Math.sin(elapsed * 0.14) * 3.5;
            camera.position.z =
              INTRO_CAMERA.pos[2] + Math.cos(elapsed * 0.14) * 1.8;
          }
        }

        if (!rm) {
          ISLANDS.forEach((isl, idx) => {
            const grp = islandGroups[isl.id];
            if (grp) {
              grp.position.y =
                isl.position[1] + Math.sin(elapsed * 0.65 + idx * 1.1) * 0.2;
            }
          });

          floatingShards.forEach((sh) => {
            sh.mesh.position.y =
              sh.baseY + Math.sin(elapsed * 0.9 + sh.phase) * 0.28;
          });

          floatingOrbs.forEach((orb) => {
            orb.mesh.rotation.y += dt * 0.75;
            orb.mesh.position.y =
              orb.baseY + Math.sin(elapsed * orb.speed + orb.phase) * 0.18;
            if (
              orb.orbitRadius &&
              orb.orbitAngle !== undefined &&
              orb.skillIndex !== undefined
            ) {
              const isSelected =
                stateRef.current.activeIslandId === 'garden' &&
                stateRef.current.selectedSkillIdx === orb.skillIndex;
              const targetScale = isSelected
                ? 1.42 + Math.sin(elapsed * 4.5) * 0.08
                : 1.0;
              orb.mesh.scale.lerp(
                _projVec.set(targetScale, targetScale, targetScale),
                0.15
              );
              orb.orbitAngle += dt * (isSelected ? 0.05 : 0.2);
              orb.mesh.position.x = Math.cos(orb.orbitAngle) * orb.orbitRadius;
              orb.mesh.position.z = Math.sin(orb.orbitAngle) * orb.orbitRadius;
            }
          });

          flags.forEach((f) => {
            f.mesh.rotation.y = Math.sin(elapsed * 4.2 + f.phase) * 0.25;
          });

          waterfallTex.offset.y += dt * 0.78;
          waterNormal.offset.x += dt * 0.025;
          waterNormal.offset.y += dt * 0.015;
          poolNormal.offset.x += dt * 0.04;
          poolNormal.offset.y -= dt * 0.03;

          waterfallMistSprites.forEach((ms) => {
            ms.sprite.position.y =
              ms.baseY + Math.sin(elapsed * 1.1 + ms.phase) * 0.45;
          });

          cloudSprites.forEach((c) => {
            c.sprite.position.x += dt * c.speed;
            if (c.sprite.position.x > 82) c.sprite.position.x = -82;
          });

          airships.forEach((s) => {
            s.angle += dt * s.speed;
            s.group.position.x = Math.cos(s.angle) * s.radius;
            s.group.position.z = Math.sin(s.angle) * s.radius;
            s.group.position.y = s.yBase + Math.sin(elapsed * 0.6 + s.angle) * 0.3;
            s.group.rotation.y = s.speed >= 0 ? -s.angle + Math.PI / 2 : -s.angle - Math.PI / 2;
          });

          birds.forEach((b) => {
            b.angle += dt * b.speed;
            b.group.position.x = Math.cos(b.angle) * b.radius;
            b.group.position.z = Math.sin(b.angle) * b.radius;
            b.group.position.y =
              b.yBase + Math.sin(elapsed * 1.8 + b.angle) * 0.32;
            b.group.rotation.y = -b.angle;
            const flap = Math.sin(elapsed * 7 + b.angle) * 0.35;
            b.leftWing.rotation.z = flap;
            b.rightWing.rotation.z = -flap;
          });

          particles.rotation.y = elapsed * 0.018;
          petals.rotation.y = -elapsed * 0.028;
          fireflies.rotation.y = elapsed * 0.015;
          starField.rotation.y = elapsed * 0.004;
        }

        // Direct DOM compass needle update
        const needle = callbacksRef.current.compassNeedleRef?.current;
        if (needle) {
          const azim = Math.atan2(
            camera.position.x - controls.target.x,
            camera.position.z - controls.target.z
          );
          needle.style.transform = `rotate(${((azim * 180) / Math.PI).toFixed(1)}deg)`;
        }

        // Selection ring
        const targetRingId =
          stateRef.current.activeIslandId || stateRef.current.hoveredId;
        if (targetRingId && islandGroups[targetRingId]) {
          const grp = islandGroups[targetRingId]!;
          selectionRing.position.set(
            grp.position.x,
            grp.position.y + 0.52,
            grp.position.z
          );
          const scalePulse = rm ? 1 : 1 + Math.sin(elapsed * 2.4) * 0.03;
          const scaleBase = targetRingId === 'home' ? 1.18 : 0.88;
          selectionRing.scale.setScalar(scaleBase * scalePulse);
          ringMat.opacity = stateRef.current.activeIslandId ? 0.58 : 0.35;
        } else {
          ringMat.opacity = 0;
        }

        controls.update();
        renderer.render(scene, camera);

        // Update 2D projected beacons
        const labelLayer = labelLayerRef.current;
        if (labelLayer) {
          const cw = container.clientWidth || window.innerWidth;
          const ch = container.clientHeight || window.innerHeight;
          const showIslands =
            stateRef.current.entered &&
            !stateRef.current.activeIslandId &&
            !stateRef.current.tourActive;
          const showSkills =
            stateRef.current.entered &&
            stateRef.current.activeIslandId === 'garden' &&
            !stateRef.current.tourActive;

          ISLANDS.forEach((isl) => {
            const el = labelLayer.querySelector<HTMLElement>(
              `[data-beacon="${isl.id}"]`
            );
            if (!el) return;
            if (!showIslands) {
              el.style.opacity = '0';
              el.style.pointerEvents = 'none';
              return;
            }
            const grp = islandGroups[isl.id];
            const yHeight = isl.id === 'home' ? 9.8 : 5.4;
            _projVec.set(
              isl.position[0],
              (grp ? grp.position.y : isl.position[1]) + yHeight,
              isl.position[2]
            );
            _projVec.project(camera);
            if (_projVec.z > 1) {
              el.style.opacity = '0';
              el.style.pointerEvents = 'none';
            } else {
              const sx = (_projVec.x * 0.5 + 0.5) * cw;
              const sy = (-_projVec.y * 0.5 + 0.5) * ch;
              el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(
                1
              )}px, 0) translate(-50%, -50%)`;
              el.style.opacity = '1';
              el.style.pointerEvents = 'auto';
            }
          });

          SKILLS_ORBIT.forEach((_, idx) => {
            const el = labelLayer.querySelector<HTMLElement>(
              `[data-skill-beacon="${idx}"]`
            );
            if (!el) return;
            if (!showSkills) {
              el.style.opacity = '0';
              el.style.pointerEvents = 'none';
              return;
            }
            const orb = floatingOrbs.find(
              (o) => o.parentGroup === gardenGroup && o.skillIndex === idx
            );
            if (!orb) return;
            orb.mesh.getWorldPosition(_projVec);
            _projVec.y += 0.82;
            _projVec.project(camera);
            if (_projVec.z > 1) {
              el.style.opacity = '0';
              el.style.pointerEvents = 'none';
            } else {
              const sx = (_projVec.x * 0.5 + 0.5) * cw;
              const sy = (-_projVec.y * 0.5 + 0.5) * ch;
              el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(
                1
              )}px, 0) translate(-50%, -50%)`;
              el.style.opacity = '1';
              el.style.pointerEvents = 'auto';
            }
          });
        }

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
        controls.removeEventListener('start', onControlsStart);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener(
          'webglcontextlost',
          onContextLost
        );
        renderer.domElement.removeEventListener(
          'webglcontextrestored',
          onContextRestored
        );
        controls.dispose();
        disposables.forEach((item) => item.dispose());
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      setWebglFallback(true);
      callbacksRef.current.onSceneReady();
      return undefined;
    }
  }, []);

  if (webglFallback) {
    return (
      <div className="fixed inset-0 z-0 w-full h-full sky-backdrop flex items-center justify-center p-8 text-center">
        <div className="max-w-md aether-hud-surface rounded-lg border border-champagne-gold/40 p-6">
          <span
            className="material-symbols-outlined text-primary text-3xl mb-2"
            aria-hidden="true"
          >
            public
          </span>
          <h2 className="font-headline text-2xl text-on-surface mb-2">
            Aether Archipelago
          </h2>
          <p className="font-body text-sm text-on-surface-variant">
            Use the island navigation bar below to explore all six floating islands.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        ref={mountRef}
        className="fixed inset-0 z-0 w-full h-full"
        aria-label="Interactive 3D Floating Archipelago of Arjun Jayraj"
      />
      <div
        ref={labelLayerRef}
        className="fixed inset-0 z-10 pointer-events-none overflow-hidden"
      >
        {ISLANDS.map((isl) => (
          <button
            key={isl.id}
            data-beacon={isl.id}
            type="button"
            onClick={() => onSelectIsland(isl.id)}
            style={{
              opacity: 0,
              pointerEvents: 'none',
              transition: 'opacity 250ms ease',
            }}
            className="hidden sm:inline-flex absolute top-0 left-0 aether-hud-surface items-center gap-1.5 px-3 py-1 rounded-full border border-champagne-gold/50 hover:border-primary hover:bg-primary-container text-on-surface shadow-sm cursor-pointer whitespace-nowrap"
          >
            <span className="font-label text-xs font-medium text-primary tabular-nums">
              {isl.number}
            </span>
            <span className="font-headline text-sm font-semibold text-on-surface whitespace-nowrap">
              {isl.name}
            </span>
          </button>
        ))}
        {SKILLS_ORBIT.map((sk, idx) => {
          const isSelected = selectedSkillIdx === idx;
          return (
            <button
              key={sk.name}
              type="button"
              data-skill-beacon={idx}
              onClick={() => onSelectSkill(isSelected ? null : idx)}
              style={{
                opacity: 0,
                pointerEvents: 'none',
                transition: 'opacity 250ms ease, background-color 180ms ease',
              }}
              className={`hidden sm:inline-flex absolute top-0 left-0 items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer shadow-sm ${
                isSelected
                  ? 'bg-primary text-on-primary border-primary'
                  : 'aether-hud-surface border-sage-green text-on-secondary-container hover:border-primary hover:bg-primary-container'
              }`}
            >
              <span className="font-label text-xs font-bold whitespace-nowrap">
                {sk.name}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
