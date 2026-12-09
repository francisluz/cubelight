import { useCallback, useEffect, useState } from 'react';

/** Screens, addressed by the URL hash so Back works and a build can be opened on a phone by link. */
export type Route =
  | { name: 'library' }
  /** packId: opened from a pack, so the way back leads there. */
  | { name: 'build' | 'materials' | 'layers'; projectId: string; packId?: string }
  | { name: 'pack'; packId: string }
  | { name: 'import' }
  | { name: 'new' }
  | { name: 'edit'; projectId?: string }
  | { name: 'ai'; projectId: string };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const [head, id, sub, subId] = parts;
  switch (head) {
    case 'build':
    case 'materials':
    case 'layers':
      if (!id) return { name: 'library' };
      return sub === 'pack' && subId ? { name: head, projectId: id, packId: subId } : { name: head, projectId: id };
    case 'pack':
      return id ? { name: 'pack', packId: id } : { name: 'library' };
    case 'import':
      return { name: 'import' };
    case 'new':
      return { name: 'new' };
    case 'edit':
      return { name: 'edit', projectId: id };
    case 'ai':
      return id ? { name: 'ai', projectId: id } : { name: 'new' };
    default:
      return { name: 'library' };
  }
}

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'library':
      return '#/';
    case 'build':
    case 'materials':
    case 'layers':
      return `#/${route.name}/${encodeURIComponent(route.projectId)}${route.packId ? `/pack/${encodeURIComponent(route.packId)}` : ''}`;
    case 'ai':
      return `#/${route.name}/${encodeURIComponent(route.projectId)}`;
    case 'pack':
      return `#/pack/${encodeURIComponent(route.packId)}`;
    case 'edit':
      return route.projectId ? `#/edit/${encodeURIComponent(route.projectId)}` : '#/edit';
    default:
      return `#/${route.name}`;
  }
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const onHash = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const go = useCallback((next: Route, opts?: { replace?: boolean }) => {
    const hash = routeToHash(next);
    if (opts?.replace) window.history.replaceState(null, '', hash);
    else if (window.location.hash !== hash) window.history.pushState(null, '', hash);
    setRoute(next);
    window.scrollTo(0, 0);
  }, []);
  return { route, go };
}

/** Width buckets the screens switch on: phone layout below 768 px. */
export function useViewport() {
  const read = () => (window.innerWidth < 768 ? 'phone' : window.innerWidth < 1100 ? 'tablet' : 'desktop');
  const [size, setSize] = useState<'phone' | 'tablet' | 'desktop'>(read);
  useEffect(() => {
    const onResize = () => setSize(read());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
}
