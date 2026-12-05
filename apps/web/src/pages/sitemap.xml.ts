import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { getBlockAssets, getLabExperiments, getUiAssets, SITE_URL } from '../lib/catalog';

export const GET: APIRoute = async () => {
  const uiAssets = getUiAssets();
  const blockAssets = getBlockAssets();
  const labs = getLabExperiments();
  const works = await getCollection('works');
  const docs = await getCollection('docs');

  const routes = [
    '/',
    '/docs',
    '/ui',
    '/designs',
    '/lab',
    '/works',
    ...docs.filter((doc) => doc.id !== 'getting-started').map((doc) => `/docs/${doc.id}`),
    ...uiAssets.map((asset) => `/ui/${asset.slug}`),
    ...blockAssets.map((block) => `/designs/${block.slug}`),
    ...labs.map((lab) => `/lab/${lab.slug}`),
    ...works.map((work) => `/works/${work.id}`),
  ];

  const urlsXml = routes
    .map((path) => {
      const loc = new URL(path, `${SITE_URL}/`).toString();
      return `  <url><loc>${loc}</loc></url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
