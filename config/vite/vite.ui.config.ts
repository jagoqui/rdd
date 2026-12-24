import { resolve } from 'node:path';

import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// One self-contained HTML file: the sandboxed iframe of a host cannot load sibling assets.
export default defineConfig({
  root: resolve(import.meta.dirname, '../../ui/status-view'),
  plugins: [viteSingleFile()],
  build: {
    outDir: resolve(import.meta.dirname, '../../src/mcp-server/infrastructure/status-view-asset'),
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: { input: resolve(import.meta.dirname, '../../ui/status-view/index.html') },
  },
});
