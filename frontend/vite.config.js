import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Paksa browser selalu minta file terbaru, tidak pakai cache lama
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
    },
    // Pastikan port default selalu 5173
    port: 5173,
    strictPort: false,
  },
  // Simpan Vite cache di folder khusus agar mudah dihapus
  cacheDir: 'node_modules/.vite_cache',
})
