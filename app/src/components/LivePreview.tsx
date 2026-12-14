import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Icon } from './ui';

/** What the studio offers for one lesson (studio/src/preview/index.ts). */
export type StudioEntry = {
  id: string; number: string;
  Lesson: React.ComponentType<Record<string, unknown>>;
  SceneWithAudio: React.ComponentType<{ id: string }>;
  PLAN: { scenes: { id: string; durationInFrames: number }[]; total: number };
};
export const FPS = 30;
/** Frames two neighbouring scenes overlap while they cross-fade (studio/src/timeline.ts). */
export const FADE = 15;

type Loaded = { Player: React.ComponentType<Record<string, unknown>>; entries: StudioEntry[] };
let loading: Promise<Loaded> | undefined;

/** Loads Remotion's player and the studio's lessons once, the first time a preview is needed. */
function loadStudio() {
  if (!loading) {
    // The lessons ask for audio and images with staticFile(); here they live under the app server's studio folder.
    (window as unknown as { remotion_staticBase: string }).remotion_staticBase = '/project/files/studio';
    loading = Promise.all([import('@remotion/player'), import('@studio/preview')]).then(([p, s]) => ({ Player: p.Player as unknown as Loaded['Player'], entries: s.PREVIEW as StudioEntry[] }));
    loading.catch(() => { loading = undefined; });
  }
  return loading;
}

/** The studio lesson with this number, if there is one: undefined while loading, null when there is none or loading failed. */
export function useStudioEntry(number: string): { entry: StudioEntry | null | undefined; Player?: Loaded['Player'] } {
  const [state, setState] = useState<{ entry: StudioEntry | null | undefined; Player?: Loaded['Player'] }>({ entry: undefined });
  useEffect(() => {
    let live = true;
    loadStudio().then((m) => live && setState({ entry: m.entries.find((e) => e.number === number) ?? null, Player: m.Player })).catch(() => live && setState({ entry: null }));
    return () => { live = false; };
  }, [number]);
  return state;
}

/** First frame of each scene in the whole lesson: scenes overlap by FADE frames while they cross-fade. */
export const sceneStartFrames = (entry: StudioEntry) => entry.PLAN.scenes.reduce<number[]>((a, s, i) => [...a, i ? a[i - 1] + entry.PLAN.scenes[i - 1].durationInFrames - FADE : 0], []);

export type LiveHandle = { toggle: () => void; seekTo: (frame: number) => void };

/** Plays the real lesson (or one scene of it) with its animation and narration. */
export const LivePlayer = memo(forwardRef<LiveHandle, {
  entry: StudioEntry; Player: Loaded['Player']; view: 'scene' | 'lesson'; sceneId: string; onFrame?: (frame: number) => void;
}>(function LivePlayer({ entry, Player, view, sceneId, onFrame }, ref) {
  const pref = useRef<{ toggle: () => void; seekTo: (f: number) => void; addEventListener: (n: string, f: (e: { detail: { frame: number } }) => void) => void; removeEventListener: (n: string, f: (e: { detail: { frame: number } }) => void) => void } | null>(null);
  useImperativeHandle(ref, () => ({ toggle: () => pref.current?.toggle(), seekTo: (f: number) => pref.current?.seekTo(f) }), []);
  const handler = useCallback((e: { detail: { frame: number } }) => onFrame?.(e.detail.frame), [onFrame]);
  useEffect(() => {
    const p = pref.current;
    if (!p || view !== 'lesson') return;
    p.addEventListener('frameupdate', handler);
    return () => p.removeEventListener('frameupdate', handler);
  }, [view, handler, entry]);
  // The Player is re-rendered by its parent on every frame while the lesson plays: its props must keep the same identity.
  const errorFallback = useCallback(({ error: e }: { error: Error }) => <div className="p-4 text-body-sm text-status-attention flex items-center gap-1.5"><Icon name="error" size={16} /> This scene couldn't be drawn: {e.message}</div>, []);
  const style = useMemo(() => ({ width: '100%', aspectRatio: '16 / 9', borderRadius: 8, overflow: 'hidden', border: '1px solid rgb(var(--outline))' }), []);
  const inputProps = useMemo(() => ({ id: sceneId }), [sceneId]);
  const scene = entry.PLAN.scenes.find((x) => x.id === sceneId);
  if (view === 'scene' && !scene) return <p className="text-body-sm text-on-surface-variant p-4">This scene isn't in the studio lesson yet. Use "Just update the script and timing" in the Animate dialog.</p>;
  const common = { compositionWidth: 1920, compositionHeight: 1080, fps: FPS, controls: true, clickToPlay: true, acknowledgeRemotionLicense: true, spaceKeyToPlayOrPause: false, errorFallback, style };
  return (
    <div className="flex flex-col gap-2">
      {view === 'lesson'
        ? <Player ref={pref as never} component={entry.Lesson} durationInFrames={entry.PLAN.total} {...common} />
        : <Player key={sceneId} ref={pref as never} component={entry.SceneWithAudio} inputProps={inputProps} durationInFrames={scene!.durationInFrames} loop {...common} />}
    </div>
  );
}));
