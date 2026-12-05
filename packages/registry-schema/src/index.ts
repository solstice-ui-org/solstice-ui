import { z } from 'zod';

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const authorSchema = z.object({
  name: z.string().min(1),
  github: z.string().min(1),
});

export const localeOverlayEntrySchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
});

export const localesOverlaySchema = z.record(z.string().min(2), localeOverlayEntrySchema);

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

export const assetStatusSchema = z.enum(['experimental', 'beta', 'stable', 'deprecated']);
export const uiCategorySchema = z.enum(['effect', 'interaction', 'component', 'layout', 'utility']);
export const blockCategorySchema = z.enum([
  'landing',
  'section',
  'navigation',
  'dashboard',
  'content',
  'auth',
]);

export const uiPreviewSpecSchema = z
  .object({
    mode: z.enum(['live', 'media']),
    activation: z.enum(['visible', 'hover']).default('visible'),
    stageTheme: z.enum(['auto', 'light', 'dark']).default('auto'),
    backdrop: z
      .object({
        light: z.string().min(1),
        dark: z.string().min(1),
      })
      .optional(),
    cover: z.string().min(1).optional(),
    fullPageTrial: z.boolean().default(false),
  })
  .refine((value) => value.mode !== 'media' || Boolean(value.cover), {
    message: 'preview.cover is required when preview.mode is "media"',
    path: ['cover'],
  });

export const presetValueSchema = z.union([z.boolean(), z.number(), z.string()]);
export const presetsMapSchema = z.record(
  z.string().min(1),
  z.record(z.string().min(1), presetValueSchema),
);

export const codeGenSpecSchema = z.object({
  componentName: z.string().min(1),
  coreFactory: z.string().min(1).optional(),
  omitDefaultProps: z.boolean().default(true),
  staticProps: z.record(z.string().min(1), z.unknown()).optional(),
  coreOmitProps: z.array(z.string().min(1)).default(['showToggle']),
  demoMarkup: z.string().optional(),
});

export const propDocSchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  default: z.string().optional(),
  required: z.boolean().default(false),
  description: z.string().min(1),
  scope: z.enum(['both', 'react', 'core']).default('both'),
});

export const accessibilitySchema = z.object({
  reducedMotion: z.string().min(5, 'reducedMotion behavior must be documented'),
  notes: z.string().optional(),
});

export const uiAssetMetaSchema = z.object({
  slug: z.string().regex(SLUG_REGEX, 'slug must be kebab-case'),
  title: z.string().min(1),
  description: z.string().min(10),
  category: uiCategorySchema,
  tags: z.array(z.string().min(1)).min(1),
  status: assetStatusSchema,
  order: z.number().int().default(100),
  featured: z.boolean().default(false),
  addedAt: z.string().regex(DATE_REGEX, 'addedAt must be YYYY-MM-DD').optional(),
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
  preview: uiPreviewSpecSchema,
  controls: z.array(controlSchema).default([]),
  presetControlKey: z.string().min(1).default('preset'),
  presets: presetsMapSchema.optional(),
  codeGen: codeGenSpecSchema.optional(),
  props: z.array(propDocSchema).default([]),
  accessibility: accessibilitySchema,
  locales: localesOverlaySchema.optional(),
});

export const blockPreviewSpecSchema = z.object({
  cover: z.string().min(1).optional(),
  defaultViewport: z.enum(['desktop', 'tablet', 'mobile']).default('desktop'),
  minHeight: z.number().int().min(280).max(1600).default(620),
  fullPage: z.boolean().default(false),
  stageTheme: z.enum(['auto', 'light', 'dark']).default('auto'),
});

export const blockAssetMetaSchema = z.object({
  slug: z.string().regex(SLUG_REGEX, 'slug must be kebab-case'),
  title: z.string().min(1),
  description: z.string().min(10),
  category: blockCategorySchema,
  tags: z.array(z.string().min(1)).min(1),
  status: assetStatusSchema,
  order: z.number().int().default(100),
  featured: z.boolean().default(false),
  addedAt: z.string().regex(DATE_REGEX, 'addedAt must be YYYY-MM-DD').optional(),
  authors: z.array(authorSchema).min(1),
  dependencies: z.array(z.string().min(1)).default([]),
  registryDependencies: z.array(z.string().min(1)).default([]),
  preview: blockPreviewSpecSchema,
  accessibility: accessibilitySchema,
  locales: localesOverlaySchema.optional(),
});

export const labMetaSchema = z.object({
  slug: z.string().regex(SLUG_REGEX, 'slug must be kebab-case'),
  title: z.string().min(1),
  description: z.string().min(10),
  tags: z.array(z.string().min(1)).min(1),
  authors: z.array(authorSchema).min(1),
  createdAt: z.string().regex(DATE_REGEX, 'createdAt must be YYYY-MM-DD'),
  order: z.number().int().default(100),
  featured: z.boolean().default(false),
  entry: z.string().min(1).default('./index.html'),
  cover: z.string().min(1),
  aspectRatio: z.string().optional(),
  locales: localesOverlaySchema.optional(),
});

