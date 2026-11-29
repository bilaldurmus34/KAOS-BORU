import { defineConfig } from 'vite';

export default defineConfig({
  base: '/KAOS-BORU/',
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 3500
  }
});
