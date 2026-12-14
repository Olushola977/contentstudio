import { useEffect, useState } from 'react';

export type Route = 'home' | 'courses' | 'scripts' | 'voice' | 'timeline' | 'brand' | 'captions' | 'renders' | 'settings';

export const ROUTES: { id: Route; label: string; icon: string; crumb: string }[] = [
  { id: 'home', label: 'Home', icon: 'home', crumb: 'Home' },
  { id: 'courses', label: 'Projects', icon: 'folder_copy', crumb: 'Projects' },
  { id: 'scripts', label: 'Scripts', icon: 'description', crumb: 'Script' },
  { id: 'voice', label: 'Voice', icon: 'graphic_eq', crumb: 'Voice studio' },
  { id: 'timeline', label: 'Scenes & Timeline', icon: 'view_timeline', crumb: 'Scenes & Timeline' },
  { id: 'brand', label: 'Brand Kits', icon: 'palette', crumb: 'Brand kits' },
  { id: 'captions', label: 'Captions', icon: 'closed_caption', crumb: 'Captions' },
  { id: 'renders', label: 'Renders', icon: 'smart_display', crumb: 'Render & export' },
];

const ALL: Route[] = [...ROUTES.map((r) => r.id), 'settings'];

function parse(): Route {
  const h = window.location.hash.replace(/^#\/?/, '') as Route;
  return ALL.includes(h) ? h : 'home';
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(parse);
  useEffect(() => {
    const fn = () => setRoute(parse());
    window.addEventListener('hashchange', fn);
    return () => window.removeEventListener('hashchange', fn);
  }, []);
  return route;
}

export function go(route: Route | string) {
  window.location.hash = `/${route}`;
}

export function href(route: Route) {
  return `#/${route}`;
}
