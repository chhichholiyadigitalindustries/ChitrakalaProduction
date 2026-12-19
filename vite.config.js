import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const STATIC_PUBLIC_ROUTE_DIRS = [
  'about',
  'director',
  'portfolio',
  'films',
  'blog',
  'contact',
  'services',
  'services/wedding-photography',
  'services/pre-wedding-photography',
  'services/ring-ceremony-photography',
  'services/fashion-shoot',
  'services/event-photography',
  'services/portrait-photography',
  'services/product-photography',
  'services/maternity-shoot',
  'services/baby-shoot',
  'services/birthday-shoot',
  'services/food-photography',
  'areas-we-serve',
  'photography-in-charkhi-dadri',
  'photography-in-bhiwani',
  'photography-in-rohtak',
  'photography-in-jhajjar',
];

function ghPagesStaticRoutesPlugin() {
  return {
    name: 'chitrakala-gh-pages-static-routes',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const indexFile = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexFile)) return;
      const html = fs.readFileSync(indexFile, 'utf8');
      for (const relRoute of STATIC_PUBLIC_ROUTE_DIRS) {
        const targetDir = path.join(distDir, relRoute);
        fs.mkdirSync(targetDir, { recursive: true });
        fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');
      }
    },
  };
}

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
  plugins: [react(), homeHeroPreloadPlugin(), ghPagesStaticRoutesPlugin()],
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
