import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    // three.js сам по себе ~700 KB — предупреждение о размере чанка тут не информативно
    chunkSizeWarningLimit: 1800,
  },
});
