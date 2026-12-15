import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { calendarApiMiddleware } from './server/calendarApi.js';

const gcalProxy = {
  '/gcal-proxy': {
    target: 'https://calendar.google.com',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/gcal-proxy/, '')
  }
};

function calendarServerPlugin() {
  return {
    name: 'calendar-api-server',
    configureServer(server) {
      server.middlewares.use(calendarApiMiddleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(calendarApiMiddleware);
    }
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), calendarServerPlugin()],
  server: {
    port: 5173,
    host: true,
    proxy: gcalProxy,
    watch: {
      ignored: ['**/server/.calendar-secrets.json']
    }
  },
  preview: {
    port: 4173,
    host: true,
    allowedHosts: true,
    proxy: gcalProxy
  }
});
