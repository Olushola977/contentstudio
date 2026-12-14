import { useEffect } from 'react';
import { itemShort, StoreProvider, useStore } from './store';
import { useRoute, type Route } from './router';
import { CommandPalette, Rail, Toasts, TopBar } from './components/Shell';
import { Home } from './screens/Home';
import { Library } from './screens/Library';
import { ScriptEditor } from './screens/ScriptEditor';
import { VoiceStudio } from './screens/VoiceStudio';
import { Timeline } from './screens/Timeline';
import { BrandKits } from './screens/BrandKits';
import { Captions } from './screens/Captions';
import { Renders } from './screens/Renders';
import { Settings } from './screens/Settings';

const LESSON_SCREENS: Partial<Record<Route, string>> = {
  scripts: 'Script', voice: 'Voice studio', timeline: 'Scenes & Timeline', captions: 'Captions', renders: 'Render & export',
};

function useCrumbs(route: Route): { label: string; to?: Route }[] {
  const { lesson, course } = useStore();
  const ws = { label: 'Workspace', to: 'home' as Route };
  const screen = LESSON_SCREENS[route];
  if (screen) {
    return lesson
      ? [ws, { label: course?.name ?? 'Course', to: 'courses' }, { label: itemShort(lesson, course), to: 'scripts' }, { label: screen }]
      : [ws, { label: screen }];
  }
  const label = { home: 'Home', courses: 'Projects', brand: 'Brand kits', settings: 'Settings' }[route as 'home'] ?? '';
  return [ws, { label }];
}

const TITLES: Record<Route, string> = {
  home: 'Home', courses: 'Projects', scripts: 'Script editor', voice: 'Voice studio', timeline: 'Scenes & Timeline',
  brand: 'Brand kits', captions: 'Captions', renders: 'Render & export', settings: 'Settings',
};

function Screen({ route }: { route: Route }) {
  switch (route) {
    case 'home': return <Home />;
    case 'courses': return <Library />;
    case 'scripts': return <ScriptEditor />;
    case 'voice': return <VoiceStudio />;
    case 'timeline': return <Timeline />;
    case 'brand': return <BrandKits />;
    case 'captions': return <Captions />;
    case 'renders': return <Renders />;
    case 'settings': return <Settings />;
  }
}

function Layout() {
  const route = useRoute();
  const crumbs = useCrumbs(route);
  useEffect(() => {
    document.title = `${TITLES[route]} · Content Studio`;
    window.scrollTo(0, 0);
  }, [route]);

  return (
    <>
      <div className="min-h-screen flex relative">
        {/* Ambient glow: soft periwinkle in light, brand-blue radial light in dark. */}
        <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -top-32 left-48 w-[640px] h-[440px] rounded-full bg-surface-container blur-[100px] dark:bg-brand-blue/35 dark:blur-[120px]" />
          <div className="hidden dark:block absolute bottom-0 right-16 w-[520px] h-[420px] rounded-full bg-brand-indigo/15 blur-[120px]" />
        </div>
        <Rail route={route} />
        <div className="relative z-10 flex-1 min-w-0 flex flex-col">
          <TopBar route={route} crumbs={crumbs} />
          <main key={route} className="flex-1 w-full max-w-[1376px] mx-auto animate-surface-enter">
            <Screen route={route} />
          </main>
        </div>
      </div>
      <CommandPalette />
      <Toasts />
    </>
  );
}

export function App() {
  return (
    <StoreProvider>
      <Layout />
    </StoreProvider>
  );
}
