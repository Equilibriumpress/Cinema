import { useCallback, useEffect, useState } from 'react';

export type StudioRoute =
  | { view: 'dashboard' }
  | { view: 'showcase' }
  | { view: 'engine-lab' }
  | { view: 'techniques' }
  | { view: 'styles' }
  | { view: 'custom-styles' }
  | { view: 'series'; seriesId?: string }
  | { view: 'productions' }
  | { view: 'skills'; docId?: string }
  | { view: 'player'; kind: 'production' | 'showcase'; id: string; mode?: 'live' };

export function parseHashRoute(rawHash: string): StudioRoute {
  const clean = rawHash.replace(/^#\/?/, '').split('?')[0].replace(/\/+$/, '');
  if (!clean) return { view: 'dashboard' };
  const parts = clean.split('/').map(decodeURIComponent);

  if (parts[0] === 'engine-lab') return { view: 'engine-lab' };
  if (parts[0] === 'showcase') return { view: 'showcase' };
  if (parts[0] === 'techniques') return { view: 'techniques' };
  if (parts[0] === 'styles') return { view: 'styles' };
  if (parts[0] === 'custom-styles') return { view: 'custom-styles' };
  if (parts[0] === 'series') return { view: 'series', seriesId: parts[1] };
  if (parts[0] === 'productions') return { view: 'productions' };
  if (parts[0] === 'skills') return { view: 'skills', docId: parts[1] };
  if (parts[0] === 'watch' && (parts[1] === 'production' || parts[1] === 'showcase') && parts[2]) {
    return { view: 'player', kind: parts[1], id: parts[2], ...(parts[1]==='showcase' && parts[3]==='live' ? {mode:'live' as const} : {}) };
  }
  return { view: 'dashboard' };
}

export function routeToHash(route: StudioRoute): string {
  switch (route.view) {
    case 'dashboard':
      return '#/';
    case 'engine-lab':
      return '#/engine-lab';
    case 'showcase':
      return '#/showcase';
    case 'techniques':
      return '#/techniques';
    case 'styles':
      return '#/styles';
    case 'custom-styles':
      return '#/custom-styles';
    case 'series':
      return route.seriesId ? `#/series/${encodeURIComponent(route.seriesId)}` : '#/series';
    case 'productions':
      return '#/productions';
    case 'skills':
      return route.docId ? `#/skills/${encodeURIComponent(route.docId)}` : '#/skills';
    case 'player':
      return `#/watch/${route.kind}/${encodeURIComponent(route.id)}${route.kind==='showcase'&&route.mode==='live'?'/live':''}`;
  }
}

export function useStudioRoute(): [StudioRoute, (next: StudioRoute) => void] {
  const [route, setRoute] = useState<StudioRoute>(() => parseHashRoute(window.location.hash));

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: StudioRoute) => {
    const targetHash = routeToHash(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      setRoute(next);
    }
  }, []);

  return [route, navigate];
}
