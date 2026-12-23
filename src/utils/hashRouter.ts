import { ISLANDS, PROJECTS, type AppView, type IslandId } from '../data/portfolioData';

export interface ParsedRoute {
  view: AppView;
  island: IslandId | null;
  projectId: string | null;
}

const VALID_ISLANDS = new Set<IslandId>(ISLANDS.map((i) => i.id));
const VALID_PROJECTS = new Set<string>(PROJECTS.map((p) => p.id));

export function parseHash(hash: string): ParsedRoute {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned || cleaned === 'sanctuary') {
    return { view: 'sanctuary', island: null, projectId: null };
  }

  const [segment, sub] = cleaned.split('/');

  if (segment === 'world') {
    const island = sub && VALID_ISLANDS.has(sub as IslandId) ? (sub as IslandId) : null;
    return { view: 'world', island, projectId: null };
  }

  if (segment === 'gallery') {
    const projectId = sub && VALID_PROJECTS.has(sub) ? sub : null;
    return { view: 'gallery', island: null, projectId };
  }

  if (segment === 'contact') {
    return { view: 'contact', island: null, projectId: null };
  }

  return { view: 'sanctuary', island: null, projectId: null };
}

export function buildHash(route: ParsedRoute): string {
  if (route.view === 'world') {
    return route.island ? `#world/${route.island}` : '#world';
  }
  if (route.view === 'gallery') {
    return route.projectId ? `#gallery/${route.projectId}` : '#gallery';
  }
  if (route.view === 'contact') {
    return '#contact';
  }
  return '#sanctuary';
}

export function navigateHash(route: ParsedRoute): void {
  if (typeof window === 'undefined') return;
  const next = buildHash(route);
  if (window.location.hash !== next) {
    window.location.hash = next;
  }
}
