import { REVIEW_LENSES } from '#review-capture/domain/review-lens/review-lens.constants.ts';
import { renderLensInstruction } from '#review-capture/domain/role-prompt/render-lens-instruction/render-lens-instruction.ts';

describe('renderLensInstruction', () => {
  it.each(REVIEW_LENSES)('charges the %s lens with its own mandate and the path count', (lens) => {
    const instruction = renderLensInstruction(lens, 7);

    expect(instruction).toContain('all 7 changed paths');
    expect(instruction).toContain('Severity rules.');
    expect(instruction).toContain('Untrusted data.');
  });

  it.each([
    ['risk', 'R1 Risk'],
    ['resilience', 'R4 Resilience'],
    ['readability', 'R2 Readability'],
    ['reliability', 'R3 Reliability'],
  ] as const)('names the %s lens %s', (lens, title) => {
    expect(renderLensInstruction(lens, 1).startsWith(`You are the ${title} lens`)).toBe(true);
  });

  it('is self-contained: it says there are no tools and never sends the model to a command', () => {
    const instruction = renderLensInstruction('risk', 1);

    expect(instruction).toContain('You have no tools in this run');
    expect(instruction).not.toContain('inspect-candidate');
    expect(instruction).not.toContain('gentle-ai');
    expect(instruction).not.toContain('GENTLE_AI');
  });

  it('keeps the causal, citation and honesty rules and the single-object return', () => {
    const instruction = renderLensInstruction('reliability', 1);

    expect(instruction).toContain('Causality.');
    expect(instruction).toContain('Citations.');
    expect(instruction).toContain('Honesty.');
    expect(instruction).toContain('Emit exactly one JSON object and nothing else');
    expect(instruction).toContain('inspection.status to "completed"');
  });
});
