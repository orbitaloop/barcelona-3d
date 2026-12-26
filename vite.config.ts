import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
const at = (p: string) => fileURLToPath(new URL(p, import.meta.url))
export default defineConfig({
  base: './',
  resolve: { alias: { 'barcelona-3d': at('./src/index.ts') } },
  // no hot reload on purpose: loading the whole city again at each keystroke is worse than a manual reload
  server: { port: 5210, hmr: false, watch: { ignored: ['**/raw/**', '**/.venv/**', '**/pipeline/**'] } },
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 6000, rollupOptions: { input: { main: at('./index.html'), download: at('./download/index.html'), es: at('./es/index.html'), ca: at('./ca/index.html'), minimal: at('./examples/minimal/index.html'), character: at('./examples/character/index.html'), route: at('./examples/route/index.html') } } },
})
