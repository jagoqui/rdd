import { classifyReasonCategory } from '#consent/domain/consent-envelope/classify-reason-category/classify-reason-category.ts';
import { readReasonSignal } from '#consent/domain/consent-envelope/read-reason-signal/read-reason-signal.ts';

vi.mock('#consent/domain/consent-envelope/read-reason-signal/read-reason-signal.ts');

const reasonNamed = (code: string) => ({ code });
const signals = (...found: ReadonlyArray<string | undefined>): void => {
  const queue = [...found];
  vi.mocked(readReasonSignal).mockImplementation(() => queue.shift());
};

describe('classifyReasonCategory', () => {
  it('falls back to behavior without reasons or without a known signal', () => {
    expect(classifyReasonCategory([])).toBe('behavior');

    signals(undefined, 'agent_escalation');

    expect(classifyReasonCategory([reasonNamed('a'), reasonNamed('b')])).toBe('behavior');
  });

  it.each(['auth', 'security', 'payments', 'permissions', 'dangerous_sink'])('classifies %s as security', (signal) => {
    signals(signal);

    expect(classifyReasonCategory([reasonNamed('hot_path')])).toBe('security');
  });

  it('classifies shell or process execution as execution', () => {
    signals('shell_process');

    expect(classifyReasonCategory([reasonNamed('hot_path')])).toBe('execution');
  });

  it('lets a security signal win over an execution signal in any order', () => {
    signals('shell_process', 'auth');

    expect(classifyReasonCategory([reasonNamed('a'), reasonNamed('b')])).toBe('security');
  });
});