export const shadcnRegistryFileSchema = z.object({
  path: z.string().min(1),
  target: z.string().min(1),
  type: z.enum([
    'registry:ui',
    'registry:lib',
    'registry:component',
    'registry:hook',
    'registry:block',
  ]),
  content: z.string().min(1),
});

export const shadcnRegistryItemTypeSchema = z.enum([
  'registry:ui',
  'registry:lib',
  'registry:block',
]);

export const shadcnRegistryItemSchema = z.object({
  $schema: z.literal('https://ui.shadcn.com/schema/registry-item.json'),
  name: z.string().regex(SLUG_REGEX),
  type: shadcnRegistryItemTypeSchema,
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
      type: shadcnRegistryItemTypeSchema,
      title: z.string().min(1),
      description: z.string().min(1),
      dependencies: z.array(z.string()),
      registryDependencies: z.array(z.string()),
    }),
  ),
});

export type Author = z.infer<typeof authorSchema>;
export type ControlSpec = z.infer<typeof controlSchema>;
export type AssetStatus = z.infer<typeof assetStatusSchema>;
export type UiCategory = z.infer<typeof uiCategorySchema>;
export type BlockCategory = z.infer<typeof blockCategorySchema>;
export type UiPreviewSpec = z.infer<typeof uiPreviewSpecSchema>;
export type BlockPreviewSpec = z.infer<typeof blockPreviewSpecSchema>;
export type CodeGenSpec = z.infer<typeof codeGenSpecSchema>;
export type PropDocSpec = z.infer<typeof propDocSchema>;
export type UiAssetMeta = z.infer<typeof uiAssetMetaSchema>;
export type BlockAssetMeta = z.infer<typeof blockAssetMetaSchema>;
export type LabMeta = z.infer<typeof labMetaSchema>;
export type ShadcnRegistryFile = z.infer<typeof shadcnRegistryFileSchema>;
export type ShadcnRegistryItem = z.infer<typeof shadcnRegistryItemSchema>;
export type ShadcnRegistryIndex = z.infer<typeof shadcnRegistryIndexSchema>;

export interface UiPreviewComponentProps {
  theme?: 'light' | 'dark';
  active?: boolean;
  surface?: 'card' | 'stage';
  resetSignal?: number;
}

export interface AssetBundleMetrics {
  coreGzipBytes?: number;
  reactGzipBytes?: number;
}

export interface SearchIndexItem {
  id: string;
  kind: 'ui' | 'design' | 'lab' | 'work' | 'doc';
  title: string;
  description: string;
  href: string;
  categoryLabel: string;
  tags: string[];
  badge?: string;
}

export const UI_CATEGORY_LABELS: Record<UiCategory, string> = {
  effect: '视觉动效',
  interaction: '交互原语',
  component: '界面组件',
  layout: '布局结构',
  utility: '基础工具',
};

export const BLOCK_CATEGORY_LABELS: Record<BlockCategory, string> = {
  landing: '着陆页设计',
  section: '页面区块',
  navigation: '导航与页眉',
  dashboard: '应用界面',
  content: '内容与展示',
  auth: '登录与表单',
};

export const ASSET_STATUS_LABELS: Record<AssetStatus, string> = {
  experimental: '实验性',
  beta: '测试版',
  stable: '稳定版',
  deprecated: '已废弃',
};

export const PACKAGE_MANAGERS = ['pnpm', 'npm', 'yarn', 'bun'] as const;
export type PackageManager = (typeof PACKAGE_MANAGERS)[number];

export function formatPackageAddCommand(pm: PackageManager, pkg: string): string {
  switch (pm) {
    case 'npm':
      return `npm install ${pkg}`;
    case 'yarn':
      return `yarn add ${pkg}`;
    case 'bun':
      return `bun add ${pkg}`;
    default:
      return `pnpm add ${pkg}`;
  }
}

export function formatShadcnAddCommand(pm: PackageManager, registryUrl: string): string {
  switch (pm) {
    case 'pnpm':
      return `pnpm dlx shadcn@latest add ${registryUrl}`;
    case 'yarn':
      return `yarn dlx shadcn@latest add ${registryUrl}`;
    case 'bun':
      return `bunx --bun shadcn@latest add ${registryUrl}`;
    default:
      return `npx shadcn@latest add ${registryUrl}`;
  }
}

