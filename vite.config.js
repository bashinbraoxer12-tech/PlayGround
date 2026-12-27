import { defineConfig } from 'vite';

export default defineConfig({
  preview: {
    allowedHosts: ['live-52061169356-1.omgithub.com']
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false
  }
});
