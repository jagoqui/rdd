import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: { 'rdd-mcp': 'src/main.ts' },
  format: 'esm',
  platform: 'node',
  target: 'node24',
  outDir: 'dist',
  clean: true,
  dts: false,
  fixedExtension: false,
  sourcemap: false,
});
