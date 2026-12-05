import { getCollection } from 'astro:content';
import {
  ASSET_STATUS_LABELS,
  BLOCK_CATEGORY_LABELS,
  type SearchIndexItem,
  UI_CATEGORY_LABELS,
} from '@solstice-ui/registry-schema';
import type { APIRoute } from 'astro';
import { getBlockAssets, getLabExperiments, getUiAssets } from '../lib/catalog';

export const GET: APIRoute = async () => {
  const uiAssets = getUiAssets();
  const blockAssets = getBlockAssets();
  const labs = getLabExperiments();
  const works = await getCollection('works');
  const docs = await getCollection('docs');

  const entries: SearchIndexItem[] = [
    ...uiAssets.map((asset) => ({
      id: `ui:${asset.slug}`,
      kind: 'ui' as const,
      title: asset.meta.title,
      description: asset.meta.description,
      href: `/ui/${asset.slug}`,
      categoryLabel: UI_CATEGORY_LABELS[asset.meta.category],
      tags: asset.meta.tags,
      badge: ASSET_STATUS_LABELS[asset.meta.status],
    })),
    ...blockAssets.map((block) => ({
      id: `design:${block.slug}`,
      kind: 'design' as const,
      title: block.meta.title,
      description: block.meta.description,
      href: `/designs/${block.slug}`,
      categoryLabel: BLOCK_CATEGORY_LABELS[block.meta.category],
      tags: block.meta.tags,
      badge: ASSET_STATUS_LABELS[block.meta.status],
    })),
    ...labs.map((lab) => ({
      id: `lab:${lab.slug}`,
      kind: 'lab' as const,
      title: lab.meta.title,
      description: lab.meta.description,
      href: `/lab/${lab.slug}`,
      categoryLabel: '创意实验室',
      tags: lab.meta.tags,
    })),
    ...works.map((work) => ({
      id: `work:${work.id}`,
      kind: 'work' as const,
      title: work.data.title,
      description: work.data.summary,
      href: `/works/${work.id}`,
      categoryLabel: '作品与案例',
      tags: work.data.tags,
    })),
    ...docs
      .sort((a, b) => a.data.order - b.data.order)
      .map((doc) => ({
        id: `doc:${doc.id}`,
        kind: 'doc' as const,
        title: doc.data.title,
        description: doc.data.description,
        href: doc.id === 'getting-started' ? '/docs' : `/docs/${doc.id}`,
        categoryLabel: doc.data.section,
        tags: ['文档', doc.data.section],
      })),
  ];

  return new Response(JSON.stringify(entries), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
