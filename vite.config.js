import { defineConfig } from 'vite';
// base './' makes the build work from any sub-path (GitHub Pages project sites, Netlify, Vercel).
export default defineConfig({
  base: './',
  build: { target: 'es2020', chunkSizeWarningLimit: 900, assetsInlineLimit: 0 },
});
