import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { projectFiles } from './project-files';

// The Timeline plays lessons live with Remotion's Player, using the studio's own lesson code (../studio/src).
// That code and the Player live in studio/node_modules, so: one copy of React (the app's), one copy of Remotion (the
// studio's), and the studio folder is allowed to be served. Poppins is already bundled in the app, so the studio's
// Google Fonts loader is replaced by a stub.
const studio = path.resolve(__dirname, '../studio');

export default defineConfig({
  plugins: [react(), projectFiles()],
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: [
      { find: '@studio', replacement: path.join(studio, 'src') },
      { find: /^@remotion\/player$/, replacement: path.join(studio, 'node_modules/@remotion/player/dist/esm/index.mjs') },
      { find: /^@remotion\/google-fonts\/Poppins$/, replacement: path.resolve(__dirname, 'src/studio-shims/poppins.ts') },
    ],
  },
  optimizeDeps: { entries: ['index.html', path.join(studio, 'src/preview/index.ts')] },
  // No error overlay: a scene file being rewritten by an animation job should never cover the app.
  server: { port: 5180, open: false, hmr: { overlay: false }, fs: { allow: [path.resolve(__dirname, '..')] } },
});
