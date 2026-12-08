import { existsSync } from 'node:fs';

const isCi = process.env.CI === 'true';
const isDisabled = process.env.HUSKY === '0';
const hasGitDirectory = existsSync('.git');

if (!(isCi || isDisabled) && hasGitDirectory) {
  const { default: husky } = await import('husky');
  const message = husky();
  if (message) {
    console.info(message);
  }
}
