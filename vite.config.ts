import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        //target: 'https://nas.dcgames.work',
        target: 'http://localhost:5000',
        changeOrigin: true
      },
      '/files': {
        //target: 'https://nas.dcgames.work',
        target: 'http://localhost:5000',
        changeOrigin: true
      }
    }
  }
})
