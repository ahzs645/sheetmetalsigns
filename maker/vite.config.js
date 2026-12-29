import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const page = name => fileURLToPath(new URL(name,import.meta.url))
export default defineConfig({
  // Every road sign is in the roads page, as measurements.
  build: { chunkSizeWarningLimit: 1500, rollupOptions: { input: [page('index.html'),page('roads.html')] } },
})
