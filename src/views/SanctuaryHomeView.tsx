import { useEffect, useState, type FormEvent } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ACHIEVEMENTS_PANEL_LIST,
  ARTWORK,
  CREDENTIALS_AND_MILESTONES,
  EXPERTISE_BARS,
  ISLANDS,
  LIBRARY_TOPICS,
  PROJECTS,
  SOCIAL_LINKS,
  type AppView,
  type IslandId,
  type TimeOfDay,
} from '../data/portfolioData';
import { ResilientImage } from '../components/ResilientImage';
import { HeroAtmosphereCanvas } from '../components/HeroAtmosphereCanvas';
import { TiltCard } from '../components/TiltCard';
import { LiveTerminalCard } from '../components/LiveTerminalCard';

interface SanctuaryHomeViewProps {
  onEnterWorld: (initialIsland?: IslandId | null, initialSky?: TimeOfDay) => void;
  onPreloadWorld?: () => void;
  onNavigateView: (view: AppView, projectTitle?: string) => void;
  onOpenCommandPalette: () => void;
  onOpenResume: () => void;
  onOpenProject: (projectId: string) => void;
  onNotify?: (msg: string) => void;
}

const ROTATING_ROLES = [
  'BCA Cloud Computing Student · KJU',
  'Aspiring DevOps & Cloud Engineer',
  'Full-Stack & 3D Web Developer',
  '2× National & State MMA Champion',
];

const ATLAS_HOTSPOTS: Array<{
  id: IslandId;
  sectionId: string;
  left: string;
  top: string;
}> = [
  { id: 'home', sectionId: 'island-home', left: '50%', top: '34%' },
  { id: 'garden', sectionId: 'island-garden', left: '23%', top: '66%' },
  { id: 'gallery', sectionId: 'island-gallery', left: '28%', top: '37%' },
  { id: 'achievements', sectionId: 'island-achievements', left: '66%', top: '66%' },
  { id: 'library', sectionId: 'island-library', left: '74%', top: '36%' },
  { id: 'contact', sectionId: 'island-contact', left: '89%', top: '51%' },
];

type SkillTabId = 'cloud' | 'frontend' | 'data';

const SKILL_TABS: Record<
  SkillTabId,
  { label: string; items: Array<{ name: string; pct: number }> }
> = {
  cloud: {
    label: 'Cloud & DevOps',
    items: [
      { name: 'AWS (EC2, S3, IAM)', pct: 85 },
      { name: 'Linux / Ubuntu', pct: 84 },
      { name: 'Docker Containers', pct: 78 },
      { name: 'Git & GitHub Actions', pct: 90 },
      { name: 'Azure & Google Cloud', pct: 74 },
    ],
  },
  frontend: {
    label: 'Frontend & 3D',
    items: [
      { name: 'HTML / CSS / Tailwind', pct: 95 },
      { name: 'TypeScript / JavaScript', pct: 90 },
      { name: 'React & Next.js', pct: 88 },
      { name: 'Three.js / WebGL', pct: 82 },
      { name: 'UI / UX Systems', pct: 84 },
    ],
  },
  data: {
    label: 'Systems & Data',
    items: [
      { name: 'Python (Pandas, NumPy)', pct: 82 },
      { name: 'MySQL / SQL', pct: 83 },
      { name: 'MongoDB / Supabase', pct: 80 },
      { name: 'Networking (DNS, IP)', pct: 80 },
      { name: 'Node.js & REST APIs', pct: 81 },
    ],
  },
};

const STATUS_BADGE_STYLE: Record<string, string> = {
  Live: 'bg-secondary-container text-on-secondary-container border-sage-green',
  Hackathon: 'bg-dusty-blush/90 text-on-surface border-champagne-gold/45',
  'Open Source': 'bg-powder-blue/90 text-on-surface border-outline-variant/50',
  Architecture: 'bg-soft-lavender/85 text-on-surface border-outline-variant/50',
};

const SKY_LAUNCH_CARDS: Array<{
  mode: TimeOfDay;
  title: string;
  caption: string;
  icon: string;
  gradient: string;
  textClass: string;
}> = [
  {
    mode: 'day',
    title: 'Sunlit Day',
    caption: 'Azure sky, warm travertine sunlight & silver clouds',
    icon: 'light_mode',
    gradient: 'linear-gradient(135deg, #3B6EA8 0%, #8CB5DC 52%, #F5E6D0 100%)',
    textClass: 'text-white',
  },
  {
    mode: 'sunset',
    title: 'Golden Sunset',
    caption: 'Twilight violet, coral clouds & glowing castle windows',
    icon: 'wb_twilight',
    gradient: 'linear-gradient(135deg, #2D2856 0%, #B8657E 55%, #FFD79E 100%)',
    textClass: 'text-white',
  },
  {
    mode: 'night',
    title: 'Starry Night',
    caption: 'Milky Way sky, drifting fireflies & lit Gothic spires',
    icon: 'dark_mode',
    gradient: 'linear-gradient(135deg, #060A18 0%, #16264E 55%, #434375 100%)',
    textClass: 'text-white',
  },
];

const MARQUEE_STACK = [
  'AWS (EC2, S3, IAM)',
  'Docker',
  'Linux / Ubuntu',
  'TypeScript',
  'React',
  'Three.js / WebGL',
  'Next.js',
  'Python',
  'Node.js',
  'MySQL / SQL',
  'MongoDB',
  'Supabase',
  'Azure',
  'Google Cloud',
  'GitHub Actions',
  'Tailwind CSS',
  'Figma',
];

const JOURNEY_CHAPTERS: Array<{
  period: string;
  title: string;
  subtitle: string;
  details: string;
  island: IslandId;
  islandLabel: string;
}> = [
  {
    period: '2023 – 2024',
    title: 'Combat Sports & NCC Discipline',
    subtitle: '2× National & State MMA Champion · NCC ‘C’ Grade A',
    details:
      'Competing at national level in MMA and BJJ—while earning Grade A in the NCC C Certificate—forged resilience, composure under pressure, and consistent execution.',
    island: 'achievements',
    islandLabel: 'Achievements Hall',
  },
  {
    period: '2025',
    title: 'BCA Cloud Computing at KJU',
    subtitle: 'Kristu Jayanti University, Bengaluru (2025 – 2028)',
    details:
      'Deepening core computer science foundations across cloud architecture, Linux administration, DNS/IP subnetting, and relational database management.',
    island: 'library',
    islandLabel: 'The Library',
  },
  {
    period: '2025 – 2026',
    title: 'Hackathons & Campus Leadership',
    subtitle: 'Build Bengaluru 2.0 · Unstop Campus Champion',
    details:
      'Shipped rapid end-to-end prototypes including FindKart (e-commerce platform) and ShelfSync (real-time retail inventory dashboard) while rallying student builders.',
    island: 'gallery',
    islandLabel: 'Project Gallery',
  },
  {
    period: '2026 – 2028',
    title: 'Cloud, DevOps & Interactive 3D Craft',
    subtitle: 'CareerPilot AI · Aether Digital Universe',
    details:
      'Bridging scalable cloud/DevOps automation (AWS, Docker, GitHub Actions) with AI-assisted tools and photorealistic 3D web experiences.',
    island: 'garden',
    islandLabel: 'Knowledge Garden',
  },
];

