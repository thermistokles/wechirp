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
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              // React and the router are on every page and change less often than the
              // app, so they get their own file that browsers keep cached across releases.
              // (Grouping all of MUI too would put components only the logged-in pages
              // use into the landing page's download.)
              name: 'react',
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },
  // `npm test`: Vitest, in a simulated browser (jsdom)
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
  },
  // Read VITE_* variables from the repo-root .env, shared with the backend.
  // Only variables prefixed with VITE_ are exposed to the browser code.
  envDir: '..',
}));
