import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'winter-snow/index': 'src/winter-snow/index.tsx',
    'spring-petals/index': 'src/spring-petals/index.tsx',
    'summer-fireflies/index': 'src/summer-fireflies/index.tsx',
    'autumn-leaves/index': 'src/autumn-leaves/index.tsx',
  },
  format: ['esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  treeshake: false,
  banner: {
    js: "'use client';",
  },
  external: ['react', 'react-dom', '@solstice-ui/core'],
});
