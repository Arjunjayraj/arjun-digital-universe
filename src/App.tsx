import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import type { AppView, IslandId, TimeOfDay } from './data/portfolioData';
import { navigateHash, parseHash } from './utils/hashRouter';
import { aetherAudio } from './audio/aetherAudio';
import { SanctuaryHomeView } from './views/SanctuaryHomeView';

// Route-level code splitting: keeps Three.js & secondary screens out of the initial Home bundle
const loadWorld3D = () => import('./views/World3DView');
let worldPreloadPromise: Promise<unknown> | null = null;
const preloadWorld3D = () => {
  if (!worldPreloadPromise) {
    worldPreloadPromise = loadWorld3D().catch(() => {
      worldPreloadPromise = null;
    });
  }
};

const World3DView = lazy(() =>
  loadWorld3D().then((m) => ({ default: m.World3DView }))
);
const ProjectGalleryView = lazy(() =>
  import('./views/ProjectGalleryView').then((m) => ({ default: m.ProjectGalleryView }))
);
const ContactPortalView = lazy(() =>
  import('./views/ContactPortalView').then((m) => ({ default: m.ContactPortalView }))
);
const CommandPalette = lazy(() =>
  import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette }))
);
const ResumeModal = lazy(() =>
  import('./components/ResumeModal').then((m) => ({ default: m.ResumeModal }))
);
const AetherGuideWidget = lazy(() =>
  import('./components/AetherGuideWidget').then((m) => ({
    default: m.AetherGuideWidget,
  }))
);

function ViewLoadingFallback({ label }: { label: string }) {
  return (
    <div className="min-h-screen w-full bg-surface flex flex-col items-center justify-center gap-4">
      <div className="w-10 h-10 rounded-full border-2 border-champagne-gold/30 border-t-primary animate-spin" />
      <span className="font-label text-xs uppercase tracking-widest text-primary">
        {label}
      </span>
    </div>
  );
}

