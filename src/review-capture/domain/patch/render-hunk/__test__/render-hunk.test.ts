import { formatHunkHeader } from '#review-capture/domain/patch/format-hunk-header/format-hunk-header.ts';
import { renderHunk } from '#review-capture/domain/patch/render-hunk/render-hunk.ts';

vi.mock('#review-capture/domain/patch/format-hunk-header/format-hunk-header.ts');

describe('renderHunk', () => {
  beforeEach(() => {
    vi.mocked(formatHunkHeader).mockReturnValue('@@ header @@');
  });

  it('writes the header, the removed lines, then the added lines', () => {
    const hunk = { oldStart: 1, oldCount: 2, newStart: 1, newCount: 1, removed: ['a\n', 'b\n'], added: ['c\n'] };

    expect(renderHunk(hunk)).toBe('@@ header @@\n-a\n-b\n+c\n');
    expect(formatHunkHeader).toHaveBeenCalledWith(hunk);
  });

  it('marks a removed last line that has no newline', () => {
    const hunk = { oldStart: 1, oldCount: 1, newStart: 1, newCount: 1, removed: ['b'], added: ['b\n'] };

    expect(renderHunk(hunk)).toBe('@@ header @@\n-b\n\\ No newline at end of file\n+b\n');
  });

  it('marks an added last line that has no newline', () => {
    const hunk = { oldStart: 1, oldCount: 1, newStart: 1, newCount: 1, removed: ['b\n'], added: ['b'] };

    expect(renderHunk(hunk)).toBe('@@ header @@\n-b\n+b\n\\ No newline at end of file\n');
  });

  it('keeps a carriage return inside the line', () => {
    const hunk = { oldStart: 1, oldCount: 0, newStart: 1, newCount: 1, removed: [], added: ['x\r\n'] };

    expect(renderHunk(hunk)).toBe('@@ header @@\n+x\r\n');
  });
});