const NAV_ITEMS = [
  { label: 'Atlas', id: 'explore-strip' },
  { label: 'Home', id: 'island-home' },
  { label: 'Skills', id: 'island-garden' },
  { label: 'Projects', id: 'island-gallery' },
  { label: 'Achievements', id: 'island-achievements' },
  { label: 'Contact', id: 'island-contact' },
];

export function SanctuaryHomeView({
  onEnterWorld,
  onPreloadWorld,
  onNavigateView,
  onOpenCommandPalette,
  onOpenResume,
  onOpenProject,
  onNotify,
}: SanctuaryHomeViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });
  const heroBgY = useTransform(
    scrollYProgress,
    [0, 0.35],
    prefersReducedMotion ? [0, 0] : [0, 90]
  );

  const [roleIdx, setRoleIdx] = useState(0);
  const [heroSky, setHeroSky] = useState<TimeOfDay>('day');
  const [activeChapterIdx, setActiveChapterIdx] = useState<number>(3);
  const [showBackTop, setShowBackTop] = useState(false);
  const [activeAtlasId, setActiveAtlasId] = useState<IslandId>('home');
  const [activeSkillTab, setActiveSkillTab] = useState<SkillTabId>('cloud');
  const [activeSection, setActiveSection] = useState<string>('explore-strip');
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [msgName, setMsgName] = useState('');
  const [msgEmail, setMsgEmail] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [msgSent, setMsgSent] = useState(false);

  // Smooth role rotator
  useEffect(() => {
    if (prefersReducedMotion) return;
    const id = window.setInterval(() => {
      setRoleIdx((i) => (i + 1) % ROTATING_ROLES.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [prefersReducedMotion]);

  // Track Back-to-Top button visibility
  useEffect(() => {
    const onScroll = () => setShowBackTop(window.scrollY > 520);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Track active nav section on scroll
  useEffect(() => {
    const ids = NAV_ITEMS.map((n) => n.id);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-30% 0px -50% 0px', threshold: [0.15, 0.45] }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        if (aboutModalOpen) setAboutModalOpen(false);
        else if (mobileNavOpen) setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aboutModalOpen, mobileNavOpen]);

  const scrollTo = (id: string) => {
    setMobileNavOpen(false);
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleQuickSubmit = (ev: FormEvent) => {
    ev.preventDefault();
    setMsgSent(true);
    onNotify?.('Quick message ready — open email client or copy');
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify?.(`Copied ${label}`);
    } catch {
      onNotify?.(`Could not copy ${label}`);
    }
  };

  const quickMailto =
    `mailto:${SOCIAL_LINKS.email}?subject=` +
    encodeURIComponent(`Portfolio Note from ${msgName || 'Visitor'}`) +
    '&body=' +
    encodeURIComponent(`From: ${msgName} (${msgEmail})\n\n${msgBody}`);

  const activeAtlasIsland =
    ISLANDS.find((i) => i.id === activeAtlasId) || ISLANDS[0];
  const activeAtlasSpot =
    ATLAS_HOTSPOTS.find((h) => h.id === activeAtlasId) || ATLAS_HOTSPOTS[0];
  const featuredProjects = PROJECTS.filter((p) => p.featured).slice(0, 4);

  return (
    <div className="min-h-screen w-full bg-surface text-on-surface flex flex-col">
      {/* 1. STICKY FULL-WIDTH GLASS HEADER WITH SCROLL PROGRESS */}
      <header className="sticky top-0 z-30 w-full aether-glass border-b border-champagne-gold/30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a
            href="#top"
            onClick={(ev) => {
              ev.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-2 text-on-surface whitespace-nowrap shrink-0"
          >
            <span
              className="material-symbols-outlined text-champagne-gold text-xl"
              aria-hidden="true"
            >
              spark
            </span>
            <span className="font-headline text-lg tracking-[0.14em] uppercase font-semibold">
              ARJUN JAYRAJ
            </span>
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-1 bg-surface-container-low/70 border border-outline-variant/40 rounded-full p-1"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollTo(item.id)}
                  className={`px-3.5 py-1.5 rounded-full font-label text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-primary hover:bg-primary-container/60'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label="Quick Jump Command Palette"
              className="hidden lg:inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface-container-low/90 border border-outline-variant/60 text-on-surface-variant hover:border-primary hover:text-primary transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-sm text-primary" aria-hidden="true">
                search
              </span>
              <span className="font-mono text-[11px]">⌘K</span>
            </button>

            <button
              type="button"
              onClick={onOpenResume}
              className="hidden sm:inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-surface-container-low/90 border border-champagne-gold/50 text-on-surface font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm text-primary" aria-hidden="true">
                description
              </span>
              <span>CV</span>
            </button>

            <button
              type="button"
              onMouseEnter={onPreloadWorld}
              onPointerDown={onPreloadWorld}
              onClick={() => onEnterWorld(null, heroSky)}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-primary text-on-primary font-label text-xs font-bold uppercase tracking-wider hover:bg-on-primary-container transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <span className="material-symbols-outlined text-base" aria-hidden="true">
                public
              </span>
              <span>3D World</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label="Toggle Navigation Menu"
              className="md:hidden w-9 h-9 rounded-full bg-surface-container-low border border-champagne-gold/45 inline-flex items-center justify-center text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">
                {mobileNavOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {/* Scroll progress hairline */}
        <motion.div
          style={{ scaleX }}
          className="h-[2px] w-full bg-champagne-gold origin-left"
        />

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.nav
              aria-label="Mobile Navigation"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="md:hidden border-t border-outline-variant/30 bg-surface-container-low px-4 py-3 grid grid-cols-2 gap-1.5"
            >
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollTo(item.id)}
                  className="px-3 py-2 rounded-xl text-left font-body text-sm text-on-surface hover:bg-primary-container cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  onOpenResume();
                }}
                className="px-3 py-2 rounded-xl text-left font-body text-sm font-bold text-primary hover:bg-primary-container cursor-pointer"
              >
                View CV
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  onEnterWorld(null, 'day');
                }}
                className="px-3 py-2 rounded-xl text-left font-body text-sm font-bold text-primary hover:bg-primary-container cursor-pointer"
              >
                Enter 3D World
              </button>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* 2. FULL-BLEED CINEMATIC CASTLE HERO */}
      <section
        id="top"
        className="relative w-full min-h-[72vh] sm:min-h-[84vh] flex flex-col justify-between overflow-hidden border-b border-outline-variant/40"
      >
        <motion.div
          style={{ y: heroBgY }}
          className="absolute inset-0 scale-105 will-change-transform"
        >
          <ResilientImage
            src={ARTWORK.heroCastle}
            alt="Floating ivory-gold Gothic castle above sunlit clouds with waterfalls and arched stone bridge"
            priority
            className="w-full h-full object-cover object-[72%_center] transition-all duration-700"
            fallbackLabel="Aether — Floating Sanctuary"
          />
          {/* Mood-reactive atmospheric tint overlay */}
          <div
            aria-hidden="true"
            className="absolute inset-0 transition-opacity duration-700 pointer-events-none"
            style={{
              background:
                'linear-gradient(135deg, rgba(168, 72, 92, 0.34) 0%, rgba(255, 168, 92, 0.28) 55%, rgba(44, 34, 82, 0.24) 100%)',
              opacity: heroSky === 'sunset' ? 1 : 0,
              mixBlendMode: 'multiply',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 transition-opacity duration-700 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(10, 18, 44, 0.56) 0%, rgba(26, 36, 78, 0.44) 60%, rgba(16, 22, 48, 0.5) 100%)',
              opacity: heroSky === 'night' ? 1 : 0,
            }}
          />
        </motion.div>
        <HeroAtmosphereCanvas sky={heroSky} />
        <div className="hero-editorial-scrim absolute inset-0 z-[3]" />

        {/* Interactive Hero Sky Preview Toggle */}
        <div
          role="group"
          aria-label="Preview Hero Sky Atmosphere"
          className="hidden sm:flex items-center gap-1 p-1 rounded-full ivory-card border border-champagne-gold/50 absolute top-6 right-6 lg:right-10 z-20"
        >
          {(
            [
              { id: 'day', icon: 'light_mode', label: 'Day' },
              { id: 'sunset', icon: 'wb_twilight', label: 'Sunset' },
              { id: 'night', icon: 'dark_mode', label: 'Night' },
            ] as Array<{ id: TimeOfDay; icon: string; label: string }>
          ).map((m) => {
            const active = heroSky === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => setHeroSky(m.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-[11px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                <span className="material-symbols-outlined text-sm" aria-hidden="true">
                  {m.icon}
                </span>
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Hero Copy */}
        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-20 pb-6 sm:pb-8 flex-1 flex flex-col justify-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="max-w-2xl flex flex-col items-start gap-4 sm:gap-5"
          >
            {/* Mobile Sky Preview Toggle */}
            <div
              role="group"
              aria-label="Preview Hero Sky Atmosphere"
              className="flex sm:hidden items-center gap-1 p-1 rounded-full ivory-card border border-champagne-gold/50"
            >
              {(
                [
                  { id: 'day', icon: 'light_mode', label: 'Day' },
                  { id: 'sunset', icon: 'wb_twilight', label: 'Sunset' },
                  { id: 'night', icon: 'dark_mode', label: 'Night' },
                ] as Array<{ id: TimeOfDay; icon: string; label: string }>
              ).map((m) => {
                const active = heroSky === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setHeroSky(m.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-[11px] font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-primary text-on-primary shadow-sm'
                        : 'text-on-surface-variant hover:text-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm" aria-hidden="true">
                      {m.icon}
                    </span>
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Availability & Location Badge */}
            <div className="ivory-card inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-champagne-gold/50 max-w-full">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="hotspot-ring absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
              </span>
              <span className="font-label text-[11px] sm:text-xs font-bold text-on-surface tracking-wide truncate">
                Bengaluru · Open to Cloud & DevOps Roles
              </span>
            </div>

            <div className="flex flex-col gap-1.5 sm:gap-2">
              <span className="font-mono text-[10px] sm:text-xs uppercase tracking-[0.22em] text-primary">
                Aether — Interactive Digital Sanctuary
              </span>
              <h1 className="font-display text-4xl sm:text-7xl leading-[1.06] sm:leading-[1.04] tracking-tight text-on-surface font-medium uppercase text-balance">
                Arjun Jayraj
              </h1>
              <p className="font-headline text-xl sm:text-3xl italic text-on-surface/90 font-semibold">
                Exploring Ideas. Building Possibilities.
              </p>
            </div>

            {/* Smooth Animated Role Rotator */}
            <div className="h-8 flex items-center overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.span
                  key={roleIdx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                  className="inline-flex items-center gap-2 font-body text-base sm:text-lg font-bold text-secondary"
                >
                  <span
                    className="material-symbols-outlined text-champagne-gold text-lg"
                    aria-hidden="true"
                  >
                    auto_awesome
                  </span>
                  {ROTATING_ROLES[roleIdx]}
                </motion.span>
              </AnimatePresence>
            </div>

            <p className="font-body text-sm sm:text-base text-on-surface-variant max-w-xl leading-relaxed text-pretty">
              Step into a photorealistic 3D floating-island portfolio—complete
              with a Gothic-Renaissance stone citadel, Day/Sunset/Starry Night
              skies, spatial Web Audio, an interactive guide, and curated builds.
            </p>

            {/* Primary CTA Row */}
            <div className="w-full sm:w-auto flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                onMouseEnter={onPreloadWorld}
                onPointerDown={onPreloadWorld}
                onClick={() => onEnterWorld(null, heroSky)}
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-primary text-on-primary font-label text-xs sm:text-sm font-bold uppercase tracking-wider hover:bg-on-primary-container hover:-translate-y-0.5 transition-all shadow-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-base" aria-hidden="true">
                  public
                </span>
                <span>Enter 3D World</span>
                <span
                  className="material-symbols-outlined text-base transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </button>

              <div className="grid grid-cols-2 sm:flex items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => onNavigateView('gallery')}
                  className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-6 py-3 rounded-full ivory-card border border-champagne-gold/55 text-on-surface font-label text-xs sm:text-sm font-bold uppercase tracking-wider hover:bg-primary-container hover:-translate-y-0.5 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base text-primary" aria-hidden="true">
                    museum
                  </span>
                  <span>Projects</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenResume}
                  className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-3 rounded-full ivory-card border border-outline-variant/60 text-on-surface font-label text-xs sm:text-sm font-bold uppercase tracking-wider hover:border-primary hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base text-primary" aria-hidden="true">
                    description
                  </span>
                  <span>Resume / CV</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Bottom Floating Glass Metrics Dock */}
        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 pb-6">
          <div className="aether-glass-strong rounded-2xl border border-champagne-gold/45 p-4 sm:px-6 sm:py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-8 flex-1">
              {[
                { val: '2025–28', label: 'BCA Cloud · KJU' },
                { val: `${PROJECTS.length}`, label: 'Curated 3D Builds' },
                { val: '2× Nat.', label: 'MMA Champion' },
                { val: 'Grade A', label: 'NCC ‘C’ Certificate' },
              ].map((stat) => (
                <div key={stat.label} className="flex flex-col">
                  <span className="font-headline text-2xl font-semibold text-primary leading-tight tabular-nums">
                    {stat.val}
                  </span>
                  <span className="font-label text-xs text-on-surface-variant">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => scrollTo('explore-strip')}
              className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container border border-outline-variant/50 font-label text-xs font-bold text-on-surface hover:border-primary hover:text-primary transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Explore Atlas</span>
              <span className="material-symbols-outlined text-sm" aria-hidden="true">
                south
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* INFINITE TECH STACK MARQUEE RIBBON */}
      <div
        aria-label="Core Technology Stack"
        className="w-full border-b border-outline-variant/40 bg-surface-container-low py-4 overflow-hidden"
      >
        <div className="marquee-mask w-full overflow-hidden">
          <div className="marquee-track items-center gap-8 pr-8">
            {[...MARQUEE_STACK, ...MARQUEE_STACK].map((tech, idx) => (
              <span
                key={`${tech}-${idx}`}
                className="inline-flex items-center gap-8 whitespace-nowrap font-headline text-lg font-medium text-on-surface/85"
              >
                <span>{tech}</span>
                <span
                  className="material-symbols-outlined text-champagne-gold text-sm"
                  aria-hidden="true"
                >
                  spark
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 3. INTERACTIVE ARCHIPELAGO ATLAS (PIN-MAPPED PANORAMA) */}
      <section
        id="explore-strip"
        className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-6 flex flex-col gap-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5 max-w-xl">
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
              Interactive World Atlas
            </span>
            <h2 className="font-headline text-3xl sm:text-4xl font-semibold text-on-surface text-balance">
              Explore The Six Floating Islands
            </h2>
            <p className="font-body text-sm text-on-surface-variant text-pretty">
              Click or hover any beacon on the archipelago panorama to preview a
              chapter of Arjun’s journey—or fly straight there in 3D.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onEnterWorld(null, 'day')}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container-low border border-champagne-gold/50 font-label text-xs font-bold text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-base" aria-hidden="true">
              public
            </span>
            <span>Open Interactive 3D Map</span>
          </button>
        </div>

        <div className="relative w-full min-h-[340px] sm:min-h-[440px] lg:min-h-[500px] rounded-2xl overflow-hidden border border-champagne-gold/45 shadow-lg">
          <ResilientImage
            src={ARTWORK.islandsPanorama}
            alt="Panoramic map of the six interconnected floating islands of Aether"
            className="absolute inset-0 w-full h-full object-cover"
            fallbackLabel="Six Interconnected Floating Islands"
          />
          <div className="card-editorial-scrim absolute inset-0 pointer-events-none" />

          {/* Interactive Hotspot Pins */}
          {ATLAS_HOTSPOTS.map((spot) => {
            const isl = ISLANDS.find((i) => i.id === spot.id);
            if (!isl) return null;
            const active = activeAtlasId === spot.id;
            return (
              <button
                key={spot.id}
                type="button"
                aria-label={`Select ${isl.name}`}
                aria-pressed={active}
                onMouseEnter={() => setActiveAtlasId(spot.id)}
                onClick={() => setActiveAtlasId(spot.id)}
                style={{ left: spot.left, top: spot.top }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-10 group cursor-pointer focus:outline-none"
              >
                <span
                  className={`relative flex items-center justify-center rounded-full transition-all duration-200 border shadow-md ${
                    active
                      ? 'w-9 h-9 sm:w-10 sm:h-10 bg-primary text-on-primary border-primary scale-110'
                      : 'w-7 h-7 sm:w-8 sm:h-8 ivory-card text-on-surface border-champagne-gold/80 hover:scale-110 hover:border-primary'
                  }`}
                >
                  {active && (
                    <span className="hotspot-ring absolute inset-0 rounded-full border-2 border-champagne-gold pointer-events-none" />
                  )}
                  <span className="font-mono text-[11px] font-bold">
                    {isl.number}
                  </span>
                </span>
                <span className="hidden lg:block absolute top-full mt-1.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full ivory-card border border-champagne-gold/50 font-label text-[11px] font-bold text-on-surface whitespace-nowrap opacity-95 group-hover:border-primary">
                  {isl.shortName}
                </span>
              </button>
            );
          })}

          {/* Overlaid Preview Card (Desktop) */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeAtlasIsland.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.2 }}
              className="hidden sm:flex absolute bottom-5 left-5 right-5 lg:right-auto lg:w-[460px] z-20 aether-glass-strong rounded-xl border border-champagne-gold/50 p-5 items-start justify-between gap-4"
            >
              <div className="flex flex-col gap-1.5 min-w-0">
                <div className="flex items-center gap-2 text-xs font-label text-primary">
                  <span className="material-symbols-outlined text-base" aria-hidden="true">
                    {activeAtlasIsland.icon}
                  </span>
                  <span className="font-mono font-bold">
                    {activeAtlasIsland.number}
                  </span>
                  <span>·</span>
                  <span className="truncate">{activeAtlasIsland.subtitle}</span>
                </div>
                <h3 className="font-headline text-2xl font-semibold text-on-surface">
                  {activeAtlasIsland.name}
                </h3>
                <p className="font-body text-xs text-on-surface-variant leading-relaxed text-pretty">
                  {activeAtlasIsland.summary}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1.5">
                  <button
                    type="button"
                    onMouseEnter={onPreloadWorld}
                    onPointerDown={onPreloadWorld}
                    onClick={() => onEnterWorld(activeAtlasIsland.id)}
                    className="px-4 py-1.5 rounded-full bg-primary text-on-primary font-label text-xs font-bold hover:bg-on-primary-container transition-colors inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Fly Here in 3D</span>
                    <span className="material-symbols-outlined text-sm" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollTo(activeAtlasSpot.sectionId)}
                    className="px-3.5 py-1.5 rounded-full bg-surface-container border border-outline-variant/60 text-on-surface font-label text-xs font-bold hover:border-primary hover:text-primary transition-colors cursor-pointer"
                  >
                    Jump to Card
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Dedicated Mobile Atlas Preview Card */}
        <div className="sm:hidden aether-glass-strong rounded-xl border border-champagne-gold/50 p-4 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-label text-primary">
            <span className="material-symbols-outlined text-base" aria-hidden="true">
              {activeAtlasIsland.icon}
            </span>
            <span className="font-mono font-bold">{activeAtlasIsland.number}</span>
            <span>·</span>
            <span className="truncate">{activeAtlasIsland.subtitle}</span>
          </div>
          <h3 className="font-headline text-xl font-semibold text-on-surface">
            {activeAtlasIsland.name}
          </h3>
          <p className="font-body text-xs text-on-surface-variant leading-relaxed">
            {activeAtlasIsland.summary}
          </p>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onEnterWorld(activeAtlasIsland.id)}
              className="px-4 py-1.5 rounded-full bg-primary text-on-primary font-label text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Fly in 3D</span>
              <span className="material-symbols-outlined text-sm" aria-hidden="true">
                arrow_forward
              </span>
            </button>
            <button
              type="button"
              onClick={() => scrollTo(activeAtlasSpot.sectionId)}
              className="px-3.5 py-1.5 rounded-full bg-surface-container border border-outline-variant/60 text-on-surface font-label text-xs font-bold cursor-pointer"
            >
              Jump to Card
            </button>
          </div>
        </div>

        {/* Mobile / Accessible Pill Selector Strip */}
        <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-2 pb-1">
          {ATLAS_HOTSPOTS.map((spot) => {
            const isl = ISLANDS.find((i) => i.id === spot.id)!;
            const active = activeAtlasId === spot.id;
            return (
              <button
                key={isl.id}
                type="button"
                onClick={() => {
                  setActiveAtlasId(isl.id);
                  scrollTo(spot.sectionId);
                }}
                className={`px-3.5 py-1.5 rounded-full border font-label text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-container-low text-on-surface border-champagne-gold/40 hover:border-primary'
                }`}
              >
                <span className="material-symbols-outlined text-sm" aria-hidden="true">
                  {isl.icon}
                </span>
                <span>
                  {isl.number} · {isl.shortName}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. SPACIOUS 2×3 EDITORIAL SANCTUARY CARDS */}
      <main className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* CARD 01: THE HOME */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.45 }}
        >
          <TiltCard
            id="island-home"
            className="group relative h-full min-h-[370px] sm:min-h-[430px] rounded-2xl overflow-hidden border border-champagne-gold/35 shadow-sm flex flex-col justify-between p-4 sm:p-5"
          >
          <ResilientImage
            src={ARTWORK.homeVista}
            alt="Sky terrace overlooking floating castles"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="card-editorial-scrim absolute inset-0" />
          <header className="relative z-10 flex items-center justify-between gap-2">
            <div className="ivory-card px-3.5 py-1.5 rounded-full border border-champagne-gold/45 flex items-center gap-2 text-on-surface">
              <span className="font-mono text-[11px] font-bold text-primary">01</span>
              <h2 className="font-headline text-xl font-semibold leading-none">
                The Home
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onEnterWorld('home')}
              className="ivory-card px-3 py-1.5 rounded-full border border-champagne-gold/45 font-label text-[11px] font-bold text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer whitespace-nowrap"
            >
              Fly in 3D ↗
            </button>
          </header>

          <div className="relative z-10 aether-glass-strong p-5 rounded-xl border border-champagne-gold/40 flex flex-col gap-2.5">
            <h3 className="font-headline text-xl font-semibold text-on-surface">
              Hi, I’m Arjun Jayraj
            </h3>
            <p className="font-body text-sm text-on-surface-variant leading-relaxed text-pretty">
              BCA Cloud Computing Student at Kristu Jayanti University,
              Bengaluru. Passionate about cloud technologies, DevOps, AI, and
              building real-world digital solutions with athlete-level grit.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAboutModalOpen(true)}
                className="px-4 py-1.5 rounded-full bg-primary text-on-primary font-label text-xs font-bold hover:bg-on-primary-container transition-colors inline-flex items-center gap-1 cursor-pointer"
              >
                <span>About Profile</span>
                <span className="material-symbols-outlined text-sm" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
              <button
                type="button"
                onClick={onOpenResume}
                className="px-3.5 py-1.5 rounded-full bg-surface-container border border-outline-variant/60 text-on-surface font-label text-xs font-bold hover:border-primary hover:text-primary transition-colors cursor-pointer"
              >
                View CV
              </button>
            </div>
          </div>
          </TiltCard>
        </motion.div>

        {/* CARD 02: KNOWLEDGE GARDEN (WITH INTERACTIVE SKILL TABS) */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.45, delay: 0.05 }}
        >
          <TiltCard
            id="island-garden"
            className="group relative h-full min-h-[370px] sm:min-h-[430px] rounded-2xl overflow-hidden border border-champagne-gold/35 shadow-sm flex flex-col justify-between p-4 sm:p-5"
          >
          <ResilientImage
            src={ARTWORK.knowledgeGarden}
            alt="Lush floating botanical garden"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="card-editorial-scrim absolute inset-0" />
          <header className="relative z-10 flex items-center justify-between gap-2">
            <div className="ivory-card px-3.5 py-1.5 rounded-full border border-champagne-gold/45 flex items-center gap-2 text-on-surface">
              <span className="font-mono text-[11px] font-bold text-primary">02</span>
              <h2 className="font-headline text-xl font-semibold leading-none">
                Knowledge Garden
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onEnterWorld('garden')}
              className="ivory-card px-3 py-1.5 rounded-full border border-champagne-gold/45 font-label text-[11px] font-bold text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer whitespace-nowrap"
            >
              Fly in 3D ↗
            </button>
          </header>

          <div className="relative z-10 aether-glass-strong p-4 rounded-xl border border-champagne-gold/40 flex flex-col gap-3">
            <div className="flex items-center gap-1 p-1 rounded-full bg-surface-container border border-outline-variant/40">
              {(['cloud', 'frontend', 'data'] as SkillTabId[]).map((tab) => {
                const active = activeSkillTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveSkillTab(tab)}
                    className={`flex-1 py-1 px-2 rounded-full font-label text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-primary text-on-primary shadow-sm'
                        : 'text-on-surface-variant hover:text-primary'
                    }`}
                  >
                    {SKILL_TABS[tab].label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2">
              {SKILL_TABS[activeSkillTab].items.map((sk) => (
                <div key={sk.name} className="flex flex-col gap-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-body font-bold text-on-surface">
                      {sk.name}
                    </span>
                    <span className="font-mono text-[11px] text-primary tabular-nums">
                      {sk.pct}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-surface-container-high overflow-hidden">
                    <motion.div
                      key={`${activeSkillTab}-${sk.name}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${sk.pct}%` }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                      className="h-full rounded-full bg-primary"
                    />
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onEnterWorld('garden')}
              className="self-start font-label text-xs font-bold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Inspect Orbiting 3D Crystals</span>
              <span className="material-symbols-outlined text-sm" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>
          </TiltCard>
        </motion.div>

        {/* CARD 03: PROJECT GALLERY */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.45, delay: 0.1 }}
        >
          <TiltCard
            id="island-gallery"
            className="group relative h-full min-h-[430px] rounded-2xl overflow-hidden border border-champagne-gold/35 shadow-sm flex flex-col justify-between p-5"
          >
          <ResilientImage
            src={ARTWORK.projectGallery}
            alt="Glass dome museum pavilion"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="card-editorial-scrim absolute inset-0" />
          <header className="relative z-10 flex items-center justify-between gap-2">
            <div className="ivory-card px-3.5 py-1.5 rounded-full border border-champagne-gold/45 flex items-center gap-2 text-on-surface">
              <span className="font-mono text-[11px] font-bold text-primary">03</span>
              <h2 className="font-headline text-xl font-semibold leading-none">
                Project Gallery
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onEnterWorld('gallery')}
              className="ivory-card px-3 py-1.5 rounded-full border border-champagne-gold/45 font-label text-[11px] font-bold text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer whitespace-nowrap"
            >
              Fly in 3D ↗
            </button>
          </header>

          <div className="relative z-10 aether-glass-strong p-4 rounded-xl border border-champagne-gold/40 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-lg font-semibold text-on-surface">
                Featured Builds
              </h3>
              <span className="font-mono text-[11px] text-primary">
                {PROJECTS.length} total
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              {featuredProjects.map((p) => (
                <div
                  key={p.id}
                  className="px-3 py-2 rounded-lg bg-surface-container-low/90 border border-outline-variant/40 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => onOpenProject(p.id)}
                    className="flex items-center gap-2 min-w-0 text-left hover:text-primary cursor-pointer"
                  >
                    <span className="font-body text-xs font-bold text-on-surface truncate hover:text-primary">
                      {p.title.split(' (')[0]}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[9px] font-label font-bold border whitespace-nowrap shrink-0 ${
                        STATUS_BADGE_STYLE[p.status]
                      }`}
                    >
                      {p.status}
                    </span>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    {p.repoUrl && (
                      <a
                        href={p.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${p.title} GitHub repository`}
                        className="w-6 h-6 rounded-full hover:bg-primary-container inline-flex items-center justify-center text-on-surface-variant hover:text-primary"
                      >
                        <span className="material-symbols-outlined text-sm" aria-hidden="true">
                          code
                        </span>
                      </a>
                    )}
                    {p.liveUrl && (
                      <a
                        href={p.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${p.title}`}
                        className="w-6 h-6 rounded-full hover:bg-primary-container inline-flex items-center justify-center text-primary"
                      >
                        <span className="material-symbols-outlined text-sm" aria-hidden="true">
                          open_in_new
                        </span>
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigateView('gallery')}
              className="mt-1 self-start px-4 py-1.5 rounded-full bg-primary text-on-primary font-label text-xs font-bold hover:bg-on-primary-container transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Open Full 3D Gallery</span>
              <span className="material-symbols-outlined text-sm" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>
          </TiltCard>
        </motion.div>

        {/* CARD 04: HALL OF ACHIEVEMENTS */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.45 }}
        >
          <TiltCard
            id="island-achievements"
            className="group relative h-full min-h-[430px] rounded-2xl overflow-hidden border border-champagne-gold/35 shadow-sm flex flex-col justify-between p-5"
          >
          <ResilientImage
            src={ARTWORK.hallAchievements}
            alt="Sunlit marble colonnade hall with golden trophy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="card-editorial-scrim absolute inset-0" />
          <header className="relative z-10 flex items-center justify-between gap-2">
            <div className="ivory-card px-3.5 py-1.5 rounded-full border border-champagne-gold/45 flex items-center gap-2 text-on-surface">
              <span className="font-mono text-[11px] font-bold text-primary">04</span>
              <h2 className="font-headline text-xl font-semibold leading-none">
                Achievements
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onEnterWorld('achievements')}
              className="ivory-card px-3 py-1.5 rounded-full border border-champagne-gold/45 font-label text-[11px] font-bold text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer whitespace-nowrap"
            >
              Fly in 3D ↗
            </button>
          </header>

          <div className="relative z-10 aether-glass-strong p-5 rounded-xl border border-champagne-gold/40 flex flex-col gap-2">
            {ACHIEVEMENTS_PANEL_LIST.map((ach) => (
              <div
                key={ach}
                className="flex items-start gap-2 font-body text-xs sm:text-sm text-on-surface"
              >
                <span className="material-symbols-outlined text-champagne-gold text-sm shrink-0 mt-0.5" aria-hidden="true">
                  spark
                </span>
                <span>{ach}</span>
              </div>
            ))}
            <button
              type="button"
              onClick={() => onEnterWorld('achievements')}
              className="self-start mt-1 font-label text-xs font-bold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Inspect Hall & Credentials</span>
              <span className="material-symbols-outlined text-sm" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>
          </TiltCard>
        </motion.div>

        {/* CARD 05: THE LIBRARY */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.45, delay: 0.05 }}
        >
          <TiltCard
            id="island-library"
            className="group relative h-full min-h-[430px] rounded-2xl overflow-hidden border border-champagne-gold/35 shadow-sm flex flex-col justify-between p-5"
          >
          <ResilientImage
            src={ARTWORK.library}
            alt="Sunlit grand fantasy library"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="card-editorial-scrim absolute inset-0" />
          <header className="relative z-10 flex items-center justify-between gap-2">
            <div className="ivory-card px-3.5 py-1.5 rounded-full border border-champagne-gold/45 flex items-center gap-2 text-on-surface">
              <span className="font-mono text-[11px] font-bold text-primary">05</span>
              <h2 className="font-headline text-xl font-semibold leading-none">
                The Library
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onEnterWorld('library')}
              className="ivory-card px-3 py-1.5 rounded-full border border-champagne-gold/45 font-label text-[11px] font-bold text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer whitespace-nowrap"
            >
              Fly in 3D ↗
            </button>
          </header>

          <div className="relative z-10 aether-glass-strong p-5 rounded-xl border border-champagne-gold/40 flex flex-col gap-3">
            <div className="flex flex-col gap-0.5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-primary">
                2025 – 2028 · Academic Foundation
              </span>
              <h3 className="font-headline text-xl font-semibold text-on-surface">
                BCA — Cloud Computing
              </h3>
              <span className="font-body text-xs font-bold text-secondary">
                Kristu Jayanti University, Bengaluru
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {LIBRARY_TOPICS.map((topic) => (
                <span
                  key={topic}
                  className="px-2.5 py-1 rounded-full bg-soft-lavender/65 border border-outline-variant/40 font-label text-[11px] font-bold text-on-surface"
                >
                  {topic}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={onOpenResume}
              className="self-start px-4 py-1.5 rounded-full bg-surface-container-low border border-champagne-gold/50 text-on-surface font-label text-xs font-bold hover:bg-primary hover:text-on-primary transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm" aria-hidden="true">
                description
              </span>
              <span>Open Interactive CV</span>
            </button>
          </div>
          </TiltCard>
        </motion.div>

        {/* CARD 06: CONTACT PORTAL */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.45, delay: 0.1 }}
        >
          <TiltCard
            id="island-contact"
            className="group relative h-full min-h-[430px] rounded-2xl overflow-hidden border border-champagne-gold/35 shadow-sm flex flex-col justify-between p-5"
          >
          <ResilientImage
            src={ARTWORK.contactPortal}
            alt="Luminous stone and gold archway portal"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="card-editorial-scrim absolute inset-0" />
          <header className="relative z-10 flex items-center justify-between gap-2">
            <div className="ivory-card px-3.5 py-1.5 rounded-full border border-champagne-gold/45 flex items-center gap-2 text-on-surface">
              <span className="font-mono text-[11px] font-bold text-primary">06</span>
              <h2 className="font-headline text-xl font-semibold leading-none">
                Contact Portal
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateView('contact')}
              className="ivory-card px-3 py-1.5 rounded-full border border-champagne-gold/45 font-label text-[11px] font-bold text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer whitespace-nowrap"
            >
              Full Portal ↗
            </button>
          </header>

          <div className="relative z-10 aether-glass-strong p-4 rounded-xl border border-champagne-gold/40 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-surface-container-low/90 border border-outline-variant/40">
              <a
                href={`mailto:${SOCIAL_LINKS.email}`}
                className="font-body text-xs font-bold text-on-surface hover:text-primary truncate"
              >
                {SOCIAL_LINKS.email}
              </a>
              <button
                type="button"
                aria-label="Copy email address"
                onClick={() => copyText(SOCIAL_LINKS.email, 'email address')}
                className="w-6 h-6 rounded-full hover:bg-primary-container inline-flex items-center justify-center text-primary shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">content_copy</span>
              </button>
            </div>

            {msgSent ? (
              <div className="flex flex-col gap-2 p-2.5 rounded-lg bg-secondary-container/80 border border-sage-green">
                <p className="font-body text-xs text-on-secondary-container font-bold">
                  Ready to send via email client or clipboard:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <a
                    href={quickMailto}
                    className="px-3 py-1 rounded-full bg-primary text-on-primary font-label text-[11px] font-bold"
                  >
                    Open Email
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        `From: ${msgName} (${msgEmail})\n\n${msgBody}`,
                        'message'
                      )
                    }
                    className="px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant font-label text-[11px] font-bold cursor-pointer"
                  >
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMsgSent(false);
                      setMsgBody('');
                    }}
                    className="px-2 py-1 font-label text-[11px] font-bold text-primary hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleQuickSubmit}
                className="flex flex-col gap-1.5"
              >
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    required
                    placeholder="Name"
                    value={msgName}
                    onChange={(ev) => setMsgName(ev.target.value)}
                    className="w-full px-2.5 py-2 sm:py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/70 text-[16px] sm:text-xs focus:outline-none focus:border-primary"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email"
                    value={msgEmail}
                    onChange={(ev) => setMsgEmail(ev.target.value)}
                    className="w-full px-2.5 py-2 sm:py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/70 text-[16px] sm:text-xs focus:outline-none focus:border-primary"
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  placeholder="Share an idea, role, or collaboration..."
                  value={msgBody}
                  onChange={(ev) => setMsgBody(ev.target.value)}
                  className="w-full px-2.5 py-2 sm:py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/70 text-[16px] sm:text-xs focus:outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  className="w-full py-2 rounded-full bg-primary text-on-primary font-label text-xs font-bold hover:bg-on-primary-container transition-colors inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span>Prepare Message</span>
                  <span className="material-symbols-outlined text-sm" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </form>
            )}
          </div>
          </TiltCard>
        </motion.div>
      </main>

      {/* ENGINEERING SPOTLIGHT: INTERACTIVE CLOUD TERMINAL + JOURNEY TIMELINE */}
      <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
              Hands-On Console
            </span>
            <h2 className="font-headline text-3xl font-semibold text-on-surface">
              Interactive Cloud & DevOps Terminal
            </h2>
          </div>
          <div className="flex-1">
            <LiveTerminalCard
              onEnterWorld={onEnterWorld}
              onOpenProject={onOpenProject}
              onOpenResume={onOpenResume}
              onNavigateView={(view) => onNavigateView(view)}
            />
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-surface-container-low border border-champagne-gold/35 p-6 sm:p-8 flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
              Interactive Roadmap
            </span>
            <h2 className="font-headline text-3xl font-semibold text-on-surface">
              Journey & Growth Timeline
            </h2>
            <p className="font-body text-xs text-on-surface-variant">
              Select any chapter to expand milestones or teleport straight to its island.
            </p>
          </div>

          <div className="relative pl-6 flex flex-col gap-3">
            <div
              aria-hidden="true"
              className="absolute left-[9px] top-2 bottom-2 w-[2px] bg-champagne-gold/35"
            />
            {JOURNEY_CHAPTERS.map((ch, idx) => {
              const active = activeChapterIdx === idx;
              return (
                <div key={ch.title} className="relative">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-6 top-3.5 w-4 h-4 rounded-full border-2 transition-colors ${
                      active
                        ? 'bg-primary border-champagne-gold shadow-sm'
                        : 'bg-surface border-champagne-gold/55'
                    }`}
                  />
                  <button
                    type="button"
                    aria-expanded={active}
                    onClick={() => setActiveChapterIdx(idx)}
                    className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'bg-surface border-champagne-gold/65 shadow-sm'
                        : 'bg-surface/55 border-outline-variant/40 hover:border-champagne-gold/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-primary">
                        {ch.period}
                      </span>
                      <span className="material-symbols-outlined text-base text-primary">
                        {active ? 'expand_less' : 'expand_more'}
                      </span>
                    </div>
                    <h3 className="font-headline text-xl font-semibold text-on-surface leading-snug">
                      {ch.title}
                    </h3>
                    <p className="font-label text-xs font-bold text-secondary">
                      {ch.subtitle}
                    </p>
                    <AnimatePresence initial={false}>
                      {active && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <p className="font-body text-xs text-on-surface-variant leading-relaxed pt-2">
                            {ch.details}
                          </p>
                          <span
                            role="link"
                            tabIndex={0}
                            onClick={(ev) => {
                              ev.stopPropagation();
                              onEnterWorld(ch.island);
                            }}
                            onKeyDown={(ev) => {
                              if (ev.key === 'Enter' || ev.key === ' ') {
                                ev.preventDefault();
                                ev.stopPropagation();
                                onEnterWorld(ch.island);
                              }
                            }}
                            className="mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary-container border border-champagne-gold/45 font-label text-[11px] font-bold text-primary hover:bg-primary hover:text-on-primary transition-colors"
                          >
                            <span>Fly to {ch.islandLabel}</span>
                            <span className="material-symbols-outlined text-xs" aria-hidden="true">
                              arrow_forward
                            </span>
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. VERIFIED CREDENTIALS + LAUNCH BY ATMOSPHERE BAND */}
      <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Athlete Mindset & Verified Credentials */}
        <div className="lg:col-span-7 rounded-2xl bg-surface-container-low border border-champagne-gold/35 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-2">
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
              Discipline · Craft · Leadership
            </span>
            <h2 className="font-headline text-3xl font-semibold text-on-surface">
              Athlete Mindset Meets Cloud Engineering
            </h2>
            <blockquote className="font-headline text-xl italic text-primary/90 border-l-2 border-champagne-gold pl-4 my-1">
              “Discipline and consistency conquer what talent alone cannot.”
            </blockquote>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {CREDENTIALS_AND_MILESTONES.slice(1, 4).map((cred) => (
              <div
                key={cred.title}
                className="p-4 rounded-xl bg-surface border border-outline-variant/45 flex flex-col gap-1.5"
              >
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-primary">
                  {cred.tag}
                </span>
                <h3 className="font-title text-sm font-bold text-on-surface">
                  {cred.title}
                </h3>
                <p className="font-body text-xs text-on-surface-variant leading-relaxed">
                  {cred.description}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {EXPERTISE_BARS.slice(0, 4).map((b) => (
              <span
                key={b.label}
                className="px-3 py-1 rounded-full bg-surface-container border border-outline-variant/45 font-label text-xs text-on-surface"
              >
                {b.label}{' '}
                <strong className="text-primary font-mono">{b.pct}%</strong>
              </span>
            ))}
          </div>
        </div>

        {/* Right: Choose Your Sky & Launch 3D World */}
        <div className="lg:col-span-5 rounded-2xl bg-surface-container-low border border-champagne-gold/35 p-6 sm:p-8 flex flex-col gap-5 justify-between">
          <div className="flex flex-col gap-1.5">
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
              Launch by Atmosphere
            </span>
            <h2 className="font-headline text-3xl font-semibold text-on-surface">
              Choose Your Sky
            </h2>
            <p className="font-body text-sm text-on-surface-variant">
              Enter the Gothic-Renaissance 3D castle directly under your
              preferred lighting mood.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {SKY_LAUNCH_CARDS.map((card) => (
              <button
                key={card.mode}
                type="button"
                onMouseEnter={onPreloadWorld}
                onPointerDown={onPreloadWorld}
                onClick={() => onEnterWorld(null, card.mode)}
                style={{ background: card.gradient }}
                className={`group relative overflow-hidden rounded-xl p-4 flex items-center justify-between gap-4 text-left shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer ${card.textClass}`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-xl" aria-hidden="true">
                      {card.icon}
                    </span>
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="font-headline text-xl font-semibold leading-tight">
                      {card.title}
                    </span>
                    <span className="font-body text-xs text-white/85 truncate">
                      {card.caption}
                    </span>
                  </div>
                </div>
                <span
                  className="material-symbols-outlined text-xl shrink-0 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 6. REFINED MULTI-COLUMN EDITORIAL FOOTER */}
      <footer className="w-full bg-surface-container-low border-t border-champagne-gold/30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 sm:grid-cols-3 gap-8 items-start">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5 font-headline text-xl tracking-[0.14em] uppercase text-on-surface font-semibold">
              <span
                className="material-symbols-outlined text-champagne-gold text-lg"
                aria-hidden="true"
              >
                spark
              </span>
              <span>ARJUN JAYRAJ</span>
            </div>
            <span className="font-mono text-[11px] tracking-widest uppercase text-primary">
              DREAM · LEARN · BUILD · GROW
            </span>
            <p className="font-body text-xs text-on-surface-variant max-w-xs">
              Press <kbd className="font-mono px-1.5 py-0.5 rounded bg-surface border border-outline-variant/60">⌘K</kbd> anytime to jump across islands, projects, or the printable CV.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-mono text-[11px] uppercase tracking-widest text-primary font-bold">
              Explore
            </span>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-body">
              <button
                type="button"
                onClick={() => onEnterWorld(null, 'day')}
                className="hover:text-primary cursor-pointer"
              >
                3D World
              </button>
              <button
                type="button"
                onClick={() => onNavigateView('gallery')}
                className="hover:text-primary cursor-pointer"
              >
                Project Gallery
              </button>
              <button
                type="button"
                onClick={() => onNavigateView('contact')}
                className="hover:text-primary cursor-pointer"
              >
                Contact Portal
              </button>
              <button
                type="button"
                onClick={onOpenResume}
                className="hover:text-primary cursor-pointer"
              >
                Interactive CV
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-2">
            <span className="font-mono text-[11px] uppercase tracking-widest text-primary font-bold">
              Connect
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={SOCIAL_LINKS.github}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-full bg-surface border border-outline-variant/60 font-label text-xs font-bold text-on-surface hover:border-primary hover:text-primary transition-colors"
              >
                GitHub
              </a>
              <a
                href={SOCIAL_LINKS.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-full bg-surface border border-outline-variant/60 font-label text-xs font-bold text-on-surface hover:border-primary hover:text-primary transition-colors"
              >
                LinkedIn
              </a>
              <a
                href={SOCIAL_LINKS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-full bg-surface border border-outline-variant/60 font-label text-xs font-bold text-on-surface hover:border-primary hover:text-primary transition-colors"
              >
                Instagram
              </a>
              <a
                href={`mailto:${SOCIAL_LINKS.email}`}
                className="px-3 py-1.5 rounded-full bg-primary text-on-primary font-label text-xs font-bold hover:bg-on-primary-container transition-colors"
              >
                Email
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Back-to-Top Button */}
      <AnimatePresence>
        {showBackTop && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Back to top"
            className="no-print fixed bottom-20 right-4 sm:bottom-18 sm:right-5 z-30 w-10 h-10 rounded-full aether-hud-surface border border-champagne-gold/55 text-primary hover:bg-primary hover:text-on-primary transition-colors shadow-md inline-flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg" aria-hidden="true">
              arrow_upward
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* ABOUT DETAIL MODAL */}
      <AnimatePresence>
        {aboutModalOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Arjun Jayraj Profile"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAboutModalOpen(false)}
            className="fixed inset-0 z-50 bg-on-surface/35 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2 }}
              onClick={(ev) => ev.stopPropagation()}
              className="w-full max-w-2xl bg-surface rounded-2xl border border-champagne-gold/50 p-8 shadow-2xl flex flex-col gap-4 max-h-[85vh] overflow-y-auto"
            >
              <header className="flex items-start justify-between gap-4 border-b border-outline-variant/40 pb-4">
                <div>
                  <span className="font-mono text-xs text-primary uppercase tracking-wider">
                    01 · The Home — Profile
                  </span>
                  <h2 className="font-headline text-3xl font-semibold text-on-surface">
                    Arjun Jayraj
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setAboutModalOpen(false)}
                  aria-label="Close modal"
                  className="w-9 h-9 rounded-full bg-surface-container text-on-surface hover:bg-primary-container inline-flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg" aria-hidden="true">
                    close
                  </span>
                </button>
              </header>

              <p className="font-body text-base text-on-surface leading-relaxed text-pretty">
                BCA Cloud Computing Student at Kristu Jayanti University,
                Bengaluru (2025 – 2028), Cloud & Web Developer, and two-time
                National & State MMA Champion applying athlete-level discipline
                to modern cloud infrastructure and interactive software.
              </p>

              <blockquote className="px-4 py-3 rounded-xl bg-primary-container/50 border-l-2 border-champagne-gold font-body text-sm italic text-on-surface">
                “Discipline and consistency conquer what talent alone cannot.”
              </blockquote>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { v: '2025–28', l: 'BCA Cloud' },
                  { v: `${PROJECTS.length}`, l: '3D Builds' },
                  { v: '2× Nat.', l: 'MMA Champ' },
                ].map((s) => (
                  <div
                    key={s.l}
                    className="p-4 rounded-xl bg-surface-container-low border border-champagne-gold/30 text-center"
                  >
                    <div className="font-headline text-2xl font-semibold text-primary tabular-nums">
                      {s.v}
                    </div>
                    <div className="font-label text-xs text-on-surface-variant">
                      {s.l}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setAboutModalOpen(false);
                    onOpenResume();
                  }}
                  className="px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-sm font-bold hover:bg-on-primary-container transition-colors cursor-pointer"
                >
                  View Interactive Resume / CV
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAboutModalOpen(false);
                    onEnterWorld('home');
                  }}
                  className="px-6 py-2.5 rounded-full bg-surface-container-low border border-champagne-gold/50 text-on-surface font-label text-sm font-bold hover:bg-primary-container transition-colors cursor-pointer"
                >
                  Visit Home Island in 3D
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
