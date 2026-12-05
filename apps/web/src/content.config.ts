import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const works = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/works' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    year: z.string(),
    tags: z.array(z.string()),
    cover: z.string().min(1),
    order: z.number().int().default(100),
    featured: z.boolean().default(false),
    featuredAssets: z.array(z.string()).default([]),
    repoUrl: z.string().url().optional(),
    liveUrl: z.string().url().optional(),
  }),
});

const docs = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    order: z.number().int().default(100),
    section: z.string().default('指南'),
  }),
});

export const collections = { works, docs };
