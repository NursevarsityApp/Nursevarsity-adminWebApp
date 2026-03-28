import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Sub-path hosting: the app is served at https://nursevarsity.com/admin
  base: '/admin/',
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Core React runtime – loaded on every page, cached long-term
          'vendor-react':  ['react', 'react-dom'],
          // Routing – shared by all pages
          'vendor-router': ['react-router-dom'],
          // HTTP client – shared by all API calls
          'vendor-http':   ['axios'],
        },
      },
    },
  },
})
