import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { PROJECTS, type ProjectItem } from '../data/portfolioData';
import { ProjectModelViewer } from '../components/ProjectModelViewer';

interface ProjectGalleryViewProps {
  onBack: () => void;
  onDiscussProject: (projectTitle: string) => void;
  initialProjectId?: string | null;
  onSelectProject?: (projectId: string) => void;
}

type FilterOption = 'All' | 'Featured' | 'Cloud & AI' | 'Web & UI/UX';

const STATUS_STYLE: Record<ProjectItem['status'], string> = {
  Live: 'bg-secondary-container text-on-secondary-container border-sage-green',
  Hackathon: 'bg-dusty-blush/80 text-on-surface border-champagne-gold/40',
  'Open Source': 'bg-powder-blue/80 text-on-surface border-outline-variant/40',
  Architecture: 'bg-soft-lavender/75 text-on-surface border-outline-variant/40',
};

export function ProjectGalleryView({
  onBack,
  onDiscussProject,
  initialProjectId = null,
  onSelectProject,
}: ProjectGalleryViewProps) {
  const [activeFilter, setActiveFilter] = useState<FilterOption>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProject, setSelectedProject] = useState<ProjectItem>(() => {
    if (initialProjectId) {
      const found = PROJECTS.find((p) => p.id === initialProjectId);
      if (found) return found;
    }
    return PROJECTS[0];
  });

  useEffect(() => {
    if (initialProjectId) {
      const found = PROJECTS.find((p) => p.id === initialProjectId);
      if (found) setSelectedProject(found);
    }
  }, [initialProjectId]);

  const filters: FilterOption[] = ['All', 'Featured', 'Cloud & AI', 'Web & UI/UX'];

  const visibleProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PROJECTS.filter((p) => {
      const matchesFilter =
        activeFilter === 'All'
          ? true
          : activeFilter === 'Featured'
          ? p.featured
          : p.filterGroup === activeFilter;
      if (!matchesFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.stack.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [activeFilter, searchQuery]);

  const handleSelect = (proj: ProjectItem) => {
    setSelectedProject(proj);
    onSelectProject?.(proj.id);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      document
        .getElementById('project-inspector')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen w-full sky-backdrop flex flex-col">
      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-20 aether-glass border-b border-champagne-gold/30 px-4 sm:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="w-9 h-9 rounded-full bg-surface-container-low border border-champagne-gold/40 flex items-center justify-center text-on-surface hover:bg-primary-container transition-colors cursor-pointer shrink-0"
              aria-label="Back to Sanctuary"
            >
              <span className="material-symbols-outlined text-lg text-primary" aria-hidden="true">
                arrow_back
              </span>
            </button>
            <span className="material-symbols-outlined text-primary text-2xl" aria-hidden="true">
              museum
            </span>
            <div className="flex flex-col">
              <h1 className="font-headline text-2xl font-semibold text-on-surface leading-tight">
                The Project Gallery
              </h1>
              <span className="font-label text-xs text-on-surface-variant">
                {PROJECTS.length} curated builds & architectures · Arjun Jayraj
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <span
                className="material-symbols-outlined text-base text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(ev) => setSearchQuery(ev.target.value)}
                placeholder="Search stack or project..."
                aria-label="Search projects"
                className="pl-9 pr-3 py-2 sm:py-1.5 w-full sm:w-56 rounded-full bg-surface-container-low/90 border border-outline-variant/60 font-body text-[16px] sm:text-xs text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {filters.map((f) => {
                const isActive = activeFilter === f;
                return (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveFilter(f)}
                    className={`px-3.5 py-1.5 rounded-full font-label text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface-container-low/80 text-on-surface border-outline-variant/60 hover:bg-primary-container'
                    }`}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content: Gallery Grid + Live 3D Artifact Inspector */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Project Cards Grid (7 cols) */}
        <section
          aria-label="Project Collection"
          className="order-2 lg:order-1 lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch"
        >
          {visibleProjects.length === 0 ? (
            <div className="sm:col-span-2 p-10 rounded-lg aether-glass border border-champagne-gold/35 flex flex-col items-center justify-center gap-3 text-center">
              <span className="material-symbols-outlined text-3xl text-champagne-gold">
                travel_explore
              </span>
              <h2 className="font-headline text-2xl font-semibold text-on-surface">
                No matching projects
              </h2>
              <p className="font-body text-sm text-on-surface-variant">
                Try clearing your search query or switching category filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveFilter('All');
                  setSearchQuery('');
                }}
                className="px-4 py-1.5 rounded-full bg-primary text-on-primary font-label text-xs font-bold cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            visibleProjects.map((proj, idx) => {
              const isSelected = selectedProject.id === proj.id;
              return (
                <motion.button
                  key={proj.id}
                  type="button"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: Math.min(idx * 0.04, 0.24) }}
                  onClick={() => handleSelect(proj)}
                  className={`h-full text-left p-6 rounded-md aether-glass border transition-colors flex flex-col justify-between gap-4 cursor-pointer ${
                    isSelected
                      ? 'border-primary ring-2 ring-primary/35'
                      : 'border-champagne-gold/35 hover:border-primary'
                  }`}
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-label text-primary truncate">
                        {proj.category}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-label font-bold border whitespace-nowrap shrink-0 ${
                          STATUS_STYLE[proj.status]
                        }`}
                      >
                        {proj.status}
                      </span>
                    </div>
                    <h2 className="font-headline text-2xl font-semibold text-on-surface">
                      {proj.title}
                    </h2>
                    <p className="font-body text-sm text-on-surface-variant text-pretty">
                      {proj.description}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-outline-variant/30 flex flex-wrap gap-1.5">
                    {proj.stack.slice(0, 4).map((tech) => (
                      <span
                        key={tech}
                        className="px-2 py-0.5 rounded-full bg-surface-container/90 font-label text-[11px] text-on-surface-variant"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </motion.button>
              );
            })
          )}
        </section>

        {/* Right: Live 3D Artifact Inspector (5 cols) — shown first on mobile */}
        <motion.aside
          id="project-inspector"
          key={selectedProject.id}
          initial={{ opacity: 0.5, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          aria-label="Selected Project Inspector"
          className="order-1 lg:order-2 lg:col-span-5 lg:sticky lg:top-24 aether-glass rounded-lg border border-champagne-gold/45 p-5 sm:p-6 flex flex-col gap-4 scroll-mt-24"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-1">
              <span className="font-label text-xs text-primary uppercase tracking-wider">
                {selectedProject.category}
              </span>
              <h2 className="font-headline text-[28px] leading-tight font-semibold text-on-surface">
                {selectedProject.title}
              </h2>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-label font-bold border whitespace-nowrap shrink-0 ${
                STATUS_STYLE[selectedProject.status]
              }`}
            >
              {selectedProject.status}
            </span>
          </div>

          <ProjectModelViewer project={selectedProject} />

          <div className="flex flex-col gap-1">
            <h3 className="font-title text-base font-bold text-on-surface">
              Architecture & Craft
            </h3>
            <p className="font-body text-sm text-on-surface-variant text-pretty">
              {selectedProject.architecture}
            </p>
          </div>

          <ul className="flex flex-col gap-1.5">
            {selectedProject.highlights.map((hl) => (
              <li
                key={hl}
                className="flex items-start gap-2 font-body text-sm text-on-surface-variant"
              >
                <span className="material-symbols-outlined text-primary text-base shrink-0" aria-hidden="true">
                  auto_awesome
                </span>
                <span>{hl}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {selectedProject.stack.map((tech) => (
              <span
                key={tech}
                className="px-2.5 py-0.5 rounded-full bg-primary-container/65 border border-champagne-gold/35 font-label text-xs font-bold text-on-primary-container"
              >
                {tech}
              </span>
            ))}
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {selectedProject.liveUrl && (
                <a
                  href={selectedProject.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-4 rounded-full bg-primary text-on-primary font-label text-xs font-bold hover:bg-on-primary-container transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-base" aria-hidden="true">
                    open_in_new
                  </span>
                  <span>Visit Live</span>
                </a>
              )}
              {selectedProject.repoUrl && (
                <a
                  href={selectedProject.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`py-2.5 px-4 rounded-full font-label text-xs font-bold transition-colors inline-flex items-center justify-center gap-1.5 ${
                    selectedProject.liveUrl
                      ? 'bg-surface-container-low border border-champagne-gold/55 text-on-surface hover:bg-primary-container'
                      : 'sm:col-span-2 bg-primary text-on-primary hover:bg-on-primary-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-base" aria-hidden="true">
                    code
                  </span>
                  <span>Source on GitHub</span>
                </a>
              )}
            </div>

            <button
              type="button"
              onClick={() => onDiscussProject(selectedProject.title)}
              className={`w-full py-2.5 rounded-full font-label text-sm font-bold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                selectedProject.liveUrl || selectedProject.repoUrl
                  ? 'bg-surface-container-low border border-champagne-gold/50 text-on-surface hover:bg-primary-container'
                  : 'bg-primary text-on-primary hover:bg-on-primary-container'
              }`}
            >
              <span className="material-symbols-outlined text-base" aria-hidden="true">
                send
              </span>
              <span>Discuss Similar Project</span>
            </button>
          </div>
        </motion.aside>
      </main>
    </div>
  );
}
