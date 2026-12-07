import { renderSection } from '#review-capture/domain/role-prompt/render-section/render-section.ts';

describe('renderSection', () => {
  it('wraps the body verbatim between its header and footer lines', () => {
    expect(renderSection('HEAD', 'HEAD_END', 'a\nb\n')).toBe('HEAD\na\nb\n\nHEAD_END');
  });
});
