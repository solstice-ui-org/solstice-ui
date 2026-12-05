import { fileURLToPath } from 'node:url';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

const siteUrl = (
  process.env.PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'https://solstice-ui.dev')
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
