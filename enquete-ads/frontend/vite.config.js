import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// O build vai direto para o backend, que serve o site inteiro.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: '../backend/frontend_dist',
    emptyOutDir: true,
  },
  server: {
    proxy: { '/api': 'http://localhost:8000' },
  },
})
