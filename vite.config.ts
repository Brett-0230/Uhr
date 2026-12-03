import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages 會把網站放在 /<repo>/ 底下，部署時用 VITE_BASE 指定。
// 本地開發與 Vercel 都用預設的 '/'。
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200 },
  test: {
    include: ['src/**/*.test.ts'],
  },
} as import('vite').UserConfig);
