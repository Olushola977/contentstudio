import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { VideoStatus, VideoType } from '../store';

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

export function Icon({ name, className, fill, size }: { name: string; className?: string; fill?: boolean; size?: number }) {
  return (
    <span aria-hidden="true" className={cx('ms', fill && 'ms-fill', className)} style={size ? { fontSize: size } : undefined}>
      {name}
    </span>
  );
}

export function AIBadge({ label = 'AI', className }: { label?: string; className?: string }) {
  return (
    <span
      className={cx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-low border border-outline-variant text-primary font-label text-label-sm', className)}
      title="Made with AI"
    >
      <Icon name="auto_awesome" size={12} />
      <span>{label}</span>
    </span>
  );
}

/** Status always pairs colour with an icon or dot and a label. */
export function StatusChip({ status, className }: { status: VideoStatus | 'Verified' | 'Ready' | 'Queued' | 'Cancelled' | 'Not voiced'; className?: string }) {
  const map: Record<string, { cls: string; dot?: string; icon?: string }> = {
    Rendered: { cls: 'bg-status-ready/15 border-status-ready/40 text-on-surface', dot: 'bg-status-ready' },
    Verified: { cls: 'bg-status-ready/15 border-status-ready/40 text-on-surface', icon: 'check_circle' },
    Ready: { cls: 'bg-status-ready/15 border-status-ready/40 text-on-surface', dot: 'bg-status-ready' },
    Voicing: { cls: 'bg-accent/25 border-accent text-on-surface', dot: 'bg-status-working' },
    'Script ready': { cls: 'bg-primary/10 border-primary/40 text-on-surface', icon: 'description' },
    Voiced: { cls: 'bg-status-ready/10 border-status-ready/40 text-on-surface', icon: 'graphic_eq' },
    Queued: { cls: 'bg-surface-container-low border-outline text-on-surface-variant', icon: 'schedule' },
    'Needs review': { cls: 'bg-status-attention/15 border-status-attention/40 text-on-surface', icon: 'warning' },
    Draft: { cls: 'bg-surface-container-low border-outline text-on-surface-variant', dot: 'bg-on-surface-variant' },
    Cancelled: { cls: 'bg-surface-container-low border-outline text-on-surface-variant', icon: 'block' },
    'Not voiced': { cls: 'bg-surface-container-low border-outline text-on-surface-variant', icon: 'mic_off' },
  };
  const m = map[status] ?? map.Draft;
  return (
    <span className={cx('chip', m.cls, className)}>
      {m.dot && <span className={cx('w-2 h-2 rounded-full', m.dot)} aria-hidden="true" />}
      {m.icon && <Icon name={m.icon} size={14} className={status === 'Needs review' ? 'text-status-attention' : status === 'Verified' ? 'text-status-ready' : status === 'Script ready' ? 'text-primary' : ''} />}
      <span>{status}</span>
    </span>
  );
}

export function TypeTag({ type }: { type: VideoType }) {
  return (
    <span
      className={cx(
        'px-2 py-0.5 rounded-full border font-label text-label-sm',
        type === 'Ad' ? 'bg-accent/30 border-accent text-on-surface' : 'bg-surface-container border-outline text-on-surface',
      )}
    >
      {type}
    </span>
  );
}

export function ProgressRing({ value, size = 48, stroke = 4, label, className }: { value: number; size?: number; stroke?: number; label?: ReactNode; className?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className={cx('relative flex items-center justify-center shrink-0', className)} style={{ width: size, height: size }}>
      <svg className="-rotate-90" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--track)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={r} stroke="var(--ring-fg)" strokeWidth={stroke} fill="none"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, Math.max(0, value)))} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 450ms ease-out' }}
        />
      </svg>
      {label != null && <span className="absolute font-mono text-mono-sm text-on-surface num">{label}</span>}
    </div>
  );
}

