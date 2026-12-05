import { defineConfig } from 'vite';

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  resolve: { conditions: ['module', 'browser', 'production'] },
  build: {
    outDir: 'bundle',
    lib: {
      entry: 'interactive/week15.ts',
      formats: ['es'],
      fileName: () => 'week15.js',
      cssFileName: 'style',
    },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
