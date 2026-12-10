import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Le navigateur parle au même hôte ; Vite relaie /api et /uploads à Flask.
const backend = process.env.API_PROXY_TARGET || 'http://localhost:5000';
const proxy = {
  '/api': { target: backend, changeOrigin: true },
  '/uploads': { target: backend, changeOrigin: true },
};
export default defineConfig({
  plugins: [react()],
  base: process.env.GITHUB_PAGES === 'true' ? '/portfolio-frederic/' : '/',
  build: {
    outDir: process.env.GITHUB_PAGES === 'true' ? '../docs' : 'dist',
  },
  server: { host: '0.0.0.0', port: 5173, allowedHosts: ['.e2b.app'], proxy },
  preview: { host: '0.0.0.0', port: 5173, allowedHosts: ['.e2b.app'], proxy },
});
