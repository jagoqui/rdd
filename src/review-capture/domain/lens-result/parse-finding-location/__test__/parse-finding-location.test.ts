import { parseFindingLocation } from '#review-capture/domain/lens-result/parse-finding-location/parse-finding-location.ts';

describe('parseFindingLocation', () => {
  it.each([
    ['internal/a.go:7', 'internal/a.go', 7, 7],
    ['internal/a.go:7-7', 'internal/a.go', 7, 7],
    ['internal/a.go:7-9', 'internal/a.go', 7, 9],
    ['a.go:1', 'a.go', 1, 1],
    ['docs/naïve guide.md:12', 'docs/naïve guide.md', 12, 12],
  ])('parses %s', (location, path, startLine, endLine) => {
    expect(parseFindingLocation(location)).toEqual({ kind: 'parsed', span: { path, startLine, endLine } });
  });

  it.each([
    ['', 'expected_path_and_line'],
    ['tracked.txt', 'expected_path_and_line'],
    [':7', 'expected_path_and_line'],
    ['a.go:', 'expected_path_and_line'],
    ['a.go:0', 'line_not_positive'],
    ['a.go:-3', 'line_not_positive'],
    ['a.go:7-0', 'line_not_positive'],
    ['a.go:5-3', 'range_not_ascending'],
    ['a.go:7-', 'line_not_integer'],
    ['a.go:abc', 'line_not_integer'],
    ['a.go:1-2-3', 'line_not_integer'],
    ['internal/a.go:7-9,10', 'line_not_integer'],
    ['internal/a.go:7:/home/private/repo.go', 'line_not_integer'],
    ['a.go:99999999999999999999', 'line_overflows_integer'],
    ['C:/tracked.txt:1', 'path_not_relative'],
    ['c:/tracked.txt:1', 'path_not_relative'],
    ['/tracked.txt:1', 'path_not_canonical'],
    ['../tracked.txt:1', 'path_not_canonical'],
    ['./a.go:1', 'path_not_canonical'],
    ['a//b.go:1', 'path_not_canonical'],
    ['internal:../private/a.go:7-9', 'path_not_canonical'],
    ['a\\b.go:1', 'path_not_canonical'],
  ])('refuses %j as %s', (location, reason) => {
    expect(parseFindingLocation(location)).toEqual({ kind: 'invalid', reason });
  });
});
