import { defineConfig } from 'vite';
import legacy from '@vitejs/plugin-legacy';
import { resolve } from 'path';
import { readFileSync } from 'fs';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

// Canonical editor script list — app.html holds <!-- MORE_EDITOR_SCRIPTS --> (see scripts/verify-editor-scripts.js)
const EDITOR_JS_FILES = require('./scripts/editor-scripts.js');

// ─── Legacy IIFE concatenation plugin ────────────────────────────
// more's JS files are all IIFEs that assign to globals (State, Canvas etc.)
// They were written for <script> tags where all files share window scope.
// This plugin concatenates them in order into a single <script> block,
// preserving the shared scope without any ESM refactoring.
//
// NOTE: The production design editor is served as static app.html via Express
// (npm run server). Vite builds the marketing site (index.html). EDITOR_JS_FILES
// is the single source of truth. Express injects it into app.html at request time.
/** Compute legacy concat plugin. Returns an object containing name, resolveId, load. */
function legacyConcatPlugin(jsFiles) {
  const virtualId = 'virtual:more-scripts';
  const resolvedId = '\0' + virtualId;

  return {
    name: 'more-legacy-concat',
    /** Resolve id. Returns resolved id. */ resolveId(id) {
      if (id === virtualId) return resolvedId;
    },
    /** Load id. Returns combined. */ load(id) {
      if (id !== resolvedId) return;
      const combined = jsFiles.map(/** Build the formatted text. */ f => {
        try {
          return `\n/* === ${f} === */\n` + readFileSync(resolve(__dirname, f), 'utf8');
        } catch (e) {
          console.warn(`[more] Could not read ${f}:`, e.message);
          return '';
        }
      }).join('\n');
      return combined;
    },
  };
}

export default defineConfig(/** Complete defineConfig; build a result with root, publicDir, define, plugins, build, server. */ ({ mode }) => ({
  root: '.',
  publicDir: 'public',

  define: {
    __VITE_API_BASE__: JSON.stringify(process.env.VITE_API_BASE || ''),
  },

  plugins: [
    legacyConcatPlugin(EDITOR_JS_FILES),
    {
      name: 'more-courses-route',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url?.split('?')[0] === '/courses') req.url = req.url.replace('/courses', '/courses.html');
          next();
        });
      },
    },
    legacy({
      targets: ['defaults', 'not IE 11'],
      modernPolyfills: mode === 'production',
    }),
  ],

  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 2048,
    rollupOptions: {
      input: resolve(import.meta.dirname, 'index.html'),
      output: {
        entryFileNames:  'assets/[name]-[hash].js',
        chunkFileNames:  'assets/[name]-[hash].js',
        assetFileNames:  'assets/[name]-[hash][extname]',
      },
    },
    target: 'es2018',
    sourcemap: mode === 'development',
  },

  server: {
    port: 3000,
    open: false,
    hmr: true,
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/src/private/**'] },
    proxy: { '/vendor/studio-onnx': 'http://localhost:3001' },
  },

  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'src'),
      '@css': resolve(import.meta.dirname, 'css'),
    },
  },

  optimizeDeps: {
    exclude: ['lucide'],
  },
}));