export function Bar({ value, tone = 'primary', className }: { value: number; tone?: 'primary' | 'ready' | 'attention' | 'accent'; className?: string }) {
  const color = { primary: 'bg-primary', ready: 'bg-status-ready', attention: 'bg-status-attention', accent: 'bg-accent' }[tone];
  return (
    <div className={cx('w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden', className)}>
      <div className={cx('h-full rounded-full transition-[width] duration-surface-enter ease-out', color)} style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  );
}

/** Shows where a setting's value comes from. Overridden values get a yellow dot and a reset action. */
export function InheritChip({ from, overridden, onReset }: { from: string; overridden?: boolean; onReset?: () => void }) {
  if (overridden) {
    return (
      <button type="button" onClick={onReset} className="inline-flex items-center gap-1 text-label-sm font-label text-primary hover:underline" title={`Reset to the value from ${from}`}>
        <span className="w-1.5 h-1.5 rounded-full bg-accent ring-1 ring-primary/40" aria-hidden="true" />
        <span>Reset to {from}</span>
      </button>
    );
  }
  return <span className="font-label text-label-sm text-on-surface-variant">from {from}</span>;
}

export function Segmented<T extends string>({ value, options, onChange, label, mono, size = 'md' }: {
  value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; label: string; mono?: boolean; size?: 'sm' | 'md';
}) {
  return (
    <div className="inline-flex items-center gap-1 p-1 rounded-md bg-surface border border-outline" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={cx(
            'rounded px-3 transition-colors duration-state-change',
            size === 'sm' ? 'min-h-[28px] py-0.5' : 'min-h-[32px] py-1',
            mono ? 'font-mono text-mono-sm' : 'font-label text-label-sm',
            value === o.value ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function FilterPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button" aria-pressed={active} onClick={onClick}
      className={cx(
        'min-h-[32px] px-3.5 py-1 rounded-full font-label text-label-sm transition-colors duration-state-change',
        active ? 'bg-primary text-on-primary' : 'bg-surface border border-outline text-on-surface hover:bg-surface-container-high',
      )}
    >
      {children}
    </button>
  );
}

/** Small popover menu that closes on outside click or Escape. */
export function Menu({ trigger, children, align = 'right', className }: {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'left' | 'right';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && (
        <div
          role="menu"
          className={cx(
            'absolute z-50 mt-2 min-w-[220px] rounded-md bg-surface-container-lowest border border-outline shadow-xl shadow-brand-navy-deep/10 p-1.5 animate-surface-enter',
            'dark:bg-[#11164f] dark:border-white/15',
            align === 'right' ? 'right-0' : 'left-0',
            className,
          )}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ icon, children, onClick, danger, kbd }: { icon?: string; children: ReactNode; onClick: () => void; danger?: boolean; kbd?: string }) {
  return (
    <button
      type="button" role="menuitem" onClick={onClick}
      className={cx(
        'w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-left text-body-sm hover:bg-surface-container-high',
        danger ? 'text-status-attention' : 'text-on-surface',
      )}
    >
      {icon && <Icon name={icon} size={18} className={danger ? '' : 'text-on-surface-variant'} />}
      <span className="flex-1">{children}</span>
      {kbd && <kbd className="kbd">{kbd}</kbd>}
    </button>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: string; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center gap-2 py-10 px-6 rounded-lg border border-dashed border-outline bg-surface">
      <span className="w-11 h-11 rounded-full bg-surface-container flex items-center justify-center text-primary"><Icon name={icon} size={22} /></span>
      <p className="font-title text-title-md text-on-surface">{title}</p>
      <p className="text-body-sm text-on-surface-variant max-w-sm">{body}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cx('relative w-10 h-6 rounded-full transition-colors duration-state-change shrink-0', checked ? 'bg-primary' : 'bg-surface-container-high border border-outline')}
    >
      <span className={cx('absolute left-0 top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-state-change', checked ? 'translate-x-[18px]' : 'translate-x-0.5')} />
    </button>
  );
}
