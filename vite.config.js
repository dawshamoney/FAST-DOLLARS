import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // GitHub project pages live under /FAST-DOLLARS/ rather than the host root.
  base: process.env.ITCH_BUILD === 'true' ? './' : process.env.GITHUB_PAGES === 'true' ? '/FAST-DOLLARS/' : '/',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
    proxy: {
      '/world-socket': { target: 'ws://127.0.0.1:3001', ws: true },
      '/api': { target: 'http://127.0.0.1:3001' }
    }
  }
});
