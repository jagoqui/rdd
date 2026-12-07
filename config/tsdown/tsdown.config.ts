import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { defineConfig } from 'tsdown';

const RAW_SUFFIX = '?raw';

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
  plugins: [
    {
      name: 'raw-text',
      load: (id) =>
        id.endsWith(RAW_SUFFIX)
          ? {
              code: `export default ${JSON.stringify(readFileSync(resolve(id.slice(0, -RAW_SUFFIX.length)), 'utf8'))};`,
              moduleType: 'js',
            }
          : undefined,
    },
  ],
});
