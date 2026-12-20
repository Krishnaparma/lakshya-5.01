import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@data': path.resolve(__dirname, 'data'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/__/auth': {
        target: 'https://lakshya-6b286.firebaseapp.com',
        changeOrigin: true,
        secure: true,
      },
    },
    watch: { ignored: ['**/.npm/**', '**/.cache/**'] },
  },
})
