import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'winter-snow/index': 'src/winter-snow/index.tsx',
  },
  format: ['esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  treeshake: true,
  banner: {
    js: "'use client';",
  },
  external: ['react', 'react-dom', '@solstice-ui/core'],
});
