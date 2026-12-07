import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = dirname(fileURLToPath(import.meta.url));

function underwaterRoutePlugin() {
  const rewrite = (req, _res, next) => {
    if (req.url === '/underwater' || req.url === '/underwater/') {
      req.url = '/underwater/index.html';
    }
    next();
  };
  return {
    name: 'underwater-route-rewrite',
    configureServer(server) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite);
    },
  };
}

export default defineConfig({
  plugins: [react(), underwaterRoutePlugin()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        underwater: resolve(__dirname, 'underwater/index.html'),
      },
      output: {
        manualChunks: {
          motion: ['framer-motion'],
        },
      },
    },
  },
});
