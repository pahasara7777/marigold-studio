import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, proxy: { '/api': { target: 'http://localhost:5000', changeOrigin: false } } },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (/react-router|react-dom|[\\/]react[\\/]/.test(id)) return 'react';
          if (id.includes('motion')) return 'motion';
          if (/react-hook-form|zod|@hookform/.test(id)) return 'forms';
        },
      },
    },
  },
  test: { environment: 'jsdom', globals: true, setupFiles: './src/tests/setup.js', css: false },
});
