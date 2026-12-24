import { pinRepository } from '#cross-repository/domain/pin-repository/pin-repository.ts';

const transition = (operation: string, args: ReadonlyArray<[string, string]>) => ({
  operation,
  command: [operation, ...args.map(([name, value]) => `--${name}=${value}`)].join(' '),
  arguments: args.map(([name, value]) => ({ name, value, token: `--${name}=${value}` })),
});

const CONSENT = 'rdd.review-integration.consent/v3';
const accepts = (operation: string): boolean => operation !== 'review.capabilities';
const facts = { accepts, consentSchema: CONSENT };

describe('pinRepository', () => {
  it('adds the repository to every transition, in its command line and in its arguments', () => {
    const body = {
      next: { kind: 'execute', ...transition('review.status', [['lineage', 'L1']]) },
      collect: { inputs: [transition('review.capture-result', [['lineage', 'L1']])] },
    };

    expect(pinRepository(body, 'service-b', facts)).toEqual({
      next: {
        kind: 'execute',
        operation: 'review.status',
        command: 'review.status --lineage=L1 --repository=service-b',
        arguments: [
          { name: 'lineage', value: 'L1', token: '--lineage=L1' },
          { name: 'repository', value: 'service-b', token: '--repository=service-b' },
        ],
      },
      collect: {
        inputs: [
          {
            operation: 'review.capture-result',
            command: 'review.capture-result --lineage=L1 --repository=service-b',
            arguments: [
              { name: 'lineage', value: 'L1', token: '--lineage=L1' },
              { name: 'repository', value: 'service-b', token: '--repository=service-b' },
            ],
          },
        ],
      },
    });
  });

  it('leaves a transition that already names a repository and one the operation does not accept', () => {
    const named = transition('review.status', [['repository', 'other']]);
    const refused = transition('review.capabilities', []);

    expect(pinRepository({ a: named, b: refused }, 'service-b', facts)).toEqual({ a: named, b: refused });
  });

  it('names the repository in the headline of a consent envelope', () => {
    const body = {
      schema: CONSENT,
      headline: 'A review is needed',
      choices: [{ answer: 'granted', invocation: transition('review.start', [['consent', 'granted']]) }],
    };

    expect(pinRepository(body, 'service-b', facts)).toMatchObject({
      headline: 'A review is needed (service-b)',
      choices: [{ invocation: { command: 'review.start --consent=granted --repository=service-b' } }],
    });
  });

  it('pins a stop continuation given as a bare command array', () => {
    const body = { stop: { continuation: { kind: 'command', command: ['mode', 'enable', '--scope', 'clone'] } } };

    expect(pinRepository(body, 'service-b', facts)).toEqual({
      stop: {
        continuation: { kind: 'command', command: ['mode', 'enable', '--scope', 'clone', '--repository', 'service-b'] },
      },
    });
  });

  it('leaves a bare command array whose verb takes no repository', () => {
    const body = { continuation: { kind: 'command', command: ['capabilities'] } };

    expect(pinRepository(body, 'service-b', facts)).toEqual(body);
  });

  it('returns a body without transitions unchanged', () => {
    const body = { schema: 'rdd.review-repositories/v1', repositories: [{ name: 'a' }], count: 1, none: null };

    expect(pinRepository(body, 'service-b', facts)).toEqual(body);
  });
});
