import { defineConfig, mergeConfig } from 'vitest/config';

import baseConfig from './config/vite/vitest.config.base.ts';

export default mergeConfig(baseConfig, defineConfig({}));
