import { fileURLToPath } from 'node:url';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

const siteUrl = (
  process.env.PUBLIC_SITE_URL ||
  process.env.CF_PAGES_URL ||
  'https://solstice-ui.pages.dev'
).replace(/\/$/, '');

export default defineConfig({
  site: siteUrl,
  output: 'static',
  integrations: [react(), mdx()],
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        'lucide-react': fileURLToPath(new URL('./node_modules/lucide-react', import.meta.url)),
        '@solstice-ui/react': fileURLToPath(new URL('../../packages/react/src', import.meta.url)),
        '@solstice-ui/core': fileURLToPath(new URL('../../packages/core/src', import.meta.url)),
      },
    },
    server: {
      fs: {
        allow: ['../..'],
      },
    },
  },
});
