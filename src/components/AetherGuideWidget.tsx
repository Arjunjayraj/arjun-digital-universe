import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ACHIEVEMENTS_PANEL_LIST,
  PROJECTS,
  SKILLS_ORBIT,
  SOCIAL_LINKS,
  type AppView,
  type IslandId,
} from '../data/portfolioData';

interface AetherGuideWidgetProps {
  activeView: AppView;
  hideOnMobile?: boolean;
  onEnterWorld: (island: IslandId | null) => void;
  onNavigateView: (view: AppView) => void;
  onOpenProject: (projectId: string) => void;
  onOpenResume: () => void;
}

interface GuideAction {
  label: string;
  run: () => void;
}

interface GuideMessage {
  id: string;
  role: 'guide' | 'user';
  text: string;
  actions?: GuideAction[];
}

const QUICK_PROMPTS = [
  "What are Arjun's top projects?",
  'Tell me about his Cloud & DevOps stack',
  'MMA & NCC achievements?',
  'How can I contact Arjun?',
];

export function AetherGuideWidget({
  activeView,
  hideOnMobile = false,
  onEnterWorld,
  onNavigateView,
  onOpenProject,
  onOpenResume,
}: AetherGuideWidgetProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const [messages, setMessages] = useState<GuideMessage[]>([
    {
      id: 'welcome',
      role: 'guide',
      text: 'Welcome to Aether! I am your sanctuary guide. Ask me about Arjun’s cloud & DevOps skills, projects, MMA & NCC achievements, or I can teleport you straight to any floating island.',
      actions: [
        { label: 'Fly to 3D World', run: () => onEnterWorld(null) },
        { label: 'Open Resume / CV', run: () => onOpenResume() },
      ],
    },
  ]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, thinking]);

  const answerLocally = (raw: string): { text: string; actions: GuideAction[] } => {
    const q = raw.toLowerCase();

    const matchedProject = PROJECTS.find(
      (p) =>
        q.includes(p.id.replace('-', ' ')) ||
        q.includes(p.title.toLowerCase().split(' ')[0])
    );
    if (matchedProject && !q.includes('top project') && !q.includes('all project')) {
      return {
        text: `${matchedProject.title} (${matchedProject.status}): ${matchedProject.description} Built with ${matchedProject.stack.join(', ')}.`,
        actions: [
          {
            label: `Inspect ${matchedProject.title.split(' ')[0]} 3D`,
            run: () => {
              onOpenProject(matchedProject.id);
              setOpen(false);
            },
          },
          ...(matchedProject.repoUrl
            ? [
                {
                  label: 'GitHub Repo ↗',
                  run: () =>
                    window.open(
                      matchedProject.repoUrl,
                      '_blank',
                      'noopener,noreferrer'
                    ),
                },
              ]
            : []),
        ],
      };
    }

    if (
      q.includes('project') ||
      q.includes('build') ||
      q.includes('portfolio') ||
      q.includes('shelfsync') ||
      q.includes('findkart') ||
      q.includes('careerpilot')
    ) {
      return {
        text: 'Arjun’s featured builds include CareerPilot AI (AI career roadmaps), FindKart (Build Bengaluru 2.0 commerce platform), ShelfSync (real-time retail shelf tracking), and Aether — this interactive 3D floating archipelago.',
        actions: [
          {
            label: 'Open Project Gallery',
            run: () => {
              onNavigateView('gallery');
              setOpen(false);
            },
          },
          {
            label: 'Fly to Gallery Island',
            run: () => {
              onEnterWorld('gallery');
              setOpen(false);
            },
          },
        ],
      };
    }

    if (
      q.includes('skill') ||
      q.includes('cloud') ||
      q.includes('devops') ||
      q.includes('aws') ||
      q.includes('docker') ||
      q.includes('stack') ||
      q.includes('linux') ||
      q.includes('tech')
    ) {
      return {
        text: `Arjun’s core stack spans ${SKILLS_ORBIT.map((s) => s.name).join(', ')}—plus Azure, GCP, TypeScript, React, Next.js, Node.js, GitHub Actions, MySQL, MongoDB, and Supabase.`,
        actions: [
          {
            label: 'Fly to Knowledge Garden',
            run: () => {
              onEnterWorld('garden');
              setOpen(false);
            },
          },
          {
            label: 'Open Resume / CV',
            run: () => {
              onOpenResume();
              setOpen(false);
            },
          },
        ],
      };
    }

    if (
      q.includes('mma') ||
      q.includes('ncc') ||
      q.includes('bjj') ||
      q.includes('achiev') ||
      q.includes('award') ||
      q.includes('sport') ||
      q.includes('champion')
    ) {
      return {
        text: `Highlights from the Hall of Achievements: ${ACHIEVEMENTS_PANEL_LIST.slice(0, 5).join(' · ')}. Arjun brings athlete-level discipline directly into software engineering.`,
        actions: [
          {
            label: 'Fly to Achievements Hall',
            run: () => {
              onEnterWorld('achievements');
              setOpen(false);
            },
          },
        ],
      };
    }

    if (
      q.includes('cv') ||
      q.includes('resume') ||
      q.includes('hire') ||
      q.includes('pdf')
    ) {
      return {
        text: 'You can view, copy contact info from, or print/save Arjun’s formatted Curriculum Vitae right inside Aether.',
        actions: [
          {
            label: 'Open Resume / CV',
            run: () => {
              onOpenResume();
              setOpen(false);
            },
          },
          {
            label: 'Open Contact Portal',
            run: () => {
              onNavigateView('contact');
              setOpen(false);
            },
          },
        ],
      };
    }

    if (
      q.includes('contact') ||
      q.includes('email') ||
      q.includes('phone') ||
      q.includes('reach') ||
      q.includes('linkedin') ||
      q.includes('github')
    ) {
      return {
        text: `Reach Arjun at ${SOCIAL_LINKS.email}, ${SOCIAL_LINKS.phone}, GitHub (Arjunjayraj), or LinkedIn (in/arjun-jayraj-cloud). Based in ${SOCIAL_LINKS.location}.`,
        actions: [
          {
            label: 'Open Contact Portal',
            run: () => {
              onNavigateView('contact');
              setOpen(false);
            },
          },
          {
            label: 'Fly to Contact Island',
            run: () => {
              onEnterWorld('contact');
              setOpen(false);
            },
          },
        ],
      };
    }

    if (
      q.includes('education') ||
      q.includes('college') ||
      q.includes('university') ||
      q.includes('bca') ||
      q.includes('study') ||
      q.includes('library')
    ) {
      return {
        text: 'Arjun is pursuing a BCA in Cloud Computing at Kristu Jayanti University, Bengaluru (2025 – 2028), focusing on cloud architectures, networking, Linux administration, and databases.',
        actions: [
          {
            label: 'Fly to The Library',
            run: () => {
              onEnterWorld('library');
              setOpen(false);
            },
          },
        ],
      };
    }

    return {
      text: 'Arjun Jayraj is a BCA Cloud Computing student, Web Developer, Aspiring DevOps Engineer, and 2× National & State MMA Champion based in Bengaluru. Try asking about his projects, cloud stack, achievements, or contact details!',
      actions: [
        {
          label: 'Explore 3D World',
          run: () => {
            onEnterWorld(null);
            setOpen(false);
          },
        },
        {
          label: 'Project Gallery',
          run: () => {
            onNavigateView('gallery');
            setOpen(false);
          },
        },
        {
          label: 'Open Resume / CV',
          run: () => {
            onOpenResume();
            setOpen(false);
          },
        },
      ],
    };
  };

  const sendQuery = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMsg: GuideMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setThinking(true);

    const local = answerLocally(trimmed);
    const geminiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;

    if (geminiKey) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
            geminiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: `You are Aether Guide, a calm and concise assistant inside Arjun Jayraj's 3D portfolio. Keep answers to 2-3 sentences using only these facts: BCA Cloud Computing at Kristu Jayanti University (2025-2028), Bengaluru; Cloud/DevOps/Web dev (AWS, Azure, GCP, Docker, Linux, Python, TypeScript, React, Next.js, Three.js, SQL, MongoDB, Supabase, GitHub Actions); Projects: CareerPilot AI, FindKart (Build Bengaluru 2.0), ShelfSync, Aether Digital Universe, Cloud & Database Hub; Achievements: 2x National & State MMA Champion, National BJJ, NCC C Certificate Grade A, Unstop Campus Champion; Email: arjunarkmma@gmail.com, GitHub: github.com/Arjunjayraj. Question: ${trimmed}`,
                    },
                  ],
                },
              ],
            }),
          }
        );
        if (res.ok) {
          const data = await res.json();
          const reply =
            data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
            local.text;
          setMessages((prev) => [
            ...prev,
            {
              id: `g-${Date.now()}`,
              role: 'guide',
              text: reply,
              actions: local.actions,
            },
          ]);
          setThinking(false);
          return;
        }
      } catch {
        // Fallback seamlessly to local knowledge engine
      }
    }

    window.setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: `g-${Date.now()}`,
          role: 'guide',
          text: local.text,
          actions: local.actions,
        },
      ]);
      setThinking(false);
    }, 260);
  };

  const handleSubmit = (ev: FormEvent) => {
    ev.preventDefault();
    sendQuery(input);
  };

  // Shift neatly above mobile island dock in 3D World, and optionally hide when mobile sheet is open
  const positionClass =
    activeView === 'world'
      ? 'bottom-20 right-4 lg:bottom-5 lg:right-5'
      : 'bottom-4 right-4 sm:bottom-5 sm:right-5';

  return (
    <div
      className={`no-print fixed z-40 ${positionClass} ${
        hideOnMobile ? 'hidden lg:flex' : 'flex'
      } flex-col items-end gap-3`}
    >
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            aria-label="Aether Guide Assistant"
            className="w-[92vw] max-w-sm h-[420px] max-h-[70vh] aether-glass-strong rounded-lg border border-champagne-gold/55 shadow-2xl flex flex-col overflow-hidden"
          >
            <header className="px-4 py-3 bg-surface border-b border-outline-variant/40 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-primary-container text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-base" aria-hidden="true">
                    auto_awesome
                  </span>
                </span>
                <div className="flex flex-col leading-tight">
                  <span className="font-headline text-base font-semibold text-on-surface">
                    Aether Guide
                  </span>
                  <span className="font-label text-[10px] text-on-surface-variant">
                    Ask anything · Teleport to islands
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Aether Guide"
                className="w-7 h-7 rounded-full hover:bg-primary-container inline-flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </header>

            <div className="flex-1 overflow-y-auto aether-scroll p-3.5 flex flex-col gap-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col gap-1.5 ${
                    m.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] px-3.5 py-2.5 rounded-2xl font-body text-xs leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-primary text-on-primary rounded-br-sm'
                        : 'bg-surface border border-champagne-gold/35 text-on-surface rounded-bl-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                  {m.actions && m.actions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {m.actions.map((act) => (
                        <button
                          key={act.label}
                          type="button"
                          onClick={act.run}
                          className="px-2.5 py-1 rounded-full bg-primary-container/85 border border-champagne-gold/45 text-[11px] font-label font-bold text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
                        >
                          {act.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {thinking && (
                <div className="self-start px-3.5 py-2 rounded-2xl bg-surface border border-champagne-gold/30 text-xs font-label text-on-surface-variant">
                  Consulting the sanctuary…
                </div>
              )}
              <div ref={endRef} />
            </div>

            <div className="px-3 py-2 border-t border-outline-variant/30 bg-surface/70 flex gap-1.5 overflow-x-auto no-scrollbar">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => sendQuery(qp)}
                  className="px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant/50 text-[10px] font-label font-bold text-on-surface-variant hover:border-primary hover:text-primary whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {qp}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-2.5 border-t border-outline-variant/40 bg-surface flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(ev) => setInput(ev.target.value)}
                placeholder="Ask about skills, projects, MMA..."
                className="flex-1 px-3 py-2 rounded-full bg-surface-container-low border border-outline-variant/60 font-body text-[16px] sm:text-xs text-on-surface focus:outline-none focus:border-primary"
              />
              <button
                type="submit"
                aria-label="Send question to Aether Guide"
                className="w-8 h-8 rounded-full bg-primary text-on-primary hover:bg-on-primary-container inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-base" aria-hidden="true">
                  arrow_upward
                </span>
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? 'Close Aether Guide' : 'Ask Aether Guide'}
        className="aether-hud-surface inline-flex items-center justify-center gap-2 w-12 h-12 sm:w-auto sm:h-auto sm:px-4 sm:py-2.5 rounded-full border border-champagne-gold/60 shadow-lg hover:border-primary hover:bg-primary-container transition-colors cursor-pointer"
      >
        <span className="material-symbols-outlined text-primary text-lg" aria-hidden="true">
          {open ? 'close' : 'auto_awesome'}
        </span>
        <span className="hidden sm:inline font-label text-xs font-bold text-on-surface whitespace-nowrap">
          {open ? 'Close Guide' : 'Ask Aether'}
        </span>
      </button>
    </div>
  );
}
