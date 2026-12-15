import { defineConfig } from 'vite';
// base './' lets the built site run from any host or sub-path (GitHub Pages, Cloudflare, 腾讯云 COS …)
export default defineConfig({ base: './', build: { outDir: 'dist' } });
