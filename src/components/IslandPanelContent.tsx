import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ACHIEVEMENTS,
  CREDENTIALS_AND_MILESTONES,
  EXPERTISE_BARS,
  PROJECTS,
  SKILLS_ORBIT,
  SOCIAL_LINKS,
  type IslandId,
  type ProjectItem,
} from '../data/portfolioData';
import { ProjectModelViewer } from './ProjectModelViewer';

interface IslandPanelContentProps {
  islandId: IslandId;
  onNavigate: (id: IslandId) => void;
  onOpenFullGallery: () => void;
  onOpenFullContact: () => void;
  onOpenResume: () => void;
  onOpenProjectInGallery: (projectId: string) => void;
  selectedSkillIdx?: number | null;
  onSelectSkill?: (idx: number | null) => void;
  onNotify?: (msg: string) => void;
  reducedMotion: boolean;
}

export function IslandPanelContent({
  islandId,
  onNavigate,
  onOpenFullGallery,
  onOpenFullContact,
  onOpenResume,
  onOpenProjectInGallery,
  selectedSkillIdx = null,
  onSelectSkill,
  onNotify,
  reducedMotion,
}: IslandPanelContentProps) {
  const [formSent, setFormSent] = useState(false);
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderMsg, setSenderMsg] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(
    null
  );

  useEffect(() => {
    setSelectedProject(null);
  }, [islandId]);

  const copyText = async (text: string, label: string, markEmail = false) => {
    try {
      await navigator.clipboard.writeText(text);
      if (markEmail) {
        setCopiedEmail(true);
        window.setTimeout(() => setCopiedEmail(false), 1800);
      }
      onNotify?.(`Copied ${label}`);
    } catch {
      onNotify?.(`Could not copy ${label}`);
    }
  };

  if (islandId === 'home') {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <p className="font-body text-base text-on-surface leading-relaxed text-pretty">
            Hello! I’m Arjun Jayraj—a BCA Cloud Computing student, Cloud & Web
            Developer, and Aspiring DevOps Engineer based in Bengaluru, India.
          </p>
          <p className="font-body text-sm text-on-surface-variant leading-relaxed text-pretty">
            Alongside building full-stack cloud and AI applications, I bring
            athlete-level discipline and composure as a two-time National &
            State MMA Champion and NCC C Certificate (Grade A) holder.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { val: '2025–28', label: 'BCA Cloud' },
            { val: '13+', label: 'GitHub Repos' },
            { val: '2× Nat.', label: 'MMA Champ' },
          ].map((m) => (
            <div
              key={m.label}
              className="p-3 rounded-md bg-surface-container-low border border-champagne-gold/30 text-center"
            >
              <div className="font-headline text-xl font-semibold text-primary tabular-nums">
                {m.val}
              </div>
              <div className="font-label text-[11px] text-on-surface-variant">
                {m.label}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="font-title text-base font-bold text-on-surface">
            What I Craft
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              {
                title: 'Web Development',
                desc: 'TypeScript, React, Next.js, and interactive Three.js experiences.',
              },
              {
                title: 'Cloud Solutions',
                desc: 'Scalable AWS, Azure & GCP hosting with reliable data pipelines.',
              },
              {
                title: 'UI / UX Design',
                desc: 'Intuitive, accessible interfaces with calm visual clarity.',
              },
              {
                title: 'DevOps',
                desc: 'Linux, Docker containers, Git workflows, and GitHub Actions.',
              },
            ].map((s) => (
              <div
                key={s.title}
                className="p-3 rounded-xl bg-surface-container/70 border border-outline-variant/50 flex flex-col gap-1"
              >
                <span className="font-title text-sm font-bold text-on-surface">
                  {s.title}
                </span>
                <span className="font-body text-xs text-on-surface-variant">
                  {s.desc}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onOpenResume}
            className="w-full py-2.5 rounded-full bg-primary text-on-primary font-label text-sm font-bold hover:bg-on-primary-container transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-base" aria-hidden="true">
              description
            </span>
            <span>View & Print CV</span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <a
              href={SOCIAL_LINKS.github}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 rounded-full bg-surface-container-low border border-champagne-gold/45 text-on-surface font-label text-xs font-bold hover:bg-primary-container transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <span className="material-symbols-outlined text-sm text-primary" aria-hidden="true">
                code
              </span>
              <span>GitHub</span>
            </a>
            <a
              href={SOCIAL_LINKS.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 rounded-full bg-surface-container-low border border-champagne-gold/45 text-on-surface font-label text-xs font-bold hover:bg-primary-container transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <span className="material-symbols-outlined text-sm text-primary" aria-hidden="true">
                person
              </span>
              <span>LinkedIn</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (islandId === 'garden') {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h3 className="font-title text-base font-bold text-on-surface">
            Orbiting Cloud & DevOps Crystals
          </h3>
          <p className="font-body text-xs text-on-surface-variant">
            Click any card below or click a crystal in the 3D scene to inspect it.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {SKILLS_ORBIT.map((sk, idx) => {
              const isSelected = selectedSkillIdx === idx;
              return (
                <button
                  key={sk.name}
                  type="button"
                  onClick={() => onSelectSkill?.(isSelected ? null : idx)}
                  className={`p-3 rounded-xl border flex flex-col gap-0.5 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-primary text-on-primary border-primary shadow-sm'
                      : 'bg-secondary-container/45 border-sage-green hover:border-primary'
                  }`}
                >
                  <span
                    className={`font-title text-sm font-bold ${
                      isSelected
                        ? 'text-on-primary'
                        : 'text-on-secondary-container'
                    }`}
                  >
                    {sk.name}
                  </span>
                  <span
                    className={`font-label text-xs ${
                      isSelected ? 'text-on-primary/80' : 'text-secondary'
                    }`}
                  >
                    {sk.category} · {sk.proficiency}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="font-title text-base font-bold text-on-surface">
            Core Proficiency
          </h3>
          <div className="flex flex-col gap-2.5">
            {EXPERTISE_BARS.map((bar) => (
              <div key={bar.label} className="flex flex-col gap-1">
                <div className="flex justify-between items-center">
                  <span className="font-body text-sm font-bold text-on-surface">
                    {bar.label}
                  </span>
                  <span className="font-label text-xs font-medium text-primary tabular-nums">
                    {bar.pct}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-surface-container-high overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${bar.pct}%` }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                    className="h-full rounded-full bg-primary"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (islandId === 'gallery') {
    if (selectedProject) {
      return (
        <div className="flex flex-col gap-4">
          <button
            type="button"
            onClick={() => setSelectedProject(null)}
            className="self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container border border-outline-variant/60 text-on-surface font-label text-xs hover:bg-primary-container transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm text-primary" aria-hidden="true">
              arrow_back
            </span>
            <span>All Gallery Projects</span>
          </button>

          <div className="p-4 rounded-md bg-powder-blue/45 border border-champagne-gold/45 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 text-xs text-primary font-label">
              <span className="uppercase tracking-wider">
                {selectedProject.category}
              </span>
              <span className="font-bold text-on-primary-container">
                · {selectedProject.status}
              </span>
            </div>
            <h3 className="font-headline text-2xl font-semibold text-on-surface">
              {selectedProject.title}
            </h3>
            <p className="font-body text-sm text-on-surface-variant text-pretty">
              {selectedProject.description}
            </p>
          </div>

          <ProjectModelViewer
            project={selectedProject}
            reducedMotion={reducedMotion}
            heightClass="h-44"
          />

          <div className="flex flex-col gap-1">
            <h4 className="font-title text-sm font-bold text-on-surface">
              Architecture & Craft
            </h4>
            <p className="font-body text-sm text-on-surface-variant text-pretty">
              {selectedProject.architecture}
            </p>
          </div>

          <div className="flex flex-col gap-1">
            <h4 className="font-title text-sm font-bold text-on-surface">
              Key Highlights
            </h4>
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
          </div>

          <div className="text-xs font-label text-on-surface-variant">
            {selectedProject.stack.join(' · ')}
          </div>

          <div className="flex flex-col gap-2">
            {selectedProject.liveUrl && (
              <a
                href={selectedProject.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-full bg-primary text-on-primary font-label text-sm font-bold hover:bg-on-primary-container transition-colors inline-flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-base" aria-hidden="true">
                  open_in_new
                </span>
                <span>Visit Live Project</span>
              </a>
            )}
            {selectedProject.repoUrl && (
              <a
                href={selectedProject.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-full bg-surface-container-low border border-champagne-gold/55 text-on-surface font-label text-sm font-bold hover:bg-primary-container transition-colors inline-flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-base text-primary" aria-hidden="true">
                  code
                </span>
                <span>View Source on GitHub</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => onOpenProjectInGallery(selectedProject.id)}
              className="w-full py-2 rounded-full text-primary font-label text-xs font-bold hover:bg-primary-container/60 transition-colors cursor-pointer"
            >
              Inspect in Full Gallery →
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={onOpenFullGallery}
          className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary text-on-primary font-label text-xs font-bold hover:bg-on-primary-container transition-colors cursor-pointer"
        >
          <span>Open Full Project Gallery</span>
          <span className="material-symbols-outlined text-sm" aria-hidden="true">
            arrow_forward
          </span>
        </button>

        {PROJECTS.map((proj) => (
          <button
            key={proj.id}
            type="button"
            onClick={() => setSelectedProject(proj)}
            className={`w-full text-left p-3.5 rounded-md bg-surface-container-low border transition-colors flex flex-col gap-1 cursor-pointer ${
              proj.featured
                ? 'border-champagne-gold'
                : 'border-outline-variant/60'
            } hover:bg-primary-container/45 hover:border-primary`}
          >
            <div className="w-full flex items-center justify-between gap-2">
              <h3 className="font-title text-base font-bold text-on-surface">
                {proj.title}
              </h3>
              <span className="material-symbols-outlined text-primary text-base" aria-hidden="true">
                arrow_forward
              </span>
            </div>
            <span className="font-label text-xs text-primary">
              {proj.category} · {proj.status}
            </span>
            <p className="font-body text-sm text-on-surface-variant text-pretty">
              {proj.description}
            </p>
            <span className="pt-1 font-label text-xs font-bold text-primary inline-flex items-center gap-1">
              <span>Inspect Hologram & Architecture</span>
              <span className="material-symbols-outlined text-sm" aria-hidden="true">
                open_in_full
              </span>
            </span>
          </button>
        ))}
      </div>
    );
  }

  if (islandId === 'achievements') {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2.5">
          {ACHIEVEMENTS.map((ach) => (
            <div
              key={ach.title}
              className="p-3.5 rounded-md bg-dusty-blush/45 border border-champagne-gold/30 flex flex-col gap-1"
            >
              <span className="font-label text-xs text-primary uppercase tracking-wider">
                {ach.tag}
                {ach.period ? ` · ${ach.period}` : ''}
              </span>
              <h3 className="font-title text-base font-bold text-on-surface">
                {ach.title}
              </h3>
              <p className="font-body text-sm text-on-surface-variant text-pretty">
                {ach.description}
              </p>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2.5">
          <h3 className="font-title text-base font-bold text-on-surface">
            Verified Credentials & Milestones
          </h3>
          {CREDENTIALS_AND_MILESTONES.map((item) => (
            <div
              key={item.title}
              className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/50 flex flex-col gap-1"
            >
              <span className="font-label text-[11px] font-bold uppercase tracking-wider text-primary">
                {item.tag}
              </span>
              <h4 className="font-title text-sm font-bold text-on-surface">
                {item.title}
              </h4>
              <p className="font-body text-xs text-on-surface-variant text-pretty">
                {item.description}
              </p>
              {item.quote && (
                <p className="font-body text-xs italic text-primary pt-1">
                  “{item.quote}”
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (islandId === 'library') {
    return (
      <div className="flex flex-col gap-4">
        <div className="p-4 rounded-md bg-soft-lavender/45 border border-champagne-gold/30 flex flex-col gap-1">
          <span className="font-label text-xs text-primary uppercase tracking-wider">
            Academic Focus · 2025 – 2028
          </span>
          <h3 className="font-title text-base font-bold text-on-surface">
            BCA – Cloud Computing (Kristu Jayanti University)
          </h3>
          <p className="font-body text-sm text-on-surface-variant text-pretty">
            Deepening foundational expertise in distributed cloud architectures,
            Linux administration, networking protocols, and database systems.
          </p>
        </div>

        <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant/60 flex flex-col gap-1">
          <span className="font-label text-xs text-secondary uppercase tracking-wider">
            Career Direction
          </span>
          <h3 className="font-title text-base font-bold text-on-surface">
            Aspiring DevOps & Cloud Engineer
          </h3>
          <p className="font-body text-sm text-on-surface-variant text-pretty">
            Bridging software development and resilient cloud
            operations—automating deployments with Docker, Git workflows, and
            GitHub Actions on AWS, Azure, and GCP.
          </p>
        </div>

        <div className="p-4 rounded-md bg-powder-blue/45 border border-outline-variant/50 flex flex-col gap-1">
          <span className="font-label text-xs text-on-surface uppercase tracking-wider">
            Philosophy
          </span>
          <p className="font-body text-sm italic text-on-surface-variant text-pretty">
            “Discipline and consistency conquer what talent alone cannot.”
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenResume}
          className="w-full py-2.5 rounded-full bg-primary text-on-primary font-label text-sm font-bold hover:bg-on-primary-container transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <span className="material-symbols-outlined text-base" aria-hidden="true">
            description
          </span>
          <span>Open Full Resume / CV</span>
        </button>
      </div>
    );
  }

  if (islandId === 'contact') {
    const mailtoHref =
      `mailto:${SOCIAL_LINKS.email}?subject=` +
      encodeURIComponent(`Portfolio Inquiry from ${senderName || 'Visitor'}`) +
      '&body=' +
      encodeURIComponent(`From: ${senderName} (${senderEmail})\n\n${senderMsg}`);

    return (
      <div className="flex flex-col gap-4">
        <button
          type="button"
          onClick={onOpenFullContact}
          className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary text-on-primary font-label text-xs font-bold hover:bg-on-primary-container transition-colors cursor-pointer"
        >
          <span>Open Full Contact Portal</span>
          <span className="material-symbols-outlined text-sm" aria-hidden="true">
            arrow_forward
          </span>
        </button>

        <div className="grid grid-cols-1 gap-2">
          <div className="p-3 rounded-xl bg-surface-container-low border border-champagne-gold/40 flex items-center justify-between gap-2">
            <a
              href={`mailto:${SOCIAL_LINKS.email}`}
              className="flex items-center gap-3 min-w-0 hover:text-primary"
            >
              <span className="material-symbols-outlined text-primary shrink-0" aria-hidden="true">
                mail
              </span>
              <div className="flex flex-col min-w-0">
                <span className="font-label text-xs text-on-surface-variant">
                  Email
                </span>
                <span className="font-body text-sm font-bold text-on-surface truncate">
                  {SOCIAL_LINKS.email}
                </span>
              </div>
            </a>
            <button
              type="button"
              onClick={() => copyText(SOCIAL_LINKS.email, 'email address', true)}
              aria-label="Copy email address"
              className="w-8 h-8 rounded-full hover:bg-primary-container inline-flex items-center justify-center text-primary shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-base">
                {copiedEmail ? 'check' : 'content_copy'}
              </span>
            </button>
          </div>

          <a
            href={SOCIAL_LINKS.phoneHref}
            className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/60 hover:bg-primary-container/50 transition-colors flex items-center gap-3"
          >
            <span className="material-symbols-outlined text-primary" aria-hidden="true">
              call
            </span>
            <div className="flex flex-col">
              <span className="font-label text-xs text-on-surface-variant">
                Phone
              </span>
              <span className="font-body text-sm font-bold text-on-surface tabular-nums">
                {SOCIAL_LINKS.phone}
              </span>
            </div>
          </a>

          <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/60 flex items-center gap-3">
            <span className="material-symbols-outlined text-primary" aria-hidden="true">
              location_on
            </span>
            <div className="flex flex-col">
              <span className="font-label text-xs text-on-surface-variant">
                Location
              </span>
              <span className="font-body text-sm font-bold text-on-surface">
                {SOCIAL_LINKS.location}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={SOCIAL_LINKS.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary font-label text-xs font-bold hover:bg-on-primary-container transition-colors"
          >
            <span className="material-symbols-outlined text-sm" aria-hidden="true">
              open_in_new
            </span>
            <span>LinkedIn</span>
          </a>
          <a
            href={SOCIAL_LINKS.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container-low border border-champagne-gold/50 text-on-surface font-label text-xs font-bold hover:bg-primary-container transition-colors"
          >
            <span className="material-symbols-outlined text-sm text-primary" aria-hidden="true">
              code
            </span>
            <span>GitHub</span>
          </a>
        </div>

        {formSent ? (
          <div className="p-4 rounded-md bg-secondary-container text-on-secondary-container border border-sage-green flex flex-col gap-2">
            <span className="font-title text-base font-bold">
              Message Ready to Send
            </span>
            <p className="font-body text-xs">
              Open it in your email client or copy it to reach Arjun directly.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={mailtoHref}
                className="px-3.5 py-1.5 rounded-full bg-primary text-on-primary font-label text-xs font-bold"
              >
                Open Email Client
              </a>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    `From: ${senderName} (${senderEmail})\n\n${senderMsg}`,
                    'message'
                  )
                }
                className="px-3.5 py-1.5 rounded-full bg-surface-container-low border border-outline-variant font-label text-xs font-bold cursor-pointer"
              >
                Copy Message
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormSent(false);
                  setSenderMsg('');
                }}
                className="px-2 py-1.5 font-label text-xs font-bold text-primary hover:underline cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        ) : (
          <form
            className="flex flex-col gap-2 pt-3 border-t border-outline-variant/50"
            onSubmit={(ev) => {
              ev.preventDefault();
              setFormSent(true);
            }}
          >
            <h3 className="font-title text-base font-bold text-on-surface">
              Send a Direct Message
            </h3>
            <input
              type="text"
              required
              placeholder="Your Name"
              value={senderName}
              onChange={(ev) => setSenderName(ev.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant text-on-surface font-body text-sm focus:outline-none focus:border-primary"
            />
            <input
              type="email"
              required
              placeholder="Your Email"
              value={senderEmail}
              onChange={(ev) => setSenderEmail(ev.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant text-on-surface font-body text-sm focus:outline-none focus:border-primary"
            />
            <textarea
              rows={3}
              required
              placeholder="Share your idea or opportunity..."
              value={senderMsg}
              onChange={(ev) => setSenderMsg(ev.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant text-on-surface font-body text-sm focus:outline-none focus:border-primary"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-primary text-on-primary font-label text-sm font-bold hover:bg-on-primary-container transition-colors cursor-pointer"
            >
              Prepare Message
            </button>
          </form>
        )}
      </div>
    );
  }

  return null;
}
