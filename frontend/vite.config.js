import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: false, // Allow fallback to next port if 5173 is busy
    host: '0.0.0.0',
    cors: true,
    watch: {
      ignored: [
        '**/node_modules/**',
        '**/.git/**',
        '../dataset/**',
        '../models/**',
        '../uploads/**',
        '../tmp/**',
      ],
    },
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
    },
  },
  define: {
    __BACKEND_URL__: JSON.stringify(process.env.VITE_API_URL || 'http://localhost:5001'),
  },
})
