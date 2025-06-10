import { defineConfig } from 'vite';
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  root: '.',
  base: '/',
  publicDir: 'public',
  server: {
    host: true,
    port: 3000,
    strictPort: true,
    watch: {
      usePolling: true,
    },
    proxy: {
      '/v1': {
        target: 'http://vault:8200',
        changeOrigin: true,
        rewrite: path => path,
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
  },
  plugins: [
    tailwindcss()
  ]
});
