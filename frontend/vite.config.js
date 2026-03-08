import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 14777,
    allowedHosts: [
      'localhost',
      'kanban.quantanova.ai',
      'kanban2.quantanova.ai',
      '.quantanova.ai'
    ],
    proxy: {
      '/api': {
        target: process.env.VITE_API_URL || 'http://localhost:14888',
        changeOrigin: true,
        secure: false,
      },
    },
    cors: {
      origin: [
        'http://localhost:14777',
        'https://kanban.quantanova.ai',
        'https://kanban2.quantanova.ai'
      ],
      credentials: true
    }
  },
  preview: {
    port: 14777,
    proxy: {
      '/api': {
        target: process.env.VITE_API_URL || 'https://bffkanban.quantanova.ai',
        changeOrigin: true,
        secure: true,
      },
    },
  },
});
