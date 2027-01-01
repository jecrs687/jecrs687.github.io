import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import { cpSync, readdirSync, readFileSync, rmSync } from 'node:fs';

// The island scripts share lexical bindings and must execute in document order.
// Give Rollup one module so it can eliminate unused poses and helpers across files.
// The film and the standalone playground still load the original scripts.
function islandEntry(): Plugin {
  const id = '/island-entry.js';
  let sources: string[] = [];
  return {
    name: 'island-entry',
    apply: 'build',
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        if (context.path !== '/index.html') return html;
        sources = [];
        const scripts = /<script src="\/(film\/emma\.js|world\/[\w/-]+\.js)(?:\?v=\d+)?"[^>]*><\/script>/g;
        const page = html.replace(scripts, (_, file: string) => {
          sources.push(path.resolve(__dirname, 'public', file));
          return '';
        });
        if (!sources.at(-1)?.endsWith('start.js')) throw new Error('Missing island startup script');
        const left = page.match(/src="\/world\/(?!lib\/)[^"]*"/);
        if (left) throw new Error(`Not bundled: ${left[0]}`);
        return page.replace('</body>',
          `<script type="module">import('${id}').catch(() => worldFail(OFFLINE))</script></body>`);
      },
    },
    resolveId(source) {
      if (source === id) return '\0' + id;
    },
    load(source) {
      if (source !== '\0' + id) return;
      return sources.map(file => {
        this.addWatchFile(file);
        return readFileSync(file, 'utf8');
      }).join('\n;\n');
    },
    // The bundle replaces the scripts that were copied from public/.
    writeBundle(options) {
      const world = path.resolve(options.dir ?? 'dist', 'world');
      for (const file of readdirSync(world, { recursive: true, encoding: 'utf8' })) {
        if (file.endsWith('.js') && !file.startsWith('lib' + path.sep)) rmSync(path.join(world, file));
      }
    },
  };
}

// The square test fetches its baked files by name, so they are copied as they are.
function squareAssets(): Plugin {
  const dir = 'experiments/cathedral/assets';
  return {
    name: 'square-assets',
    apply: 'build',
    writeBundle: options => cpSync(path.resolve(__dirname, dir), path.resolve(options.dir ?? 'dist', dir), { recursive: true }),
  };
}

// The page finds the game's script only after two small ones. This names it at the top, so its download starts with the rest.
function islandEarly(): Plugin {
  return {
    name: 'island-early',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_, { path: page, bundle }) {
        const entry = Object.keys(bundle ?? {}).find(file => /island-entry-[\w-]+\.js$/.test(file));
        if (page !== '/index.html' || !entry) return;
        return [{ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: '/' + entry }, injectTo: 'head-prepend' }];
      },
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [react(), islandEntry(), islandEarly(), squareAssets()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@/components': path.resolve(__dirname, './src/components'),
      '@/contexts': path.resolve(__dirname, './src/contexts'),
      '@/services': path.resolve(__dirname, './src/services'),
      '@/constants': path.resolve(__dirname, './src/constants'),
      '@/types': path.resolve(__dirname, './src/types'),
      '@/hooks': path.resolve(__dirname, './src/hooks'),
      '@/lib': path.resolve(__dirname, './src/lib'),
      '@/stores': path.resolve(__dirname, './src/stores'),
      '@/information.json': path.resolve(__dirname, './src/information.json'),
    },
  },
  build: {
    sourcemap: true,
    target: 'esnext',
    minify: 'terser',
    rollupOptions: {
      input: {
        world: path.resolve(__dirname, 'index.html'),
        app: path.resolve(__dirname, 'app.html'),
        square: path.resolve(__dirname, 'experiments/cathedral/index.html'),
      },
      output: {
        // Keep shared helpers out of the lazy scene and chart bundles.
        onlyExplicitManualChunks: true,
        manualChunks(id) {
          if (!id.includes('/node_modules/')) return;
          if (/\/node_modules\/(react|react-dom|react-router-dom|react-router|scheduler)\//.test(id)) return 'react-vendor';
          if (id.includes('/node_modules/three/')) return 'three-vendor';   // on its own, so the square test needs no React
          if (id.includes('/node_modules/@react-three/fiber/')) return '3d-vendor';
          if (/\/node_modules\/(framer-motion|motion-dom|motion-utils|react-spring|@react-spring)\//.test(id)) return 'animation-vendor';
          // recharts stays with the skills page, the only one that uses it: as two files they needed each other to start.
        },
      },
    },
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
    chunkSizeWarningLimit: 1000,
  },
  server: {
    port: 3000,
    open: true,
  },
  preview: {
    port: 4173,
  },
});
