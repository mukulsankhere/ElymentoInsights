
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'copy-unbundled-src-assets',
      apply: 'build',
      closeBundle() {
        const distDir = path.resolve(import.meta.dirname, 'dist');
        const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
        const distAssets = path.resolve(distDir, 'src/assets');

        if (fs.existsSync(srcAssets)) {
          fs.mkdirSync(distAssets, { recursive: true });
          fs.cpSync(srcAssets, distAssets, {
            recursive: true,
            force: true,
          });
        }
      },
    },
  ],

  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, '.'),
    },
  },

  server: {
    host: '0.0.0.0',
    port: 5173,
    hmr: process.env.DISABLE_HMR !== 'true',
    watch:
      process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
