import { defineConfig } from 'tsup';

// Shared @oxog code is bundled, so the published package has no runtime
// dependencies: the JavaScript inlines @oxog/plugin and @oxog/types, and the
// declarations inline the types Pigment's API uses from them.
const OXOG = /^@oxog\//;

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'plugins/index': 'src/plugins/index.ts',
    core: 'src/core-entry.ts',
  },
  format: ['esm', 'cjs'],
  dts: { resolve: [OXOG] },
  splitting: false,
  sourcemap: true,
  clean: true,
  minify: process.env.NODE_ENV === 'production',
  target: 'es2022',
  noExternal: [OXOG],
  banner: {
    js: '/**\n * @oxog/pigment - Terminal styling\n * MIT License - https://pigment.oxog.dev\n */',
  },
});
