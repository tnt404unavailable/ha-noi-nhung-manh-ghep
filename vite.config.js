import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/ha-noi-nhung-manh-ghep/' : '/',
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    exclude: ['maplibre-gl'],
  },
  server: {
    allowedHosts: true,
    proxy: {
      '/api/gogoduk': {
        target: 'https://api.gogoduk.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/gogoduk/, ''),
      },
    },
  },
});
