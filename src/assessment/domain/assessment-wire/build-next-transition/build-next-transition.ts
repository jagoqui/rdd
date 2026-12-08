import { REVIEW_CONTRACT_ID, STATUS_OPERATION } from '#assessment/domain/assessment-wire/assessment-wire.constants.ts';
import type {
  NextTransition,
  NextTransitionRequest,
  TransitionArgument,
} from '#assessment/domain/assessment-wire/assessment-wire.model.ts';

const SAFE_SHELL_WORD = /^[\w@%+=:,./-]+$/u;

const shellWord = (word: string): string => (SAFE_SHELL_WORD.test(word) ? word : `'${word.replaceAll("'", "'\\''")}'`);

const argument = (name: string, value: string): TransitionArgument => ({ name, value, token: `--${name}=${value}` });

const argumentsFor = ({ agent, baseRef }: NextTransitionRequest): ReadonlyArray<TransitionArgument> => [
  argument('contract', REVIEW_CONTRACT_ID),
  ...(agent === undefined ? [] : [argument('agent', agent)]),
  argument('next-transition', 'true'),
  ...(baseRef === undefined ? [] : [argument('base-ref', baseRef), argument('committed-only', 'true')]),
];

// The workspace is fixed at server start (PRD §8.1), so the rendered tokens carry no --cwd and no binary name.
export const buildNextTransition = (request: NextTransitionRequest): NextTransition => {
  const tokens = argumentsFor(request);
  return {
    operation: STATUS_OPERATION,
    command: [STATUS_OPERATION, ...tokens.map(({ token }) => shellWord(token))].join(' '),
    arguments: tokens,
  };
};
