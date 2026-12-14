import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ago, jobActive, useStore } from '../store';
import { go, href, ROUTES, type Route } from '../router';
import { cx, Icon, Menu, MenuItem } from './ui';

/* ------------------------------------------------------------------ rail */

function RailLink({ to, icon, label, active }: { to: Route; icon: string; label: string; active: boolean }) {
  return (
    <a
      href={href(to)} aria-label={label} aria-current={active ? 'page' : undefined}
      className={cx(
        'group relative w-11 h-11 rounded-md flex items-center justify-center transition-colors duration-state-change',
        active ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high',
      )}
    >
      <Icon name={icon} size={22} fill={active} />
      <Tooltip>{label}</Tooltip>
    </a>
  );
}

function Tooltip({ children }: { children: ReactNode }) {
  return (
    <span role="tooltip" className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-state-change absolute left-full ml-3 px-2.5 py-1 rounded-md bg-inverse text-on-inverse font-label text-label-sm whitespace-nowrap z-50">
      {children}
    </span>
  );
}

export function Rail({ route }: { route: Route }) {
  const { notices, markNoticesRead } = useStore();
  const unread = notices.filter((n) => !n.read).length;
  return (
    <aside aria-label="Primary navigation" className="sticky top-0 h-screen z-30 w-16 shrink-0 bg-surface-container border-r border-outline-variant flex flex-col items-center justify-between py-4 dark:backdrop-blur-xl">
      <div className="flex flex-col items-center gap-4 w-full">
        <a href={href('home')} aria-label="Content Studio home" className="group relative w-10 h-10 rounded-md bg-brand-blue flex items-center justify-center text-brand-yellow font-headline text-title-md font-semibold">
          CS
          <Tooltip>Content Studio</Tooltip>
        </a>
        <nav className="flex flex-col items-center gap-1.5 w-full px-2 mt-2">
          {ROUTES.map((r) => <RailLink key={r.id} to={r.id} icon={r.icon} label={r.label} active={route === r.id} />)}
        </nav>
      </div>
      <div className="flex flex-col items-center gap-2 w-full px-2">
        <Menu
          align="left"
          className="!left-full !ml-3 !bottom-0 !mt-0 w-80 !top-auto"
          trigger={({ toggle }) => (
            <button
              type="button" onClick={() => { toggle(); }} aria-label={`Notifications, ${unread} unread`}
              className="group relative w-11 h-11 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high flex items-center justify-center"
            >
              <Icon name="notifications" size={22} />
              {unread > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-accent text-on-accent font-mono text-mono-sm leading-4 text-center num">{unread}</span>
              )}
              <Tooltip>Notifications ({unread})</Tooltip>
            </button>
          )}
        >
          {(close) => (
            <div className="flex flex-col">
              <div className="flex items-center justify-between px-2.5 py-2">
                <p className="font-title text-title-md text-on-surface">Notifications</p>
                <button type="button" className="text-label-sm font-label text-primary hover:underline" onClick={markNoticesRead}>Mark all read</button>
              </div>
              <div className="max-h-80 overflow-auto flex flex-col gap-1">
                {notices.length === 0 && <p className="px-2.5 py-6 text-center text-body-sm text-on-surface-variant">No notifications yet. Finished jobs show up here.</p>}
                {notices.map((n) => (
                  <button
                    key={n.id} type="button"
                    onClick={() => { close(); }}
                    className="flex items-start gap-2.5 px-2.5 py-2 rounded text-left hover:bg-surface-container-high"
                  >
                    <span className={cx('mt-0.5 w-7 h-7 rounded-full flex items-center justify-center shrink-0',
                      n.tone === 'ready' ? 'bg-status-ready/15 text-status-ready' : n.tone === 'attention' ? 'bg-status-attention/15 text-status-attention' : 'bg-primary/10 text-primary')}>
                      <Icon name={n.icon} size={16} />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center gap-1.5">
                        <span className="text-body-sm font-medium text-on-surface">{n.title}</span>
                        {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-accent" aria-label="Unread" />}
                      </span>
                      <span className="block text-body-sm text-on-surface-variant truncate">{n.body}</span>
                      <span className="block font-mono text-mono-sm text-on-surface-variant">{ago(n.at)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Menu>
        <RailLink to="settings" icon="settings" label="Settings" active={route === 'settings'} />
      </div>
    </aside>
  );
}


/* ------------------------------------------------------------------ top bar */

export function TopBar({ route, crumbs }: { route: Route; crumbs: { label: string; to?: Route }[] }) {
  const { setPaletteOpen } = useStore();
  return (
    <header className="sticky top-0 z-20 h-16 shrink-0 border-b border-outline-variant bg-surface/90 backdrop-blur-xl px-6 flex items-center justify-between gap-4">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-sm min-w-0">
        {crumbs.map((c, i) => (
          <span key={i} className="flex items-center gap-1.5 min-w-0">
            {i > 0 && <Icon name="chevron_right" size={16} className="text-on-surface-variant" />}
            {c.to && i < crumbs.length - 1
              ? <a href={href(c.to)} className="text-on-surface-variant hover:text-on-surface transition-colors truncate">{c.label}</a>
              : <span className={cx('truncate', i === crumbs.length - 1 ? 'text-on-surface font-medium' : 'text-on-surface-variant')} aria-current={i === crumbs.length - 1 ? 'page' : undefined}>{c.label}</span>}
          </span>
        ))}
      </nav>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button" onClick={() => setPaletteOpen(true)}
          className="relative flex items-center w-56 lg:w-72 min-h-[36px] pl-9 pr-14 py-1.5 rounded-md bg-surface-container-low border border-outline text-on-surface-variant text-body-sm text-left hover:border-primary transition-colors"
          aria-label="Search and commands (Ctrl+K)"
        >
          <Icon name="search" size={18} className="absolute left-3" />
          <span className="truncate">Search lessons, scripts, voices...</span>
          <kbd className="kbd absolute right-2">Ctrl+K</kbd>
        </button>

        <JobTray />

        <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-status-ready/15 border border-status-ready/40 text-on-surface font-label text-label-sm" title="Everything runs on this laptop. No cloud calls.">
          <span className="w-2 h-2 rounded-full bg-status-ready" aria-hidden="true" />
          Offline local
        </span>

        <ProfileMenu />
      </div>
    </header>
  );
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useStore();
  const dark = resolvedTheme === 'dark';
  return (
    <button
      type="button" onClick={() => setTheme(dark ? 'light' : 'dark')}
      className="icon-btn" aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} title={dark ? 'Light theme' : 'Dark theme'}
    >
      <Icon name={dark ? 'light_mode' : 'dark_mode'} size={20} />
    </button>
  );
}

function ProfileMenu() {
  const { theme, setTheme } = useStore();
  return (
    <div className="flex items-center gap-1">
      <ThemeToggle />
      <Menu
        trigger={({ toggle }) => (
          <button type="button" onClick={toggle} aria-label="Creator profile" className="w-9 h-9 rounded-full overflow-hidden border border-outline bg-primary text-on-primary flex items-center justify-center">
            <Icon name="person" size={20} fill />
          </button>
        )}
      >
        {(close) => (
          <>
            <div className="px-2.5 py-2 border-b border-outline-variant mb-1">
              <p className="text-body-sm font-medium text-on-surface">Course creator</p>
              <p className="font-mono text-mono-sm text-on-surface-variant">Local workspace</p>
            </div>
            <p className="px-2.5 pt-1 pb-1 font-label text-label-sm text-on-surface-variant">Theme</p>
            {(['light', 'dark', 'system'] as const).map((t) => (
              <MenuItem key={t} icon={theme === t ? 'radio_button_checked' : 'radio_button_unchecked'} onClick={() => { setTheme(t); close(); }}>
                {t === 'light' ? 'Light (default)' : t === 'dark' ? 'Dark' : 'Match system'}
              </MenuItem>
            ))}
            <div className="border-t border-outline-variant mt-1 pt-1">
              <MenuItem icon="settings" onClick={() => { close(); go('settings'); }}>Settings</MenuItem>
            </div>
          </>
        )}
      </Menu>
    </div>
  );
}

/* ------------------------------------------------------------------ engine status (job tray) */

/** Voicing and rendering jobs running on this laptop, with progress and a cancel button. */
export function JobTray() {
  const { jobs, cancelJob, projectState } = useStore();
  const active = jobs.filter(jobActive);
  const running = active.find((j) => j.status === 'running');
  const shown = [...jobs].reverse().slice(0, 8);
  return (
    <Menu
      className="w-[420px]"
      trigger={({ toggle, open }) => (
        <button
          type="button" onClick={toggle} aria-expanded={open}
          className={cx('inline-flex items-center gap-2 min-h-[36px] pl-2.5 pr-3 py-1 rounded-full border transition-colors', active.length ? 'bg-primary/10 border-primary' : 'bg-surface-container border-outline hover:border-primary')}
          aria-label={active.length ? `Background jobs: ${active.length} active` : 'Background jobs: none'}
        >
          <Icon name={active.length ? 'progress_activity' : 'memory'} size={18} className={active.length ? 'text-primary animate-spin' : 'text-on-surface-variant'} />
          <span className="font-label text-label-sm text-on-surface whitespace-nowrap num">
            {running ? `${({ voice: 'Voicing', render: 'Rendering', compress: 'Compressing', align: 'Syncing', draft: 'Drafting', animate: 'Animating' } as Record<string, string>)[running.type] ?? 'Working'} ${running.type === 'draft' ? '' : `${Math.round(running.progress * 100)}%`}${active.length > 1 ? ` · +${active.length - 1}` : ''}` : active.length ? `${active.length} queued` : 'No jobs'}
          </span>
        </button>
      )}
    >
      {() => (
        <div className="flex flex-col gap-2 px-2.5 py-2">
          <p className="font-title text-title-md text-on-surface">Background jobs</p>
          {projectState === 'unavailable' ? (
            <p className="text-body-sm text-on-surface-variant">Jobs run in the app server. Start the app with npm run dev from the app folder.</p>
          ) : shown.length === 0 ? (
            <p className="text-body-sm text-on-surface-variant">Nothing yet. Voice a video in Voice Studio, or render it in Render &amp; export. Jobs run one at a time on this laptop.</p>
          ) : shown.map((j) => (
            <div key={j.id} className="rounded-md border border-outline-variant p-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 min-w-0">
                  <Icon name={({ voice: 'graphic_eq', render: 'movie', compress: 'compress', align: 'closed_caption', draft: 'auto_awesome', animate: 'animation' } as Record<string, string>)[j.type] ?? 'movie'} size={16} className="text-primary shrink-0" />
                  <span className="text-body-sm font-medium text-on-surface truncate">{j.label}</span>
                </span>
                {jobActive(j) ? (
                  <button type="button" onClick={() => cancelJob(j.id)} className="btn-ghost !min-h-[28px] !px-2 !text-label-sm">Cancel</button>
                ) : (
                  <span className={cx('font-label text-label-sm', j.status === 'done' ? 'text-status-ready' : j.status === 'failed' ? 'text-status-attention' : 'text-on-surface-variant')}>{{ done: 'Done', failed: 'Failed', cancelled: 'Cancelled' }[j.status as 'done']}</span>
                )}
              </div>
              {jobActive(j) && (
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-surface-container-high overflow-hidden"><div className="h-full bg-primary transition-[width] duration-500" style={{ width: `${Math.round(j.progress * 100)}%` }} /></div>
                  <span className="font-mono text-mono-sm text-on-surface-variant num">{Math.round(j.progress * 100)}%</span>
                </div>
              )}
              <p className="text-body-sm text-on-surface-variant line-clamp-2">
                {j.status === 'failed' ? j.error : j.status === 'done' && j.output ? `Saved to ${j.project ? `projects/${j.project}/` : ''}${j.output}` : j.step}
                {j.ended ? ` · ${ago(j.ended)}` : ''}
              </p>
            </div>
          ))}
        </div>
      )}
    </Menu>
  );
}

/* ------------------------------------------------------------------ toasts */

export function Toasts() {
  const { toasts, dismissToast } = useStore();
  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 w-[380px] max-w-[calc(100vw-2.5rem)]" aria-live="polite" role="status">
      {toasts.map((t) => (
        <div key={t.id} className="animate-toast-in rounded-md bg-inverse text-on-inverse shadow-xl px-4 py-3 flex items-start gap-3">
          <Icon
            name={t.tone === 'ready' ? 'check_circle' : t.tone === 'attention' ? 'warning' : 'info'} size={20}
            className={t.tone === 'ready' ? 'text-status-ready' : t.tone === 'attention' ? 'text-status-attention' : 'text-accent'}
          />
          <p className="flex-1 text-body-sm">{t.text}</p>
          {t.action && (
            <button type="button" className="font-label text-label-sm text-accent hover:underline dark:text-brand-blue" onClick={() => { go(t.action!.to); dismissToast(t.id); }}>
              {t.action.label}
            </button>
          )}
          <button type="button" onClick={() => dismissToast(t.id)} aria-label="Dismiss" className="opacity-70 hover:opacity-100"><Icon name="close" size={16} /></button>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ command palette */

interface Command { id: string; label: string; hint?: string; icon: string; group: string; run: () => void; kbd?: string }

export function CommandPalette() {
  const s = useStore();
  const { paletteOpen, setPaletteOpen } = s;
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPaletteOpen(!paletteOpen); }
      if (e.key === 'Escape' && paletteOpen) setPaletteOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paletteOpen, setPaletteOpen]);

  useEffect(() => { if (paletteOpen) { setQ(''); setSel(0); window.setTimeout(() => inputRef.current?.focus(), 0); } }, [paletteOpen]);

  const commands = useMemo<Command[]>(() => {
    const nav: Command[] = [...ROUTES, { id: 'settings' as Route, label: 'Settings', icon: 'settings', crumb: '' }].map((r) => ({
      id: `go-${r.id}`, label: `Go to ${r.label}`, hint: r.crumb !== r.label ? r.crumb : undefined, icon: r.icon, group: 'Navigate', run: () => go(r.id),
    }));
    const lessons: Command[] = s.lessons.map((l) => ({
      id: `open-${l.id}`, label: s.label(l), hint: `${s.courseOf(l)?.name ?? ''} · ${l.type}`, icon: 'movie', group: 'Lessons and videos',
      run: () => { s.openLesson(l.id); go('scripts'); },
    }));
    const actions: Command[] = [
      { id: 'theme', label: s.resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme', icon: 'contrast', group: 'Actions', run: () => s.setTheme(s.resolvedTheme === 'dark' ? 'light' : 'dark') },
      { id: 'new', label: 'New project, lesson or video', icon: 'add', group: 'Actions', run: () => go('courses') },
      { id: 'kit', label: 'New brand kit', icon: 'palette', group: 'Actions', run: () => go('brand') },
    ];
    return [...actions, ...nav, ...lessons];
  }, [s]);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return commands;
    const words = t.split(/\s+/);
    return commands.filter((c) => {
      const hay = `${c.label} ${c.hint ?? ''} ${c.group}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [commands, q]);

  if (!paletteOpen) return null;

  const run = (c: Command) => { setPaletteOpen(false); c.run(); };
  let lastGroup = '';

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center pt-[12vh] bg-brand-navy-deep/40 backdrop-blur-sm" onMouseDown={() => setPaletteOpen(false)}>
      <div
        role="dialog" aria-modal="true" aria-label="Command palette"
        className="w-[600px] max-w-[92vw] rounded-lg bg-surface-container-lowest dark:bg-[#11164f] border border-outline shadow-2xl overflow-hidden animate-surface-enter"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 border-b border-outline-variant">
          <Icon name="search" size={20} className="text-on-surface-variant" />
          <input
            ref={inputRef} value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel((x) => Math.min(filtered.length - 1, x + 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setSel((x) => Math.max(0, x - 1)); }
              if (e.key === 'Enter' && filtered[sel]) run(filtered[sel]);
            }}
            placeholder="Type a command or search lessons..."
            className="flex-1 h-14 bg-transparent border-0 text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-0 focus:outline-none"
            aria-label="Search commands"
          />
          <kbd className="kbd">Esc</kbd>
        </div>
        <div className="max-h-[50vh] overflow-auto p-2">
          {filtered.length === 0 && <p className="px-3 py-8 text-center text-body-sm text-on-surface-variant">No matches for "{q}".</p>}
          {filtered.map((c, i) => {
            const header = c.group !== lastGroup ? (lastGroup = c.group) : null;
            return (
              <div key={c.id}>
                {header && <p className="px-3 pt-2 pb-1 font-label text-label-sm text-on-surface-variant">{header}</p>}
                <button
                  type="button" onMouseEnter={() => setSel(i)} onClick={() => run(c)}
                  className={cx('w-full flex items-center gap-3 px-3 py-2 rounded text-left', i === sel ? 'bg-primary text-on-primary' : 'text-on-surface')}
                >
                  <Icon name={c.icon} size={18} />
                  <span className="flex-1 text-body-sm truncate">{c.label}</span>
                  {c.hint && <span className={cx('text-label-sm font-label', i === sel ? 'opacity-80' : 'text-on-surface-variant')}>{c.hint}</span>}
                </button>
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-4 px-4 py-2 border-t border-outline-variant text-label-sm font-label text-on-surface-variant">
          <span><kbd className="kbd">↑</kbd> <kbd className="kbd">↓</kbd> to move</span>
          <span><kbd className="kbd">Enter</kbd> to run</span>
        </div>
      </div>
    </div>
  );
}
