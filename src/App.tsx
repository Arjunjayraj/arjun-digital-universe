import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import type { AppView, IslandId, TimeOfDay } from './data/portfolioData';
import { navigateHash, parseHash } from './utils/hashRouter';
import { aetherAudio } from './audio/aetherAudio';
import { SanctuaryHomeView } from './views/SanctuaryHomeView';
import { World3DView } from './views/World3DView';
import { ProjectGalleryView } from './views/ProjectGalleryView';
import { ContactPortalView } from './views/ContactPortalView';
import { CommandPalette } from './components/CommandPalette';
import { ResumeModal } from './components/ResumeModal';
import { AetherGuideWidget } from './components/AetherGuideWidget';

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

  const handleNavigateView = useCallback((view: AppView, projectTitle?: string) => {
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
  }, [worldInitialIsland]);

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
            </motion.div>
          ) : activeView === 'gallery' ? (
            <motion.div
              key="view-gallery"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <ProjectGalleryView
                onBack={() => handleNavigateView('sanctuary')}
                onDiscussProject={(title) => handleNavigateView('contact', title)}
                initialProjectId={galleryProjectId}
                onSelectProject={handleGalleryProjectChange}
              />
            </motion.div>
          ) : activeView === 'contact' ? (
            <motion.div
              key="view-contact"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <ContactPortalView
                onBack={() => handleNavigateView('sanctuary')}
                initialSubject={contactInitialSubject}
                onNotify={notify}
              />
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
                onNavigateView={handleNavigateView}
                onOpenCommandPalette={() => setPaletteOpen(true)}
                onOpenResume={() => setResumeOpen(true)}
                onOpenProject={handleOpenProject}
                onNotify={notify}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Global Overlays */}
        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          onNavigateView={(view) => handleNavigateView(view)}
          onEnterWorld={handleEnterWorld}
          onOpenProject={handleOpenProject}
          onOpenResume={() => setResumeOpen(true)}
          onNotify={notify}
        />

        <ResumeModal
          open={resumeOpen}
          onClose={() => setResumeOpen(false)}
          onNotify={notify}
        />

        <AetherGuideWidget
          activeView={activeView}
          onEnterWorld={handleEnterWorld}
          onNavigateView={(view) => handleNavigateView(view)}
          onOpenProject={handleOpenProject}
          onOpenResume={() => setResumeOpen(true)}
        />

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
