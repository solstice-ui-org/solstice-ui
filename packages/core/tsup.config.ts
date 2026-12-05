import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'winter-snow/index': 'src/winter-snow/index.ts',
    'spring-petals/index': 'src/spring-petals/index.ts',
    'summer-fireflies/index': 'src/summer-fireflies/index.ts',
    'autumn-leaves/index': 'src/autumn-leaves/index.ts',
  },
  format: ['esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  treeshake: true,
});
