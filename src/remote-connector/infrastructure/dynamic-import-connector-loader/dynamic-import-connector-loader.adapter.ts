import { pathToFileURL } from 'node:url';

import type { ConnectorModuleLoader } from '#remote-connector/application/ports/connector-module-loader.port.ts';

// `import()` takes a URL: a Windows path such as `C:\x.mjs` would read as the scheme `c:`, so a path is turned into a
// file URL first. The reference was already checked to be absolute or a file URL; nothing here resolves a name.
export const createDynamicImportConnectorLoader = (): ConnectorModuleLoader => ({
  load: async ({ location, isUrl }) => import(isUrl ? location : pathToFileURL(location).href),
});
