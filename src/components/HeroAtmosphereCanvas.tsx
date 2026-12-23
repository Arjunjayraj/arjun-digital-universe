import { useEffect, useRef } from 'react';
import type { TimeOfDay } from '../data/portfolioData';

interface HeroAtmosphereCanvasProps {
  sky: TimeOfDay;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  twinkleSpeed: number;
}

export function HeroAtmosphereCanvas({ sky }: HeroAtmosphereCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const skyRef = useRef<TimeOfDay>(sky);
  skyRef.current = sky;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = canvas.clientWidth || window.innerWidth;
    let height = canvas.clientHeight || 640;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let pointerX = 0;
    let pointerY = 0;
    let frameId = 0;
    let disposed = false;

    const resize = () => {
      if (!canvas) return;
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || 640;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles: Particle[] = Array.from({ length: 58 }, (_, i) => ({
      x: ((i * 73.13) % 100) / 100,
      y: ((i * 41.77) % 100) / 100,
      r: 0.9 + (i % 4) * 0.65,
      vy: 0.008 + (i % 5) * 0.004,
      vx: ((i % 7) - 3) * 0.0018,
      phase: i * 1.13,
      twinkleSpeed: 1.1 + (i % 4) * 0.45,
    }));

    const onMove = (ev: MouseEvent) => {
      pointerX = (ev.clientX / window.innerWidth - 0.5) * 18;
      pointerY = (ev.clientY / window.innerHeight - 0.5) * 12;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMove, { passive: true });

    const draw = (timeSec: number) => {
      ctx.clearRect(0, 0, width, height);
      const mode = skyRef.current;

      for (const p of particles) {
        const px =
          (((p.x + timeSec * p.vx + Math.sin(timeSec * 0.6 + p.phase) * 0.012) % 1) + 1) % 1;
        const py =
          mode === 'night' && p.r < 1.8
            ? p.y
            : (((p.y - timeSec * p.vy) % 1) + 1) % 1;

        const sx = px * width - pointerX * (p.r * 0.35);
        const sy = py * height - pointerY * (p.r * 0.25);
        const pulse = 0.42 + 0.58 * (Math.sin(timeSec * p.twinkleSpeed + p.phase) * 0.5 + 0.5);

        if (mode === 'day') {
          const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, p.r * 3.4);
          grad.addColorStop(0, `rgba(255, 246, 214, ${0.72 * pulse})`);
          grad.addColorStop(1, 'rgba(255, 240, 190, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sx, sy, p.r * 3.4, 0, Math.PI * 2);
          ctx.fill();
        } else if (mode === 'sunset') {
          const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, p.r * 4.2);
          grad.addColorStop(0, `rgba(255, 210, 132, ${0.85 * pulse})`);
          grad.addColorStop(0.5, `rgba(235, 130, 108, ${0.32 * pulse})`);
          grad.addColorStop(1, 'rgba(235, 120, 96, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sx, sy, p.r * 4.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Starry night: crisp stars + warm floating fireflies
          const isFirefly = p.r >= 1.8;
          const radius = isFirefly ? p.r * 4.2 : p.r * 1.9;
          const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius);
          if (isFirefly) {
            grad.addColorStop(0, `rgba(255, 232, 148, ${0.95 * pulse})`);
            grad.addColorStop(0.45, `rgba(255, 198, 96, ${0.36 * pulse})`);
            grad.addColorStop(1, 'rgba(255, 180, 72, 0)');
          } else {
            grad.addColorStop(0, `rgba(240, 246, 255, ${0.92 * pulse})`);
            grad.addColorStop(1, 'rgba(180, 205, 255, 0)');
          }
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sx, sy, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    if (prefersReduced) {
      draw(0);
    } else {
      const start = performance.now();
      const loop = (now: number) => {
        if (disposed) return;
        draw((now - start) * 0.001);
        frameId = requestAnimationFrame(loop);
      };
      frameId = requestAnimationFrame(loop);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none z-[2]"
    />
  );
}
