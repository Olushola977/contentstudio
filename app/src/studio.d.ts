// The live preview imports the studio's lessons and Remotion's player (see vite.config.ts). They are not type-checked here.
declare module '@studio/preview' {
  export const PREVIEW: {
    id: string; number: string;
    Lesson: import('react').ComponentType<Record<string, unknown>>;
    SceneWithAudio: import('react').ComponentType<{ id: string }>;
    PLAN: { scenes: { id: string; durationInFrames: number }[]; total: number };
  }[];
}
declare module '@remotion/player' {
  export const Player: import('react').ForwardRefExoticComponent<Record<string, unknown> & import('react').RefAttributes<unknown>>;
}
