import type { TransitionCommand, TransitionInput } from '#shared/domain/transition/transition.model.ts';

const SAFE_SHELL_WORD = /^[\w@%+=:,./-]+$/u;

const shellWord = (word: string): string => (SAFE_SHELL_WORD.test(word) ? word : `'${word.replaceAll("'", "'\\''")}'`);

// Tokens are `--name=value` (PRD §8.1): no binary name and no client --cwd.
export const buildTransition = (operation: string, inputs: ReadonlyArray<TransitionInput>): TransitionCommand => {
  const args = inputs.map(({ name, value }) => ({ name, value, token: `--${name}=${value}` }));
  return {
    operation,
    command: [operation, ...args.map(({ token }) => shellWord(token))].join(' '),
    arguments: args,
  };
};
