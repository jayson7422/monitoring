import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const gcalProxy = {
  '/gcal-proxy': {
    target: 'https://calendar.google.com',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/gcal-proxy/, '')
  }
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    proxy: gcalProxy
  },
  preview: {
    port: 4173,
    host: true,
    proxy: gcalProxy
  }
});
