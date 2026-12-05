import { describe, expect, it } from 'vitest';
import { labMetaSchema, uiAssetMetaSchema } from './index';

describe('registry schemas', () => {
  it('accepts valid UI asset metadata with core + react adapters', () => {
    const parsed = uiAssetMetaSchema.parse({
      slug: 'winter-snow',
      title: 'Winter Snow',
      description: 'Ambient falling snow with 1D heightfield accumulation and edge frost.',
      category: 'effect',
      tags: ['canvas', 'particles'],
      status: 'stable',
      authors: [{ name: 'Solstice Team', github: 'solstice-ui' }],
      adapters: { core: 'winter-snow', react: 'winter-snow' },
      accessibility: {
        reducedMotion: 'Pauses automatically when prefers-reduced-motion is enabled.',
      },
    });
    expect(parsed.slug).toBe('winter-snow');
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
        accessibility: { reducedMotion: 'Static fallback.' },
      }),
    ).toThrow();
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
  });
});
