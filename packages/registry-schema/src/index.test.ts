import { describe, expect, it } from 'vitest';
import {
  expandRegistryDependencies,
  rewriteBlockSolsticeImports,
  rewriteUiSolsticeImports,
} from './bundler';
import {
  blockAssetMetaSchema,
  formatPackageAddCommand,
  formatShadcnAddCommand,
  generateLiveUsageCode,
  labMetaSchema,
  resolvePresetControlValues,
  uiAssetMetaSchema,
} from './index';

describe('registry schemas (V2)', () => {
  it('accepts valid UI asset metadata with preview contract, presets, codeGen, and props', () => {
    const parsed = uiAssetMetaSchema.parse({
      slug: 'winter-snow',
      title: 'Winter Snow',
      description: 'Ambient falling snow with 1D heightfield accumulation and edge frost.',
      category: 'effect',
      tags: ['canvas', 'particles'],
      status: 'stable',
      order: 40,
      featured: true,
      authors: [{ name: 'Solstice Team', github: 'solstice-ui' }],
      adapters: { core: 'winter-snow', react: 'winter-snow' },
      preview: {
        mode: 'live',
        activation: 'visible',
        stageTheme: 'auto',
        fullPageTrial: true,
      },
      controls: [
        {
          key: 'preset',
          label: '氛围预设',
          type: 'select',
          default: 'balanced',
          options: [
            { label: '克制', value: 'subtle' },
            { label: '均衡', value: 'balanced' },
            { label: '氛围感', value: 'festive' },
          ],
        },
        {
          key: 'density',
          label: '密度',
          type: 'range',
          default: 85,
          min: 20,
          max: 240,
          step: 5,
        },
      ],
      presets: {
        subtle: { density: 46 },
        balanced: { density: 85 },
        festive: { density: 150 },
      },
      codeGen: {
        componentName: 'WinterSnow',
        coreFactory: 'createWinterSnow',
      },
      props: [
        {
          name: 'density',
          type: 'number',
          default: '85',
          description: '雪花粒子密度',
        },
      ],
      accessibility: {
        reducedMotion: 'Pauses automatically when prefers-reduced-motion is enabled.',
      },
    });
    expect(parsed.slug).toBe('winter-snow');
    expect(parsed.order).toBe(40);
    expect(parsed.preview.mode).toBe('live');
  });

  it('rejects UI asset with media preview mode and missing cover', () => {
    expect(() =>
      uiAssetMetaSchema.parse({
        slug: 'static-demo',
        title: 'Static Demo',
        description: 'Media preview mode without a cover path should be rejected.',
        category: 'component',
        tags: ['ui'],
        status: 'beta',
        authors: [{ name: 'Test', github: 'test' }],
        adapters: { react: 'static-demo' },
        preview: { mode: 'media' },
        accessibility: { reducedMotion: 'No continuous motion.' },
      }),
    ).toThrow();
  });

  it('rejects UI asset metadata with no adapters', () => {
    expect(() =>
      uiAssetMetaSchema.parse({
        slug: 'empty-asset',
        title: 'Empty',
        description: 'Missing adapter declarations should fail validation.',
        category: 'effect',
        tags: ['test'],
        status: 'experimental',
        authors: [{ name: 'Test', github: 'test' }],
        adapters: {},
        preview: { mode: 'live' },
        accessibility: { reducedMotion: 'Static fallback.' },
      }),
    ).toThrow();
  });

  it('validates block/web-design asset metadata with or without static cover', () => {
    const block = blockAssetMetaSchema.parse({
      slug: 'seasonal-product-hero',
      title: '节气产品首屏',
      description: '基于标准 shadcn 语义变量与 Solstice 氛围表面构建的响应式产品首屏区块。',
      category: 'landing',
      tags: ['hero', 'shadcn', 'landing'],
      status: 'stable',
      order: 10,
      featured: true,
      authors: [{ name: 'Solstice Team', github: 'solstice-ui-org' }],
      dependencies: ['lucide-react'],
      registryDependencies: ['button', 'badge', 'solstice:winter-snow'],
      preview: {
        defaultViewport: 'desktop',
        minHeight: 680,
        fullPage: false,
      },
      accessibility: {
        reducedMotion: '尊重 prefers-reduced-motion，关闭装饰动效后静态布局完全可用。',
      },
    });
    expect(block.category).toBe('landing');
    expect(block.preview.stageTheme).toBe('auto');
    expect(block.preview.cover).toBeUndefined();
  });

  it('validates offline lab metadata', () => {
    const lab = labMetaSchema.parse({
      slug: 'aurora-ribbons',
      title: 'Aurora Ribbons',
      description: 'Self-contained HTML5 canvas aurora light simulation.',
      tags: ['canvas', 'generative'],
      authors: [{ name: 'Solstice Team', github: 'solstice-ui' }],
      createdAt: '2026-12-05',
      cover: './cover.svg',
    });
    expect(lab.entry).toBe('./index.html');
    expect(lab.order).toBe(100);
  });
});

