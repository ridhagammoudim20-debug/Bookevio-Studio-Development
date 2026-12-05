import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  mode: 'production',
  plugins: [react({ jsxRuntime: 'automatic' }), tailwindcss()],
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: {
    outDir: '.portable-tmp',
    emptyOutDir: true,
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000,
    sourcemap: false,
    minify: 'esbuild',
    lib: {
      entry: 'src/main.tsx',
      name: 'BookevioStudioPortable',
      formats: ['iife'],
      fileName: () => 'bookevio.iife.js',
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return 'bookevio.css';
          }
          return '[name][extname]';
        },
      },
    },
  },
});
