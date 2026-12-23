import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ACHIEVEMENTS_PANEL_LIST,
  PROJECTS,
  SKILLS_ORBIT,
  SOCIAL_LINKS,
  type AppView,
  type IslandId,
  type TimeOfDay,
} from '../data/portfolioData';

interface LiveTerminalCardProps {
  onEnterWorld: (island?: IslandId | null, sky?: TimeOfDay) => void;
  onOpenProject: (projectId: string) => void;
  onOpenResume: () => void;
  onNavigateView: (view: AppView) => void;
}

interface TermLine {
  id: string;
  type: 'cmd' | 'out' | 'success' | 'accent';
  text: string;
  action?: { label: string; run: () => void };
}

const QUICK_COMMANDS = [
  'whoami',
  'skills --cloud',
  'projects --featured',
  'achievements --all',
  'deploy aether',
];

export function LiveTerminalCard({
  onEnterWorld,
  onOpenProject,
  onOpenResume,
  onNavigateView,
}: LiveTerminalCardProps) {
  const [input, setInput] = useState('');
  const [deploying, setDeploying] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number[]>([]);

  const [lines, setLines] = useState<TermLine[]>([
    {
      id: 'init-1',
      type: 'accent',
      text: 'Aether Cloud CLI v2.6 — connected to arjun-digital-universe (Bengaluru, IN)',
    },
    {
      id: 'init-2',
      type: 'out',
      text: 'Try clicking a command chip below or type "help" to explore.',
    },
  ]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [lines]);

  useEffect(() => {
    return () => {
      timerRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const pushLines = (newLines: TermLine[]) => {
    setLines((prev) => [...prev, ...newLines].slice(-30));
  };

  const runCommand = (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;
    const lc = cmd.toLowerCase();
    const stamp = `${Date.now()}-${Math.random()}`;

    if (lc === 'clear') {
      setLines([]);
      setInput('');
      return;
    }

    pushLines([{ id: `${stamp}-c`, type: 'cmd', text: cmd }]);
    setInput('');

    if (lc === 'help') {
      pushLines([
        {
          id: `${stamp}-h1`,
          type: 'out',
          text: 'Available commands: whoami · skills --cloud · projects --featured · achievements --all · deploy aether · cv · contact · clear',
        },
      ]);
      return;
    }

    if (lc === 'whoami') {
      pushLines([
        {
          id: `${stamp}-w1`,
          type: 'success',
          text: 'Arjun Jayraj — BCA Cloud Computing (KJU, 2025–2028) · Bengaluru, India',
        },
        {
          id: `${stamp}-w2`,
          type: 'out',
          text: 'Focus: Cloud Architecture, DevOps Automation, Full-Stack & 3D Web, AI Tools',
        },
        {
          id: `${stamp}-w3`,
          type: 'out',
          text: `GitHub: ${SOCIAL_LINKS.github} · 2× National & State MMA Champion`,
          action: { label: 'Open Resume / CV', run: onOpenResume },
        },
      ]);
      return;
    }

    if (lc.startsWith('skills')) {
      pushLines([
        {
          id: `${stamp}-s1`,
          type: 'accent',
          text: SKILLS_ORBIT.map((s) => `${s.name}(${s.proficiency}%)`).join('  ·  '),
        },
        {
          id: `${stamp}-s2`,
          type: 'out',
          text: 'Plus: Azure, GCP, TypeScript, React, Next.js, Three.js, Node.js, MongoDB, Supabase, GitHub Actions.',
          action: {
            label: 'Fly to Knowledge Garden',
            run: () => onEnterWorld('garden'),
          },
        },
      ]);
      return;
    }

    if (lc.startsWith('projects')) {
      const feat = PROJECTS.filter((p) => p.featured);
      pushLines(
        feat.map((p, idx) => ({
          id: `${stamp}-p${idx}`,
          type: 'out' as const,
          text: `[${p.status}] ${p.title} — ${p.stack.slice(0, 3).join(', ')}`,
          action: { label: 'Inspect 3D', run: () => onOpenProject(p.id) },
        }))
      );
      return;
    }

    if (lc.startsWith('achievements')) {
      pushLines([
        ...ACHIEVEMENTS_PANEL_LIST.slice(0, 5).map((a, idx) => ({
          id: `${stamp}-a${idx}`,
          type: 'success' as const,
          text: `✓ ${a}`,
        })),
        {
          id: `${stamp}-al`,
          type: 'out',
          text: 'Verified credentials stored in the Hall of Achievements.',
          action: {
            label: 'Fly to Achievements Hall',
            run: () => onEnterWorld('achievements'),
          },
        },
      ]);
      return;
    }

    if (lc === 'cv' || lc === 'resume') {
      pushLines([
        {
          id: `${stamp}-cv`,
          type: 'success',
          text: 'Opening printable Curriculum Vitae…',
        },
      ]);
      onOpenResume();
      return;
    }

    if (lc === 'contact') {
      pushLines([
        {
          id: `${stamp}-ct`,
          type: 'success',
          text: `Email: ${SOCIAL_LINKS.email} · Phone: ${SOCIAL_LINKS.phone}`,
          action: {
            label: 'Open Contact Portal',
            run: () => onNavigateView('contact'),
          },
        },
      ]);
      return;
    }

    if (lc.startsWith('deploy')) {
      if (deploying) return;
      setDeploying(true);
      const steps: Array<{ delay: number; type: TermLine['type']; text: string; withBtn?: boolean }> = [
        { delay: 220, type: 'out', text: '› [1/4] tsc --noEmit — type-checking 3D archipelago modules…' },
        { delay: 560, type: 'out', text: '› [2/4] vite build — compiling PBR shaders & travertine assets…' },
        { delay: 940, type: 'out', text: '› [3/4] audio.init — synthesizing ambient sanctuary wind & chimes…' },
        { delay: 1320, type: 'success', text: '✓ [4/4] Aether Citadel deployed! Ready for exploration.', withBtn: true },
      ];
      steps.forEach((st, idx) => {
        const tid = window.setTimeout(() => {
          pushLines([
            {
              id: `${stamp}-d${idx}`,
              type: st.type,
              text: st.text,
              action: st.withBtn
                ? {
                    label: 'Launch 3D Citadel →',
                    run: () => onEnterWorld('home', 'sunset'),
                  }
                : undefined,
            },
          ]);
          if (idx === steps.length - 1) setDeploying(false);
        }, st.delay);
        timerRef.current.push(tid);
      });
      return;
    }

    pushLines([
      {
        id: `${stamp}-err`,
        type: 'out',
        text: `Unknown command "${cmd}". Type "help" for available commands.`,
      },
    ]);
  };

  const handleSubmit = (ev: FormEvent) => {
    ev.preventDefault();
    runCommand(input);
  };

  return (
    <div className="h-full rounded-2xl overflow-hidden border border-champagne-gold/55 bg-[#1D1B17] text-[#EFE9DC] shadow-xl flex flex-col">
      {/* Terminal Window Header */}
      <div className="px-4 py-3 bg-[#26231E] border-b border-champagne-gold/25 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#D97866]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#DFB567]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#77A678]" />
          <span className="ml-2 font-mono text-[11px] text-[#CFC3AE]">
            arjun@aether-cloud:~
          </span>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-widest text-[#D2AD6C]">
          Interactive CLI
        </span>
      </div>

      {/* Quick Command Chips */}
      <div className="px-3.5 py-2.5 bg-[#221F1A] border-b border-white/10 flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5">
        {QUICK_COMMANDS.map((qc) => (
          <button
            key={qc}
            type="button"
            onClick={() => runCommand(qc)}
            className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-[#D2AD6C]/20 border border-[#D2AD6C]/35 font-mono text-[11px] text-[#E6D4B0] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            $ {qc}
          </button>
        ))}
      </div>

      {/* Output Log */}
      <div className="flex-1 min-h-[220px] max-h-[290px] overflow-y-auto aether-scroll p-4 font-mono text-xs flex flex-col gap-2">
        {lines.map((line) => (
          <div key={line.id} className="flex flex-col gap-1 items-start">
            <span
              className={
                line.type === 'cmd'
                  ? 'text-[#F2CE88] font-bold'
                  : line.type === 'success'
                  ? 'text-[#9CD19C]'
                  : line.type === 'accent'
                  ? 'text-[#A9CBE6]'
                  : 'text-[#DCD4C6]'
              }
            >
              {line.type === 'cmd' ? `➜ ${line.text}` : line.text}
            </span>
            {line.action && (
              <button
                type="button"
                onClick={line.action.run}
                className="px-2.5 py-1 rounded-full bg-[#D2AD6C] text-[#1D1B17] font-label text-[11px] font-bold hover:bg-[#E7C88B] transition-colors cursor-pointer"
              >
                {line.action.label}
              </button>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {/* Interactive Prompt Input */}
      <form
        onSubmit={handleSubmit}
        className="px-4 py-3 bg-[#26231E] border-t border-white/10 flex items-center gap-2"
      >
        <span className="font-mono text-xs text-[#D2AD6C] shrink-0">
          <span className="sm:hidden">~$</span>
          <span className="hidden sm:inline">arjun@aether:~$</span>
        </span>
        <input
          type="text"
          value={input}
          onChange={(ev) => setInput(ev.target.value)}
          placeholder='type "help" or "deploy aether"'
          aria-label="Interactive terminal command input"
          className="flex-1 bg-transparent font-mono text-[16px] sm:text-xs text-[#F7F2E6] placeholder:text-[#8E8575] focus:outline-none min-w-0"
        />
        <button
          type="submit"
          className="px-2.5 py-1 rounded-full bg-[#D2AD6C]/20 border border-[#D2AD6C]/40 font-mono text-[10px] text-[#F2CE88] hover:bg-[#D2AD6C] hover:text-[#1D1B17] transition-colors cursor-pointer shrink-0"
        >
          Run
        </button>
      </form>
    </div>
  );
}