describe('preset sync, live codeGen, and package manager formatting', () => {
  const sampleMeta = uiAssetMetaSchema.parse({
    slug: 'winter-snow',
    title: 'Winter Snow',
    description: 'Falling snow particles and heightfield snow pile.',
    category: 'effect',
    tags: ['canvas'],
    status: 'stable',
    authors: [{ name: 'Solstice', github: 'solstice-ui-org' }],
    adapters: { core: 'winter-snow', react: 'winter-snow' },
    preview: { mode: 'live', fullPageTrial: true },
    controls: [
      {
        key: 'preset',
        label: '预设',
        type: 'select',
        default: 'balanced',
        options: [
          { label: '克制', value: 'subtle' },
          { label: '均衡', value: 'balanced' },
          { label: '氛围感', value: 'festive' },
        ],
      },
      { key: 'density', label: '密度', type: 'range', default: 85, min: 20, max: 240, step: 5 },
      { key: 'showToggle', label: '开关', type: 'boolean', default: true },
    ],
    presets: {
      subtle: { density: 46 },
      balanced: { density: 85 },
      festive: { density: 150 },
    },
    codeGen: {
      componentName: 'WinterSnow',
      coreFactory: 'createWinterSnow',
      staticProps: { storageKey: 'solstice-winter-snow' },
    },
    accessibility: { reducedMotion: 'Pauses when reduced motion is enabled.' },
  });

  it('syncs control values when switching presets', () => {
    const next = resolvePresetControlValues(
      sampleMeta,
      { preset: 'balanced', density: 85, showToggle: true },
      'festive',
    );
    expect(next).toEqual({ preset: 'festive', density: 150, showToggle: true });
  });

  it('omits redundant preset-matching props in live React JSX and emits manual overrides', () => {
    const presetOnly = generateLiveUsageCode(
      sampleMeta,
      { preset: 'festive', density: 150, showToggle: true },
      'react',
    );
    expect(presetOnly).toContain('preset="festive"');
    expect(presetOnly).not.toContain('density={150}');

    const overridden = generateLiveUsageCode(
      sampleMeta,
      { preset: 'festive', density: 200, showToggle: false },
      'react',
    );
    expect(overridden).toContain('preset="festive"');
    expect(overridden).toContain('density={200}');
    expect(overridden).toContain('showToggle={false}');

    const coreCode = generateLiveUsageCode(
      sampleMeta,
      { preset: 'festive', density: 200, showToggle: false },
      'core',
    );
    expect(coreCode).toContain('createWinterSnow({');
    expect(coreCode).toContain('density: 200');
    expect(coreCode).not.toContain('showToggle');
  });

  it('formats commands across pnpm, npm, yarn, and bun', () => {
    expect(formatPackageAddCommand('pnpm', '@solstice-ui/react')).toBe(
      'pnpm add @solstice-ui/react',
    );
    expect(formatPackageAddCommand('npm', '@solstice-ui/react')).toBe(
      'npm install @solstice-ui/react',
    );
    expect(formatShadcnAddCommand('pnpm', 'https://example.com/r/a.json')).toBe(
      'pnpm dlx shadcn@latest add https://example.com/r/a.json',
    );
    expect(formatShadcnAddCommand('bun', 'https://example.com/r/a.json')).toBe(
      'bunx --bun shadcn@latest add https://example.com/r/a.json',
    );
  });
});

describe('bundler import rewriting and dependency expansion', () => {
  it('rewrites UI core imports and block solstice imports cleanly', () => {
    expect(
      rewriteUiSolsticeImports(
        "import { createWinterSnow } from '@solstice-ui/core/winter-snow';",
        'winter-snow',
        'winter-snow',
      ),
    ).toBe("import { createWinterSnow } from '@/lib/solstice-ui/winter-snow';");

    const blockSrc = [
      "import { Button } from '@/components/ui/button';",
      "import { WinterSnow } from '@solstice-ui/react/winter-snow';",
    ].join('\n');
    const rewritten = rewriteBlockSolsticeImports(blockSrc);
    expect(rewritten).toContain("import { Button } from '@/components/ui/button';");
    expect(rewritten).toContain(
      "import { WinterSnow } from '@/components/solstice-ui/winter-snow';",
    );
  });

  it('expands solstice: registryDependencies to absolute registry URLs while keeping shadcn primitives', () => {
    expect(
      expandRegistryDependencies(
        ['button', 'badge', 'solstice:winter-snow'],
        'https://solstice-ui.pages.dev/',
      ),
    ).toEqual(['button', 'badge', 'https://solstice-ui.pages.dev/r/winter-snow.json']);
  });
});
