import { useEffect, useState } from 'react';
import { CV_DATA } from '../data/portfolioData';

interface ResumeModalProps {
  open: boolean;
  onClose: () => void;
  onNotify?: (msg: string) => void;
}

export function ResumeModal({ open, onClose, onNotify }: ResumeModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CV_DATA.email);
      setCopied(true);
      onNotify?.('Copied arjunarkmma@gmail.com');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify?.('Could not copy email');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Arjun Jayraj Resume / CV"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:bg-white print:p-0"
    >
      <div
        onClick={(ev) => ev.stopPropagation()}
        className="print-resume w-full max-w-4xl bg-surface-container-low rounded-lg border border-champagne-gold/55 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Modal Action Bar (hidden when printing) */}
        <div className="no-print px-6 py-4 bg-surface border-b border-outline-variant/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-xl" aria-hidden="true">
              description
            </span>
            <span className="font-headline text-xl font-semibold text-on-surface">
              Curriculum Vitae
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyEmail}
              aria-label="Copy Email"
              className="px-2.5 sm:px-3.5 py-1.5 rounded-full bg-surface-container border border-outline-variant/60 text-on-surface font-label text-xs font-bold hover:bg-primary-container transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm text-primary" aria-hidden="true">
                {copied ? 'check' : 'content_copy'}
              </span>
              <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy Email'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 sm:px-4 py-1.5 rounded-full bg-primary text-on-primary font-label text-xs font-bold hover:bg-on-primary-container transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm" aria-hidden="true">
                print
              </span>
              <span className="sm:hidden">Save PDF</span>
              <span className="hidden sm:inline">Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close resume modal"
              className="w-8 h-8 rounded-full bg-surface-container hover:bg-primary-container inline-flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-base">close</span>
            </button>
          </div>
        </div>

        {/* Printable Resume Body */}
        <div className="p-6 sm:p-10 overflow-y-auto aether-scroll flex flex-col gap-6 text-on-surface">
          <header className="border-b border-champagne-gold/50 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h1 className="font-display text-4xl font-semibold tracking-tight text-on-surface">
                {CV_DATA.name}
              </h1>
              <p className="font-body text-sm font-bold text-primary">
                {CV_DATA.headline}
              </p>
              <p className="font-body text-xs italic text-on-surface-variant">
                “{CV_DATA.quote}”
              </p>
            </div>
            <div className="flex flex-col sm:items-end gap-1 font-label text-xs text-on-surface-variant">
              <span>{CV_DATA.location}</span>
              <a href={`mailto:${CV_DATA.email}`} className="hover:text-primary">
                {CV_DATA.email}
              </a>
              <span className="tabular-nums">{CV_DATA.phone}</span>
              <div className="flex items-center gap-3 pt-1">
                <a
                  href={CV_DATA.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary font-bold hover:underline"
                >
                  GitHub ↗
                </a>
                <a
                  href={CV_DATA.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary font-bold hover:underline"
                >
                  LinkedIn ↗
                </a>
              </div>
            </div>
          </header>

          <section className="flex flex-col gap-1.5">
            <h2 className="font-headline text-lg font-semibold uppercase tracking-wider text-primary">
              Profile Summary
            </h2>
            <p className="font-body text-sm leading-relaxed text-on-surface-variant">
              {CV_DATA.summary}
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-headline text-lg font-semibold uppercase tracking-wider text-primary">
              Education
            </h2>
            {CV_DATA.education.map((edu) => (
              <div
                key={edu.degree}
                className="p-4 rounded-md bg-surface border border-outline-variant/40 flex flex-col gap-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-title text-sm font-bold text-on-surface">
                    {edu.degree}
                  </span>
                  <span className="font-mono text-xs text-primary">
                    {edu.period}
                  </span>
                </div>
                <span className="font-body text-xs font-bold text-secondary">
                  {edu.institution}
                </span>
                <p className="font-body text-xs text-on-surface-variant">
                  {edu.focus}
                </p>
              </div>
            ))}
          </section>

          <section className="flex flex-col gap-2.5">
            <h2 className="font-headline text-lg font-semibold uppercase tracking-wider text-primary">
              Technical Stack
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CV_DATA.skillGroups.map((grp) => (
                <div
                  key={grp.title}
                  className="p-3.5 rounded-md bg-surface border border-outline-variant/40 flex flex-col gap-1.5"
                >
                  <span className="font-title text-xs font-bold uppercase tracking-wider text-secondary">
                    {grp.title}
                  </span>
                  <p className="font-body text-xs text-on-surface-variant leading-relaxed">
                    {grp.items.join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-2.5">
            <h2 className="font-headline text-lg font-semibold uppercase tracking-wider text-primary">
              Selected Projects
            </h2>
            <div className="flex flex-col gap-2.5">
              {CV_DATA.selectedProjects.map((proj) => (
                <div
                  key={proj.title}
                  className="p-3.5 rounded-md bg-surface border border-outline-variant/40 flex flex-col gap-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-title text-sm font-bold text-on-surface">
                      {proj.title}{' '}
                      <span className="font-normal text-xs text-on-surface-variant">
                        — {proj.role}
                      </span>
                    </span>
                    <div className="flex items-center gap-2 text-xs font-label">
                      {'liveUrl' in proj && proj.liveUrl && (
                        <a
                          href={proj.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary font-bold hover:underline"
                        >
                          Live ↗
                        </a>
                      )}
                      {'repoUrl' in proj && proj.repoUrl && (
                        <a
                          href={proj.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary font-bold hover:underline"
                        >
                          GitHub ↗
                        </a>
                      )}
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-primary">
                    {proj.stack}
                  </span>
                  <p className="font-body text-xs text-on-surface-variant">
                    {proj.summary}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-headline text-lg font-semibold uppercase tracking-wider text-primary">
              Honors, Athletics & Leadership
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {CV_DATA.honors.map((h) => (
                <li
                  key={h}
                  className="flex items-start gap-2 font-body text-xs text-on-surface"
                >
                  <span className="text-champagne-gold font-bold">✦</span>
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
