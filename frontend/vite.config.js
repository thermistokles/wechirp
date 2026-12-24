import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig(async ({ mode }) => ({
  plugins: [
    react(),
    // `npm run analyze`: writes dist/stats.html, a map of what's in each chunk and how big it is.
    // Imported only then, so the dev server doesn't need the package.
    mode === 'analyze' &&
      (await import('rollup-plugin-visualizer')).visualizer({
        filename: 'dist/stats.html',
        gzipSize: true,
        template: 'treemap',
      }),
  ],
  // Read VITE_* variables from the repo-root .env, shared with the backend.
  // Only variables prefixed with VITE_ are exposed to the browser code.
  envDir: '..',
}));
