import { defineConfig } from 'vite'
// Relative Basis: läuft unter jeder GitHub-Pages-Unteradresse.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 900, rollupOptions: { input: { index: 'index.html', pixel: 'pixel.html' } } },
})
