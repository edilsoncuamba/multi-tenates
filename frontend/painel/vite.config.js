import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0', // Aceita conexões de qualquer IP (incluindo celular)
    port: 5174,
    proxy: {
      '/api': {
        target: 'http://192.168.0.113:3000',
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
