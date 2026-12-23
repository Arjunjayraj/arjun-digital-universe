import { useEffect, useRef, useState } from 'react';
import {
  ISLANDS,
  PROJECTS,
  SKILLS_ORBIT,
  type AppView,
  type IslandId,
  type TimeOfDay,
} from '../data/portfolioData';
import { aetherAudio } from '../audio/aetherAudio';
import { AetherWorldCanvas } from '../components/AetherWorldCanvas';
import { IslandPanelContent } from '../components/IslandPanelContent';

interface World3DViewProps {
  initialIsland: IslandId | null;
  initialTimeOfDay?: TimeOfDay;
  onExitWorld: () => void;
  onNavigateView: (view: AppView) => void;
  onOpenCommandPalette: () => void;
  onOpenResume: () => void;
  onNavigateToProject: (projectId: string) => void;
  onIslandChange?: (id: IslandId | null) => void;
  onNotify?: (msg: string) => void;
}

const SKY_MODES: Array<{ id: TimeOfDay; icon: string; label: string }> = [
  { id: 'day', icon: 'light_mode', label: 'Day Sky' },
  { id: 'sunset', icon: 'wb_twilight', label: 'Sunset Sky' },
  { id: 'night', icon: 'dark_mode', label: 'Starry Night' },
];

