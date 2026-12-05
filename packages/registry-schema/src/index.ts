import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { z } from 'zod';

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const authorSchema = z.object({
  name: z.string().min(1),
  github: z.string().min(1),
});

export const booleanControlSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  type: z.literal('boolean'),
  default: z.boolean(),
  description: z.string().optional(),
});

export const rangeControlSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  type: z.literal('range'),
  default: z.number(),
  min: z.number(),
  max: z.number(),
  step: z.number().positive(),
  unit: z.string().optional(),
  description: z.string().optional(),
});

export const selectControlSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  type: z.literal('select'),
  default: z.string(),
  options: z
    .array(
      z.object({
        label: z.string().min(1),
        value: z.string().min(1),
      }),
    )
    .min(1),
  description: z.string().optional(),
});

export const colorControlSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  type: z.literal('color'),
  default: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  description: z.string().optional(),
});

export const controlSchema = z.discriminatedUnion('type', [
  booleanControlSchema,
  rangeControlSchema,
  selectControlSchema,
  colorControlSchema,
]);

export const uiAssetMetaSchema = z.object({
  slug: z.string().regex(SLUG_REGEX, 'slug must be kebab-case'),
  title: z.string().min(1),
  description: z.string().min(10),
  category: z.enum(['effect', 'interaction', 'layout', 'utility']),
  tags: z.array(z.string().min(1)).min(1),
  status: z.enum(['experimental', 'beta', 'stable', 'deprecated']),
  authors: z.array(authorSchema).min(1),
  adapters: z
    .object({
      core: z.string().regex(SLUG_REGEX).optional(),
      react: z.string().regex(SLUG_REGEX).optional(),
      vue: z.string().regex(SLUG_REGEX).optional(),
    })
    .refine(
      (adapters) => Boolean(adapters.core || adapters.react || adapters.vue),
      'At least one adapter (core, react, or vue) must be declared',
    ),
  dependencies: z.array(z.string().min(1)).default([]),
  registryDependencies: z.array(z.string().min(1)).default([]),
  controls: z.array(controlSchema).default([]),
  accessibility: z.object({
    reducedMotion: z.string().min(5, 'reducedMotion behavior must be documented'),
    notes: z.string().optional(),
  }),
});

export const labMetaSchema = z.object({
  slug: z.string().regex(SLUG_REGEX, 'slug must be kebab-case'),
  title: z.string().min(1),
  description: z.string().min(10),
  tags: z.array(z.string().min(1)).min(1),
  authors: z.array(authorSchema).min(1),
  createdAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'createdAt must be YYYY-MM-DD'),
  entry: z.string().min(1).default('./index.html'),
  cover: z.string().min(1),
  aspectRatio: z.string().optional(),
});

export const shadcnRegistryFileSchema = z.object({
  path: z.string().min(1),
  target: z.string().min(1),
  type: z.enum(['registry:ui', 'registry:lib', 'registry:component', 'registry:hook']),
  content: z.string().min(1),
});

export const shadcnRegistryItemSchema = z.object({
  $schema: z.literal('https://ui.shadcn.com/schema/registry-item.json'),
  name: z.string().regex(SLUG_REGEX),
  type: z.enum(['registry:ui', 'registry:lib']),
  title: z.string().min(1),
  description: z.string().min(1),
  author: z.string().min(1),
  dependencies: z.array(z.string()),
  registryDependencies: z.array(z.string()),
  files: z.array(shadcnRegistryFileSchema).min(1),
});

export const shadcnRegistryIndexSchema = z.object({
  $schema: z.literal('https://ui.shadcn.com/schema/registry.json'),
  name: z.string().min(1),
  homepage: z.string().url(),
  items: z.array(
    z.object({
      name: z.string().regex(SLUG_REGEX),
      type: z.enum(['registry:ui', 'registry:lib']),
      title: z.string().min(1),
      description: z.string().min(1),
      dependencies: z.array(z.string()),
      registryDependencies: z.array(z.string()),
    }),
  ),
});

export type Author = z.infer<typeof authorSchema>;
export type ControlSpec = z.infer<typeof controlSchema>;
export type UiAssetMeta = z.infer<typeof uiAssetMetaSchema>;
export type LabMeta = z.infer<typeof labMetaSchema>;
export type ShadcnRegistryItem = z.infer<typeof shadcnRegistryItemSchema>;
export type ShadcnRegistryIndex = z.infer<typeof shadcnRegistryIndexSchema>;

export interface DiscoveredUiAsset {
  slug: string;
  dir: string;
  meta: UiAssetMeta;
  hasDocs: boolean;
  hasReactPreview: boolean;
}

export interface DiscoveredLabExperiment {
  slug: string;
  dir: string;
  meta: LabMeta;
}

export function discoverUiAssets(repoRoot: string): DiscoveredUiAsset[] {
  const uiRoot = resolve(repoRoot, 'registry/ui');
  if (!existsSync(uiRoot)) return [];

  const entries = readdirSync(uiRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  return entries.map((entry) => {
    const dir = join(uiRoot, entry.name);
    const metaPath = join(dir, 'meta.json');
    if (!existsSync(metaPath)) {
      throw new Error(`Missing meta.json in ${dir}`);
    }
    const raw = JSON.parse(readFileSync(metaPath, 'utf8'));
    const meta = uiAssetMetaSchema.parse(raw);
    if (meta.slug !== entry.name) {
      throw new Error(
        `Slug mismatch in ${metaPath}: directory "${entry.name}" !== meta.slug "${meta.slug}"`,
      );
    }

    return {
      slug: meta.slug,
      dir,
      meta,
      hasDocs: existsSync(join(dir, 'docs.mdx')),
      hasReactPreview: existsSync(join(dir, 'preview.react.tsx')),
    };
  });
}

export function discoverLabExperiments(repoRoot: string): DiscoveredLabExperiment[] {
  const labsRoot = resolve(repoRoot, 'apps/web/public/labs');
  if (!existsSync(labsRoot)) return [];

  const entries = readdirSync(labsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  return entries.map((entry) => {
    const dir = join(labsRoot, entry.name);
    const metaPath = join(dir, 'meta.json');
    if (!existsSync(metaPath)) {
      throw new Error(`Missing meta.json in ${dir}`);
    }
    const raw = JSON.parse(readFileSync(metaPath, 'utf8'));
    const meta = labMetaSchema.parse(raw);
    if (meta.slug !== entry.name) {
      throw new Error(
        `Slug mismatch in ${metaPath}: directory "${entry.name}" !== meta.slug "${meta.slug}"`,
      );
    }

    return {
      slug: meta.slug,
      dir,
      meta,
    };
  });
}
