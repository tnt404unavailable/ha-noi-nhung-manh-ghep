import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

const GOGODUK_HOST = ['api', 'gogoduk', 'com'].join('.');
const GOGODUK_TARGET = `https://${GOGODUK_HOST}`;

export default defineConfig({
  output: 'static',
  site: process.env.SITE_URL || 'https://hanoipins.io.vn',
  base: process.env.GITHUB_ACTIONS ? '/ha-noi-nhung-manh-ghep' : '/',
  trailingSlash: 'ignore',
  compressHTML: true,
  prefetch: {
    prefetchAll: false,
    defaultStrategy: 'viewport',
  },
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    envPrefix: ['VITE_', 'PUBLIC_'],
    server: {
      allowedHosts: true,
      proxy: {
        '/api/gogoduk': {
          target: GOGODUK_TARGET,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/gogoduk/, ''),
        },
      },
    },
  },
});