export function formatBytesKb(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} kB`;
}

export function resolvePresetControlValues(
  meta: Pick<UiAssetMeta, 'controls' | 'presetControlKey' | 'presets'>,
  currentValues: Record<string, unknown>,
  nextPreset: string,
): Record<string, unknown> {
  const presetKey = meta.presetControlKey || 'preset';
  const presetProfile = meta.presets?.[nextPreset];
  if (!presetProfile) {
    return {
      ...currentValues,
      [presetKey]: nextPreset,
    };
  }

  return {
    ...currentValues,
    [presetKey]: nextPreset,
    ...presetProfile,
  };
}

function serializeJsValue(value: unknown, indent = 0): string {
  if (typeof value === 'string') {
    return `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (value === null) return 'null';
  if (Array.isArray(value)) {
    return `[${value.map((item) => serializeJsValue(item, indent)).join(', ')}]`;
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).filter(
      ([, v]) => v !== undefined,
    );
    if (entries.length === 0) return '{}';
    const parts = entries.map(([k, v]) => `${k}: ${serializeJsValue(v, indent)}`);
    return `{ ${parts.join(', ')} }`;
  }
  return String(value);
}

function formatJsxProp(key: string, value: unknown): string {
  if (typeof value === 'string') {
    return `${key}="${value.replaceAll('"', '&quot;')}"`;
  }
  if (typeof value === 'boolean') {
    return value ? `${key}` : `${key}={false}`;
  }
  return `${key}={${serializeJsValue(value)}}`;
}

export function generateLiveUsageCode(
  meta: Pick<
    UiAssetMeta,
    'slug' | 'adapters' | 'controls' | 'presetControlKey' | 'presets' | 'codeGen'
  >,
  currentValues: Record<string, unknown>,
  channel: 'react' | 'core' = 'react',
): string {
  const codeGen = meta.codeGen;
  const componentName =
    codeGen?.componentName ??
    meta.slug
      .split('-')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join('');

  const presetKey = meta.presetControlKey || 'preset';
  const activePreset =
    typeof currentValues[presetKey] === 'string' ? (currentValues[presetKey] as string) : undefined;
  const activePresetProfile = activePreset ? meta.presets?.[activePreset] : undefined;
  const omitDefaultProps = codeGen?.omitDefaultProps ?? true;
  const controlDefaults = new Map<string, unknown>();
  for (const control of meta.controls) {
    controlDefaults.set(control.key, control.default);
  }

  const effectiveEntries: Array<[string, unknown]> = [];
  const emittedKeys = new Set<string>();

  for (const control of meta.controls) {
    const value = currentValues[control.key];
    if (value === undefined) continue;

    if (control.key === presetKey) {
      if (!omitDefaultProps || value !== control.default) {
        effectiveEntries.push([control.key, value]);
        emittedKeys.add(control.key);
      }
      continue;
    }

    const baseline =
      activePresetProfile && control.key in activePresetProfile
        ? activePresetProfile[control.key]
        : controlDefaults.get(control.key);

    if (!omitDefaultProps || value !== baseline) {
      effectiveEntries.push([control.key, value]);
      emittedKeys.add(control.key);
    }
  }

  if (codeGen?.staticProps) {
    for (const [key, value] of Object.entries(codeGen.staticProps)) {
      if (!emittedKeys.has(key) && value !== undefined) {
        effectiveEntries.push([key, value]);
        emittedKeys.add(key);
      }
    }
  }

  if (channel === 'core') {
    const coreSlug = meta.adapters.core ?? meta.slug;
    const factoryName = codeGen?.coreFactory ?? `create${componentName}`;
    const coreOmit = new Set(codeGen?.coreOmitProps ?? ['showToggle']);
    const coreEntries = effectiveEntries.filter(([key]) => !coreOmit.has(key));
    const optionsLines = coreEntries.map(([key, val]) => `  ${key}: ${serializeJsValue(val)},`);

    if (optionsLines.length === 0) {
      return [
        `import { ${factoryName} } from '@solstice-ui/core/${coreSlug}';`,
        '',
        `const controller = ${factoryName}();`,
        'controller.start();',
      ].join('\n');
    }

    return [
      `import { ${factoryName} } from '@solstice-ui/core/${coreSlug}';`,
      '',
      `const controller = ${factoryName}({`,
      ...optionsLines,
      '});',
      'controller.start();',
    ].join('\n');
  }

  const reactSlug = meta.adapters.react ?? meta.slug;
  const jsxProps = effectiveEntries.map(([key, val]) => `        ${formatJsxProp(key, val)}`);
  const componentElement =
    jsxProps.length === 0
      ? `      <${componentName} />`
      : [`      <${componentName}`, ...jsxProps, '      />'].join('\n');

  const demoMarkup = codeGen?.demoMarkup
    ? codeGen.demoMarkup
        .trim()
        .split('\n')
        .map((line) => `      ${line}`)
        .join('\n')
    : null;

  return [
    `import { ${componentName} } from '@solstice-ui/react/${reactSlug}';`,
    '',
    'export function Example() {',
    '  return (',
    '    <main>',
    componentElement,
    ...(demoMarkup ? [demoMarkup] : []),
    '    </main>',
    '  );',
    '}',
  ].join('\n');
}
