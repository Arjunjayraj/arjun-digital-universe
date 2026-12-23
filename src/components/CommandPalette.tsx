import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ISLANDS,
  PROJECTS,
  SOCIAL_LINKS,
  type AppView,
  type IslandId,
} from '../data/portfolioData';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigateView: (view: AppView) => void;
  onEnterWorld: (island: IslandId | null) => void;
  onOpenProject: (projectId: string) => void;
  onOpenResume: () => void;
  onNotify?: (msg: string) => void;
}

interface CommandItem {
  id: string;
  group: 'Views' | 'Islands' | 'Projects' | 'Actions';
  label: string;
  subtitle: string;
  icon: string;
  keywords: string;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onNavigateView,
  onEnterWorld,
  onOpenProject,
  onOpenResume,
  onNotify,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo<CommandItem[]>(() => {
    const viewItems: CommandItem[] = [
      {
        id: 'view-sanctuary',
        group: 'Views',
        label: 'Sanctuary Home',
        subtitle: 'Editorial overview & six sanctuary panels',
        icon: 'home',
        keywords: 'home landing overview',
        run: () => onNavigateView('sanctuary'),
      },
      {
        id: 'view-world',
        group: 'Views',
        label: '3D Floating World',
        subtitle: 'Explore the interactive archipelago sky',
        icon: 'public',
        keywords: '3d world islands threejs sky',
        run: () => onEnterWorld(null),
      },
      {
        id: 'view-gallery',
        group: 'Views',
        label: 'The Project Gallery',
        subtitle: 'Browse all builds with live 3D artifacts',
        icon: 'museum',
        keywords: 'projects gallery portfolio work',
        run: () => onNavigateView('gallery'),
      },
      {
        id: 'view-contact',
        group: 'Views',
        label: 'The Contact Portal',
        subtitle: 'Send an inquiry or view direct channels',
        icon: 'mail',
        keywords: 'contact email phone hire collaborate',
        run: () => onNavigateView('contact'),
      },
    ];

    const islandItems: CommandItem[] = ISLANDS.map((isl) => ({
      id: `island-${isl.id}`,
      group: 'Islands',
      label: `${isl.number} · ${isl.name}`,
      subtitle: isl.subtitle,
      icon: isl.icon,
      keywords: `island fly ${isl.name} ${isl.subtitle}`,
      run: () => onEnterWorld(isl.id),
    }));

    const projectItems: CommandItem[] = PROJECTS.map((proj) => ({
      id: `proj-${proj.id}`,
      group: 'Projects',
      label: proj.title,
      subtitle: `${proj.status} · ${proj.stack.slice(0, 3).join(', ')}`,
      icon: 'deployed_code',
      keywords: `${proj.title} ${proj.category} ${proj.stack.join(' ')}`,
      run: () => onOpenProject(proj.id),
    }));

    const actionItems: CommandItem[] = [
      {
        id: 'act-resume',
        group: 'Actions',
        label: 'View & Print Resume / CV',
        subtitle: 'Interactive printable curriculum vitae',
        icon: 'description',
        keywords: 'cv resume pdf download print',
        run: () => onOpenResume(),
      },
      {
        id: 'act-copy-email',
        group: 'Actions',
        label: 'Copy Email Address',
        subtitle: SOCIAL_LINKS.email,
        icon: 'content_copy',
        keywords: 'copy email gmail arjunarkmma',
        run: () => {
          navigator.clipboard
            ?.writeText(SOCIAL_LINKS.email)
            .then(() => onNotify?.('Copied arjunarkmma@gmail.com'))
            .catch(() => onNotify?.('Could not copy email'));
        },
      },
      {
        id: 'act-github',
        group: 'Actions',
        label: 'Open GitHub Profile',
        subtitle: 'github.com/Arjunjayraj',
        icon: 'code',
        keywords: 'github code repos source',
        run: () => window.open(SOCIAL_LINKS.github, '_blank', 'noopener,noreferrer'),
      },
      {
        id: 'act-linkedin',
        group: 'Actions',
        label: 'Open LinkedIn Profile',
        subtitle: 'in/arjun-jayraj-cloud',
        icon: 'person',
        keywords: 'linkedin connect network',
        run: () => window.open(SOCIAL_LINKS.linkedin, '_blank', 'noopener,noreferrer'),
      },
    ];

    return [...viewItems, ...islandItems, ...projectItems, ...actionItems];
  }, [onNavigateView, onEnterWorld, onOpenProject, onOpenResume, onNotify]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        it.subtitle.toLowerCase().includes(q) ||
        it.keywords.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        onClose();
      } else if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        setActiveIndex((i) =>
          filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
        );
      } else if (ev.key === 'Enter' && filtered[activeIndex]) {
        ev.preventDefault();
        filtered[activeIndex].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, activeIndex, onClose]);

  if (!open) return null;

  const groups: CommandItem['group'][] = ['Views', 'Islands', 'Projects', 'Actions'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick Jump Command Palette"
      onClick={onClose}
      className="no-print fixed inset-0 z-50 bg-on-surface/35 backdrop-blur-sm flex items-start justify-center pt-[12vh] p-4"
    >
      <div
        onClick={(ev) => ev.stopPropagation()}
        className="w-full max-w-xl aether-glass-strong rounded-lg border border-champagne-gold/55 overflow-hidden shadow-2xl flex flex-col max-h-[72vh]"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-outline-variant/40 bg-surface-container-low/90">
          <span className="material-symbols-outlined text-primary text-xl" aria-hidden="true">
            search
          </span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(ev) => setQuery(ev.target.value)}
            placeholder="Jump to an island, project, CV, or action..."
            className="flex-1 bg-transparent font-body text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
          />
          <kbd className="font-mono text-[10px] px-2 py-0.5 rounded bg-surface-container border border-outline-variant/60 text-on-surface-variant">
            ESC
          </kbd>
        </div>

        <div className="overflow-y-auto aether-scroll p-2 flex-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center font-body text-sm text-on-surface-variant">
              No results found for “{query}”.
            </div>
          ) : (
            groups.map((grp) => {
              const groupItems = filtered.filter((it) => it.group === grp);
              if (groupItems.length === 0) return null;
              return (
                <div key={grp} className="mb-2">
                  <div className="px-3 py-1 font-label text-[10px] font-bold uppercase tracking-widest text-primary">
                    {grp}
                  </div>
                  {groupItems.map((item) => {
                    const globalIdx = filtered.indexOf(item);
                    const isFocused = globalIdx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(globalIdx)}
                        onClick={() => {
                          item.run();
                          onClose();
                        }}
                        className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                          isFocused
                            ? 'bg-primary text-on-primary'
                            : 'text-on-surface hover:bg-primary-container/60'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`material-symbols-outlined text-lg shrink-0 ${
                              isFocused ? 'text-on-primary' : 'text-primary'
                            }`}
                            aria-hidden="true"
                          >
                            {item.icon}
                          </span>
                          <div className="flex flex-col min-w-0">
                            <span className="font-body text-sm font-bold truncate">
                              {item.label}
                            </span>
                            <span
                              className={`font-label text-xs truncate ${
                                isFocused
                                  ? 'text-on-primary/80'
                                  : 'text-on-surface-variant'
                              }`}
                            >
                              {item.subtitle}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`material-symbols-outlined text-base shrink-0 ${
                            isFocused ? 'text-on-primary' : 'text-on-surface-variant/60'
                          }`}
                          aria-hidden="true"
                        >
                          arrow_forward
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-outline-variant/35 bg-surface-container-low/80 flex items-center justify-between text-[11px] font-label text-on-surface-variant">
          <span>↑↓ Navigate · Enter to jump</span>
          <span>Aether Quick Jump</span>
        </div>
      </div>
    </div>
  );
}
