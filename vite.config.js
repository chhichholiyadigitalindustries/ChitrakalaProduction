import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function homeHeroPreloadPlugin() {
  let resolvedBase = '/ChitrakalaProduction/';
  return {
    name: 'chitrakala-home-hero-preload',
    configResolved(config) {
      resolvedBase = config.base || '/';
    },
    transformIndexHtml(html) {
      const base = resolvedBase.endsWith('/') ? resolvedBase : `${resolvedBase}/`;
      const preloadScript = `<script>
      (function () {
        var p = window.location.pathname;
        var b = ${JSON.stringify(base)};
        if (p === '/' || p === b || p === b.replace(/\\/$/, '') || p === b + 'index.html') {
          var l = document.createElement('link');
          l.rel = 'preload';
          l.as = 'image';
          l.type = 'image/avif';
          l.setAttribute('imagesrcset', b + 'studio-media/avif/sm/5d3a1630.avif 520w, ' + b + 'studio-media/avif/thumb/5d3a1630.avif 920w, ' + b + 'studio-media/avif/full/5d3a1630.avif 1680w');
          l.setAttribute('imagesizes', '100vw');
          l.setAttribute('fetchpriority', 'high');
          document.head.appendChild(l);
        }
      })();
    </script>`;
      return html.replace('</head>', `    ${preloadScript}\n  </head>`);
    },
  };
}

export default defineConfig({
  base: '/ChitrakalaProduction/',
  plugins: [react(), homeHeroPreloadPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/react-router-dom/') ||
            id.includes('node_modules/react-router/')
          ) {
            return 'react-vendor';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    open: false,
  },
});
