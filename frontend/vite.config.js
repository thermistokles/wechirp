import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Read VITE_* variables from the repo-root .env, shared with the backend.
  // Only variables prefixed with VITE_ are exposed to the browser code.
  envDir: '..',
});