export function World3DView({
  initialIsland,
  initialTimeOfDay = 'day',
  onExitWorld,
  onNavigateView,
  onOpenCommandPalette,
  onOpenResume,
  onNavigateToProject,
  onIslandChange,
  onNotify,
}: World3DViewProps) {
  const [sceneReady, setSceneReady] = useState(false);
  const [entered] = useState(true);
  const [activeIslandId, setActiveIslandId] = useState<IslandId | null>(
    initialIsland
  );
  const [hoveredIslandId, setHoveredIslandId] = useState<IslandId | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(initialTimeOfDay);
  const [tourActive, setTourActive] = useState(false);
  const [tourStopId, setTourStopId] = useState<IslandId>(
    initialIsland || ISLANDS[0].id
  );
  const [audioEnabled, setAudioEnabled] = useState(() => aetherAudio.isEnabled());
  const [selectedSkillIdx, setSelectedSkillIdx] = useState<number | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const compassNeedleRef = useRef<HTMLDivElement | null>(null);

  const [reducedMotion, setReducedMotion] = useState(() => {
    try {
      return (
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );
    } catch {
      return false;
    }
  });

  // Sync external initialIsland changes (e.g., from hash navigation or Aether Guide)
  useEffect(() => {
    setActiveIslandId(initialIsland);
    if (initialIsland !== 'garden') {
      setSelectedSkillIdx(null);
    }
  }, [initialIsland]);

  useEffect(() => {
    setTimeOfDay(initialTimeOfDay);
  }, [initialTimeOfDay]);

  useEffect(() => {
    aetherAudio.setMood(timeOfDay);
  }, [timeOfDay]);

  const selectIsland = (id: IslandId | null, playSound = true) => {
    setTourActive(false);
    setActiveIslandId(id);
    if (id !== 'garden') {
      setSelectedSkillIdx(null);
    }
    onIslandChange?.(id);
    if (id && playSound) {
      const idx = ISLANDS.findIndex((i) => i.id === id);
      if (idx >= 0) aetherAudio.playIslandChime(idx);
    }
  };

  const handleSelectSkill = (idx: number | null) => {
    setSelectedSkillIdx(idx);
    if (idx !== null) {
      aetherAudio.playCrystalPing(idx);
    }
  };

  const toggleAudio = () => {
    const next = aetherAudio.toggle();
    setAudioEnabled(next);
    onNotify?.(next ? 'Ambient sanctuary sound enabled' : 'Ambient sound muted');
  };

  const cycleSky = () => {
    setTimeOfDay((prev) =>
      prev === 'day' ? 'sunset' : prev === 'sunset' ? 'night' : 'day'
    );
  };

  const toggleTour = () => {
    setTourActive((prev) => {
      const next = !prev;
      if (next) {
        setActiveIslandId(null);
        setSelectedSkillIdx(null);
      }
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (ev.key === 'Escape') {
        if (shortcutsOpen) setShortcutsOpen(false);
        else if (mobileMenuOpen) setMobileMenuOpen(false);
        else if (tourActive) setTourActive(false);
        else if (selectedSkillIdx !== null) setSelectedSkillIdx(null);
        else if (activeIslandId) selectIsland(null, false);
      } else if (ev.key === 'h' || ev.key === 'H') {
        setDockCollapsed((v) => !v);
      } else if (ev.key === 't' || ev.key === 'T') {
        toggleTour();
      } else if (ev.key === 'd' || ev.key === 'D') {
        cycleSky();
      } else if (ev.key === 'm' || ev.key === 'M') {
        toggleAudio();
      } else if (ev.key === '?') {
        setShortcutsOpen((v) => !v);
      } else {
        const num = parseInt(ev.key, 10);
        if (num >= 1 && num <= 6) {
          selectIsland(ISLANDS[num - 1].id);
        } else if (ev.key === '0') {
          selectIsland(null, false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const activeIsland = ISLANDS.find((i) => i.id === activeIslandId) || null;
  const hoveredIsland = ISLANDS.find((i) => i.id === hoveredIslandId) || null;
  const tourIsland = ISLANDS.find((i) => i.id === tourStopId) || ISLANDS[0];
  const selectedSkill =
    activeIslandId === 'garden' && selectedSkillIdx !== null
      ? SKILLS_ORBIT[selectedSkillIdx] || null
      : null;

  const isNight = timeOfDay === 'night';

  return (
    <div
      className={`relative min-h-screen w-full overflow-hidden flex flex-col justify-between transition-colors duration-700 ${
        isNight ? 'bg-[#0E1938]' : 'sky-backdrop'
      }`}
    >
      <AetherWorldCanvas
        entered={entered}
        activeIslandId={activeIslandId}
        onSelectIsland={(id) => selectIsland(id)}
        reducedMotion={reducedMotion}
        onSceneReady={() => setSceneReady(true)}
        onHoverIsland={(id) => setHoveredIslandId(id)}
        timeOfDay={timeOfDay}
        selectedSkillIdx={selectedSkillIdx}
        onSelectSkill={handleSelectSkill}
        tourActive={tourActive}
        onTourStopChange={(id) => setTourStopId(id)}
        compassNeedleRef={compassNeedleRef}
      />

      {!sceneReady && (
        <div className="fixed inset-0 z-50 bg-surface flex flex-col items-center justify-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-champagne-gold/30 border-t-primary animate-spin" />
          <span className="font-label text-xs uppercase tracking-widest text-primary">
            Awakening Aether...
          </span>
        </div>
      )}

      {/* TOP HUD */}
      <header className="relative z-20 w-full p-4 sm:p-6 flex items-center justify-between gap-3 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onExitWorld}
            className="aether-hud-surface inline-flex items-center gap-2 px-4 py-2 rounded-full border border-champagne-gold/45 hover:border-primary transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-primary text-base" aria-hidden="true">
              arrow_back
            </span>
            <span className="font-headline text-base text-on-surface font-semibold tracking-wide">
              AETHER
            </span>
            <span className="hidden md:inline font-label text-xs text-on-surface-variant">
              — Sanctuary Overview
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Open Quick Jump Command Palette"
            className="hidden sm:inline-flex aether-hud-surface items-center gap-1.5 px-3 py-2 rounded-full border border-outline-variant/60 text-on-surface-variant hover:border-primary hover:text-primary transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-base text-primary" aria-hidden="true">
              search
            </span>
            <span className="font-mono text-[11px]">⌘K</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
          {activeIslandId && (
            <button
              type="button"
              onClick={() => selectIsland(null, false)}
              className="hidden sm:inline-flex aether-hud-surface items-center gap-1.5 px-3.5 py-2 rounded-full border border-champagne-gold/45 text-on-surface font-label text-xs font-bold hover:bg-primary-container transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-base text-primary" aria-hidden="true">
                public
              </span>
              <span>Return to Sky</span>
            </button>
          )}

          {/* Day / Sunset / Night sky selector */}
          <div
            role="group"
            aria-label="Sky Lighting Mode"
            className="aether-hud-surface inline-flex items-center p-1 rounded-full border border-champagne-gold/40"
          >
            {SKY_MODES.map((m) => {
              const active = timeOfDay === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  title={m.label}
                  aria-label={m.label}
                  aria-pressed={active}
                  onClick={() => setTimeOfDay(m.id)}
                  className={`w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                    active
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:bg-primary-container/70 hover:text-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                    {m.icon}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Cinematic Auto-Tour Toggle */}
          <button
            type="button"
            onClick={toggleTour}
            aria-pressed={tourActive}
            title="Cinematic Auto-Tour (T)"
            className={`hidden sm:inline-flex aether-hud-surface items-center gap-1.5 px-3 h-10 rounded-full border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tourActive
                ? 'bg-primary text-on-primary border-primary'
                : 'border-outline-variant/60 text-on-surface hover:border-champagne-gold'
            }`}
          >
            <span
              className={`material-symbols-outlined text-lg ${
                tourActive ? 'text-on-primary' : 'text-primary'
              }`}
              aria-hidden="true"
            >
              {tourActive ? 'stop_circle' : 'play_circle'}
            </span>
            <span className="hidden lg:inline font-label text-xs font-bold">
              {tourActive ? 'Stop Tour' : 'Tour'}
            </span>
          </button>

          {/* Ambient Audio Toggle */}
          <button
            type="button"
            onClick={toggleAudio}
            aria-pressed={audioEnabled}
            title={audioEnabled ? 'Mute Ambient Sound (M)' : 'Enable Ambient Sound (M)'}
            aria-label={audioEnabled ? 'Mute Ambient Sound' : 'Enable Ambient Sound'}
            className={`hidden sm:inline-flex aether-hud-surface items-center justify-center w-10 h-10 rounded-full border transition-colors cursor-pointer ${
              audioEnabled
                ? 'border-primary bg-primary-container text-primary'
                : 'border-outline-variant/60 text-on-surface hover:border-champagne-gold'
            }`}
          >
            <span className="material-symbols-outlined text-lg text-primary" aria-hidden="true">
              {audioEnabled ? 'volume_up' : 'volume_off'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setReducedMotion((v) => !v)}
            aria-pressed={reducedMotion}
            title={reducedMotion ? 'Enable Ambient Motion' : 'Reduce Motion'}
            aria-label={reducedMotion ? 'Enable Ambient Motion' : 'Reduce Motion'}
            className="hidden sm:inline-flex aether-hud-surface items-center justify-center w-10 h-10 rounded-full border border-outline-variant/60 text-on-surface hover:border-champagne-gold transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg text-primary" aria-hidden="true">
              {reducedMotion ? 'pause_circle' : 'motion_photos_on'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShortcutsOpen((v) => !v)}
            aria-expanded={shortcutsOpen}
            title="Keyboard Shortcuts (?)"
            aria-label="Toggle Keyboard Shortcuts"
            className="hidden md:inline-flex aether-hud-surface items-center justify-center w-10 h-10 rounded-full border border-outline-variant/60 text-on-surface hover:border-champagne-gold transition-colors cursor-pointer font-mono text-sm font-bold text-primary"
          >
            ?
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle World Map Menu"
            className="lg:hidden aether-hud-surface inline-flex items-center justify-center w-10 h-10 rounded-full border border-champagne-gold/40 text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg text-primary" aria-hidden="true">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </header>

      {/* KEYBOARD SHORTCUTS POPOVER */}
      {shortcutsOpen && (
        <div
          role="dialog"
          aria-label="Keyboard Shortcuts"
          className="fixed top-20 right-6 z-40 w-72 aether-hud-surface rounded-lg border border-champagne-gold/50 p-4 flex flex-col gap-2"
        >
          <div className="flex items-center justify-between border-b border-outline-variant/35 pb-2">
            <span className="font-headline text-lg font-semibold text-on-surface">
              Keyboard Shortcuts
            </span>
            <button
              type="button"
              onClick={() => setShortcutsOpen(false)}
              aria-label="Close shortcuts"
              className="w-7 h-7 rounded-full hover:bg-primary-container inline-flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-base">close</span>
            </button>
          </div>
          <div className="flex flex-col gap-1.5 text-xs">
            {[
              ['1 – 6', 'Fly to island 1–6'],
              ['0', 'Return to sky overview'],
              ['T', 'Toggle cinematic auto-tour'],
              ['D', 'Cycle Day / Sunset / Night'],
              ['M', 'Toggle ambient Web Audio'],
              ['H', 'Hide / show island dock'],
              ['⌘K / Ctrl+K', 'Open quick-jump palette'],
              ['Esc', 'Close panel or stop tour'],
            ].map(([key, desc]) => (
              <div key={key} className="flex items-center justify-between gap-2">
                <span className="font-body text-on-surface-variant">{desc}</span>
                <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-surface-container border border-outline-variant/60 text-on-surface">
                  {key}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* HOVER TOOLTIP OR INTERACTION HINT */}
      {hoveredIsland && !activeIsland && !tourActive ? (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="aether-hud-surface px-4 py-1.5 rounded-full border border-champagne-gold/50 flex items-center gap-2">
            <span className="font-label text-xs font-bold text-primary tabular-nums">
              {hoveredIsland.number}
            </span>
            <span className="font-headline text-base font-semibold text-on-surface">
              {hoveredIsland.name}
            </span>
            <span className="font-body text-sm text-on-surface-variant hidden sm:inline">
              — Click to explore
            </span>
          </div>
        </div>
      ) : (
        !activeIsland &&
        !tourActive && (
          <div className="hidden md:block fixed top-20 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
            <div className="aether-hud-surface px-4 py-1.5 rounded-full border border-champagne-gold/35 font-label text-xs text-on-surface-variant">
              Drag to orbit · Scroll to zoom · Click any floating island or crystal
            </div>
          </div>
        )
      )}

      {/* SKILL CRYSTAL INSPECTOR CARD (Knowledge Garden) */}
      {selectedSkill && (
        <aside
          aria-label={`${selectedSkill.name} Skill Crystal`}
          className="fixed z-30 left-4 right-4 top-20 sm:right-auto sm:left-6 sm:w-80 aether-hud-surface rounded-lg border border-champagne-gold/55 p-5 flex flex-col gap-3 pointer-events-auto"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="font-label text-[11px] font-bold uppercase tracking-wider text-primary">
                Orbiting Crystal · {selectedSkill.category}
              </span>
              <h3 className="font-headline text-2xl font-semibold text-on-surface">
                {selectedSkill.name}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedSkillIdx(null)}
              aria-label="Close skill crystal inspector"
              className="w-8 h-8 rounded-full bg-surface-container hover:bg-primary-container inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-base">close</span>
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs font-label">
              <span className="text-on-surface-variant">Proficiency</span>
              <span className="font-bold text-primary tabular-nums">
                {selectedSkill.proficiency}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-surface-container-high overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{ width: `${selectedSkill.proficiency}%` }}
              />
            </div>
          </div>

          <p className="font-body text-sm text-on-surface-variant text-pretty">
            {selectedSkill.description}
          </p>

          <div className="flex flex-wrap gap-1.5">
            {selectedSkill.tools.map((tool) => (
              <span
                key={tool}
                className="px-2.5 py-0.5 rounded-full bg-secondary-container/70 border border-sage-green text-[11px] font-label font-bold text-on-secondary-container"
              >
                {tool}
              </span>
            ))}
          </div>

          {selectedSkill.relatedProjectIds.length > 0 && (
            <div className="pt-2 border-t border-outline-variant/35 flex flex-col gap-1.5">
              <span className="font-label text-[11px] uppercase tracking-wider text-on-surface-variant">
                Related Projects
              </span>
              <div className="flex flex-wrap gap-1.5">
                {selectedSkill.relatedProjectIds.map((pid) => {
                  const proj = PROJECTS.find((p) => p.id === pid);
                  if (!proj) return null;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => onNavigateToProject(pid)}
                      className="px-2.5 py-1 rounded-full bg-primary-container/70 border border-champagne-gold/40 text-xs font-label font-bold text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
                    >
                      {proj.title}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      )}

      {/* MOBILE DRAWER MENU (includes Quick Controls + 6 Islands) */}
      {mobileMenuOpen && (
        <nav
          aria-label="Island Locations"
          className="lg:hidden fixed inset-x-4 top-20 z-30 aether-hud-surface rounded-lg border border-champagne-gold/45 p-4 flex flex-col gap-2 shadow-xl max-h-[76vh] overflow-y-auto"
        >
          <div className="grid grid-cols-3 gap-1.5 pb-2 border-b border-outline-variant/35">
            <button
              type="button"
              onClick={() => {
                toggleTour();
                setMobileMenuOpen(false);
              }}
              className={`px-2 py-2 rounded-xl border font-label text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                tourActive
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container border-outline-variant/50 text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-sm" aria-hidden="true">
                {tourActive ? 'stop_circle' : 'play_circle'}
              </span>
              <span>{tourActive ? 'Stop' : 'Tour'}</span>
            </button>
            <button
              type="button"
              onClick={toggleAudio}
              className={`px-2 py-2 rounded-xl border font-label text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                audioEnabled
                  ? 'bg-primary-container border-primary text-primary'
                  : 'bg-surface-container border-outline-variant/50 text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-sm" aria-hidden="true">
                {audioEnabled ? 'volume_up' : 'volume_off'}
              </span>
              <span>{audioEnabled ? 'On' : 'Sound'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenCommandPalette();
              }}
              className="px-2 py-2 rounded-xl border bg-surface-container border-outline-variant/50 text-on-surface font-label text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm text-primary" aria-hidden="true">
                search
              </span>
              <span>Jump</span>
            </button>
          </div>
          {activeIslandId && (
            <button
              type="button"
              onClick={() => {
                selectIsland(null, false);
                setMobileMenuOpen(false);
              }}
              className="w-full py-2 px-3 rounded-xl bg-primary-container/70 border border-champagne-gold/40 font-label text-xs font-bold text-primary inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm" aria-hidden="true">
                public
              </span>
              <span>Return to Sky Overview</span>
            </button>
          )}
          {ISLANDS.map((isl) => (
            <button
              key={isl.id}
              type="button"
              onClick={() => {
                selectIsland(isl.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full p-2.5 rounded-xl flex items-center justify-between text-left transition-colors cursor-pointer ${
                activeIslandId === isl.id
                  ? 'bg-primary text-on-primary'
                  : 'hover:bg-primary-container/60 text-on-surface'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-lg" aria-hidden="true">
                  {isl.icon}
                </span>
                <span className="font-body text-sm font-bold">{isl.name}</span>
              </div>
              <span className="font-label text-xs opacity-75 tabular-nums">
                {isl.number}
              </span>
            </button>
          ))}
        </nav>
      )}

      {/* ACTIVE ISLAND INFORMATION DRAWER */}
      {activeIsland && !tourActive && (
        <aside
          aria-label={`${activeIsland.name} Details`}
          className="fixed z-30 bottom-20 left-4 right-4 sm:left-auto sm:right-6 sm:top-20 sm:bottom-24 sm:w-[440px] aether-hud-surface rounded-lg border border-champagne-gold/45 flex flex-col overflow-hidden pointer-events-auto"
        >
          <header className="p-5 border-b border-outline-variant/40 flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2 text-xs font-label text-on-surface-variant">
                <span className="font-bold text-primary tabular-nums">
                  Location {activeIsland.number}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeIsland.subtitle}</span>
              </div>
              <h2 className="font-headline text-3xl font-semibold text-on-surface">
                {activeIsland.name}
              </h2>
            </div>
            <button
              type="button"
              aria-label="Close island panel"
              onClick={() => selectIsland(null, false)}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container text-on-surface hover:bg-primary-container transition-colors shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg" aria-hidden="true">
                close
              </span>
            </button>
          </header>

          <div className="p-5 overflow-y-auto aether-scroll flex-1 max-h-[55vh] sm:max-h-none">
            <p className="font-body text-sm text-on-surface-variant mb-4 pb-4 border-b border-outline-variant/30 text-pretty">
              {activeIsland.summary}
            </p>
            <IslandPanelContent
              islandId={activeIsland.id}
              onNavigate={(id) => selectIsland(id)}
              onOpenFullGallery={() => onNavigateView('gallery')}
              onOpenFullContact={() => onNavigateView('contact')}
              onOpenResume={onOpenResume}
              onOpenProjectInGallery={onNavigateToProject}
              selectedSkillIdx={selectedSkillIdx}
              onSelectSkill={handleSelectSkill}
              onNotify={onNotify}
              reducedMotion={reducedMotion}
            />
          </div>

          <footer className="px-5 py-3 border-t border-outline-variant/40 bg-surface-container-low flex items-center justify-between gap-2">
            {(() => {
              const idx = ISLANDS.findIndex((i) => i.id === activeIsland.id);
              const prevIsl = ISLANDS[(idx - 1 + ISLANDS.length) % ISLANDS.length];
              const nextIsl = ISLANDS[(idx + 1) % ISLANDS.length];
              return (
                <>
                  <button
                    type="button"
                    onClick={() => selectIsland(prevIsl.id)}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-on-surface-variant hover:text-primary hover:bg-primary-container/50 transition-colors font-label text-xs cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm" aria-hidden="true">
                      arrow_back
                    </span>
                    <span>{prevIsl.shortName}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectIsland(nextIsl.id)}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-primary hover:bg-primary-container/60 transition-colors font-label text-xs font-bold cursor-pointer"
                  >
                    <span>{nextIsl.shortName}</span>
                    <span className="material-symbols-outlined text-sm" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                </>
              );
            })()}
          </footer>
        </aside>
      )}

      {/* ARCHIPELAGO MINI-MAP & COMPASS (Desktop bottom-left) */}
      <div className="hidden lg:flex fixed bottom-5 left-5 z-20 flex-col items-center gap-1.5 pointer-events-auto">
        <div
          aria-label="Archipelago Mini-Map"
          className="relative w-32 h-28 rounded-lg aether-hud-surface border border-champagne-gold/45 p-2 overflow-hidden"
        >
          <div className="absolute top-1.5 right-2 flex flex-col items-center">
            <div
              ref={compassNeedleRef}
              className="w-4 h-4 flex items-center justify-center will-change-transform"
            >
              <span className="text-[10px] font-bold text-primary leading-none">
                ▲
              </span>
            </div>
            <span className="font-mono text-[8px] text-on-surface-variant leading-none">
              N
            </span>
          </div>

          {ISLANDS.map((isl) => {
            const leftPct = ((isl.position[0] + 18) / 36) * 100;
            const topPct = ((isl.position[2] + 9) / 23) * 100;
            const isCurrent =
              activeIslandId === isl.id || (tourActive && tourStopId === isl.id);
            return (
              <button
                key={isl.id}
                type="button"
                title={`Fly to ${isl.name}`}
                aria-label={`Fly to ${isl.name}`}
                onClick={() => selectIsland(isl.id)}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all cursor-pointer ${
                  isCurrent
                    ? 'w-3.5 h-3.5 bg-primary ring-2 ring-champagne-gold/60'
                    : 'w-2.5 h-2.5 bg-champagne-gold/75 hover:bg-primary hover:scale-125'
                }`}
              />
            );
          })}
          <span className="absolute bottom-1 left-2 font-mono text-[9px] uppercase tracking-wider text-on-surface-variant">
            Map
          </span>
        </div>
      </div>

      {/* CINEMATIC AUTO-TOUR OVERLAY */}
      {tourActive && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-30 w-[92vw] max-w-lg aether-hud-surface rounded-lg border border-champagne-gold/55 p-4 flex flex-col gap-2 pointer-events-auto">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="font-label text-xs font-bold uppercase tracking-wider text-primary tabular-nums">
                Auto-Tour · {tourIsland.number} / 06
              </span>
            </div>
            <button
              type="button"
              onClick={() => setTourActive(false)}
              className="font-label text-xs font-bold text-on-surface-variant hover:text-primary cursor-pointer"
            >
              Exit Tour
            </button>
          </div>
          <h3 className="font-headline text-2xl font-semibold text-on-surface leading-tight">
            {tourIsland.name}
          </h3>
          <p className="font-body text-xs text-on-surface-variant line-clamp-2">
            {tourIsland.summary}
          </p>
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="font-label text-[11px] text-on-surface-variant">
              {tourIsland.subtitle}
            </span>
            <button
              type="button"
              onClick={() => selectIsland(tourIsland.id)}
              className="px-3.5 py-1.5 rounded-full bg-primary text-on-primary font-label text-xs font-bold hover:bg-on-primary-container transition-colors cursor-pointer"
            >
              Inspect Island
            </button>
          </div>
        </div>
      )}

      {/* COLLAPSIBLE BOTTOM ISLAND WAYPOINT DOCK */}
      <nav
        aria-label="World Island Navigation"
        className="relative z-20 w-full p-4 sm:p-5 flex flex-col items-center justify-center gap-2 pointer-events-none"
      >
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="hidden lg:inline-flex pointer-events-auto aether-hud-surface items-center gap-1 px-3 py-1 rounded-full border border-champagne-gold/35 font-label text-xs text-on-surface-variant hover:text-primary cursor-pointer"
        >
          <span className="material-symbols-outlined text-sm" aria-hidden="true">
            {dockCollapsed ? 'keyboard_arrow_up' : 'keyboard_arrow_down'}
          </span>
          <span>{dockCollapsed ? 'Show Islands' : 'Hide Controls'}</span>
        </button>

        {!dockCollapsed && (
          <div className="aether-hud-surface pointer-events-auto hidden lg:flex items-center gap-1 p-1.5 rounded-full border border-champagne-gold/35">
            {ISLANDS.map((isl) => {
              const isActive = activeIslandId === isl.id;
              return (
                <button
                  key={isl.id}
                  aria-pressed={isActive}
                  type="button"
                  onClick={() => selectIsland(isActive ? null : isl.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface hover:bg-primary-container/70'
                  }`}
                >
                  <span className="material-symbols-outlined text-base" aria-hidden="true">
                    {isl.icon}
                  </span>
                  <span className="font-label text-xs font-bold">
                    {isl.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {!activeIsland && !tourActive && (
          <div className="lg:hidden pointer-events-auto w-full max-w-full overflow-x-auto no-scrollbar px-1">
            <div className="inline-flex items-center gap-1.5 aether-hud-surface p-1.5 rounded-full border border-champagne-gold/40">
              {ISLANDS.map((isl) => (
                <button
                  key={isl.id}
                  type="button"
                  onClick={() => selectIsland(isl.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-on-surface hover:bg-primary-container/70 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm text-primary" aria-hidden="true">
                    {isl.icon}
                  </span>
                  <span className="font-label text-xs font-bold">
                    {isl.shortName}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </nav>
    </div>
  );
}