export default function App() {
  const initialRoute = parseHash(
    typeof window !== 'undefined' ? window.location.hash : ''
  );
  const [activeView, setActiveView] = useState<AppView>(initialRoute.view);
  const [worldInitialIsland, setWorldInitialIsland] = useState<IslandId | null>(
    initialRoute.island
  );
  const [worldInitialSky, setWorldInitialSky] = useState<TimeOfDay>('day');
  const [galleryProjectId, setGalleryProjectId] = useState<string | null>(
    initialRoute.projectId
  );
  const [contactInitialSubject, setContactInitialSubject] = useState('');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      aetherAudio.dispose();
    };
  }, []);

  // Silently preload the 3D World bundle during browser idle time after Home mounts
  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(() => preloadWorld3D(), {
        timeout: 1800,
      });
      return () => win.cancelIdleCallback?.(idleId);
    }
    const tid = window.setTimeout(() => preloadWorld3D(), 1200);
    return () => window.clearTimeout(tid);
  }, []);

  // Listen to browser Back / Forward hash changes
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHash(window.location.hash);
      setActiveView(parsed.view);
      setWorldInitialIsland(parsed.island);
      setGalleryProjectId(parsed.projectId);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Global ⌘K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
        ev.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeView]);

  const handleEnterWorld = useCallback(
    (initialIsland: IslandId | null = null, initialSky?: TimeOfDay) => {
      setWorldInitialIsland(initialIsland);
      if (initialSky) setWorldInitialSky(initialSky);
      setActiveView('world');
      navigateHash({ view: 'world', island: initialIsland, projectId: null });
    },
    []
  );

  const handleNavigateView = useCallback(
    (view: AppView, projectTitle?: string) => {
      if (view === 'contact' && projectTitle) {
        setContactInitialSubject(projectTitle);
      } else if (view !== 'contact') {
        setContactInitialSubject('');
      }
      if (view === 'gallery') {
        setGalleryProjectId(null);
        navigateHash({ view: 'gallery', island: null, projectId: null });
      } else if (view === 'world') {
        navigateHash({ view: 'world', island: worldInitialIsland, projectId: null });
      } else {
        navigateHash({ view, island: null, projectId: null });
      }
      setActiveView(view);
    },
    [worldInitialIsland]
  );

  const handleOpenProject = useCallback((projectId: string) => {
    setGalleryProjectId(projectId);
    setActiveView('gallery');
    navigateHash({ view: 'gallery', island: null, projectId });
  }, []);

  const handleWorldIslandChange = useCallback((id: IslandId | null) => {
    setWorldInitialIsland(id);
    navigateHash({ view: 'world', island: id, projectId: null });
  }, []);

  const handleGalleryProjectChange = useCallback((projectId: string) => {
    setGalleryProjectId(projectId);
    navigateHash({ view: 'gallery', island: null, projectId });
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen w-full">
        <AnimatePresence mode="wait">
          {activeView === 'world' ? (
            <motion.div
              key="view-world"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <Suspense fallback={<ViewLoadingFallback label="Awakening 3D Sanctuary..." />}>
                <World3DView
                  initialIsland={worldInitialIsland}
                  initialTimeOfDay={worldInitialSky}
                  onExitWorld={() => handleNavigateView('sanctuary')}
                  onNavigateView={(view) => handleNavigateView(view)}
                  onOpenCommandPalette={() => setPaletteOpen(true)}
                  onOpenResume={() => setResumeOpen(true)}
                  onNavigateToProject={handleOpenProject}
                  onIslandChange={handleWorldIslandChange}
                  onNotify={notify}
                />
              </Suspense>
            </motion.div>
          ) : activeView === 'gallery' ? (
            <motion.div
              key="view-gallery"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <Suspense fallback={<ViewLoadingFallback label="Opening Project Gallery..." />}>
                <ProjectGalleryView
                  onBack={() => handleNavigateView('sanctuary')}
                  onDiscussProject={(title) => handleNavigateView('contact', title)}
                  initialProjectId={galleryProjectId}
                  onSelectProject={handleGalleryProjectChange}
                />
              </Suspense>
            </motion.div>
          ) : activeView === 'contact' ? (
            <motion.div
              key="view-contact"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <Suspense fallback={<ViewLoadingFallback label="Opening Contact Portal..." />}>
                <ContactPortalView
                  onBack={() => handleNavigateView('sanctuary')}
                  initialSubject={contactInitialSubject}
                  onNotify={notify}
                />
              </Suspense>
            </motion.div>
          ) : (
            <motion.div
              key="view-sanctuary"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <SanctuaryHomeView
                onEnterWorld={handleEnterWorld}
                onPreloadWorld={preloadWorld3D}
                onNavigateView={handleNavigateView}
                onOpenCommandPalette={() => setPaletteOpen(true)}
                onOpenResume={() => setResumeOpen(true)}
                onOpenProject={handleOpenProject}
                onNotify={notify}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Lazy Global Overlays: only fetch when opened */}
        {paletteOpen && (
          <Suspense fallback={null}>
            <CommandPalette
              open={paletteOpen}
              onClose={() => setPaletteOpen(false)}
              onNavigateView={(view) => handleNavigateView(view)}
              onEnterWorld={handleEnterWorld}
              onOpenProject={handleOpenProject}
              onOpenResume={() => setResumeOpen(true)}
              onNotify={notify}
            />
          </Suspense>
        )}

        {resumeOpen && (
          <Suspense fallback={null}>
            <ResumeModal
              open={resumeOpen}
              onClose={() => setResumeOpen(false)}
              onNotify={notify}
            />
          </Suspense>
        )}

        <Suspense fallback={null}>
          <AetherGuideWidget
            activeView={activeView}
            hideOnMobile={activeView === 'world' && Boolean(worldInitialIsland)}
            onEnterWorld={handleEnterWorld}
            onNavigateView={(view) => handleNavigateView(view)}
            onOpenProject={handleOpenProject}
            onOpenResume={() => setResumeOpen(true)}
          />
        </Suspense>

        {/* Auto-dismiss Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="no-print fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-on-surface text-surface font-label text-xs font-bold shadow-xl whitespace-nowrap"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
