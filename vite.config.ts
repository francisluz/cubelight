import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import { geminiDevProxy } from './dev/geminiProxy.ts';

export default defineConfig(({ mode }) => {
  // Read .env without a VITE_ prefix: these values stay on the dev server, never in the bundle.
  const env = loadEnv(mode, process.cwd(), '');
  return {
    // Relative asset URLs: an Entry draft preview serves the app under /_preview/<grant>/.
    base: './',
    plugins: [react(), tailwindcss(), geminiDevProxy(env)],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      chunkSizeWarningLimit: 1500,
    },
  };
});
