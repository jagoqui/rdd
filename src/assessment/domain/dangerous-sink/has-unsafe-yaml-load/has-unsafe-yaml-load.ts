const YAML_LOAD_CALL = /\byaml\.load\s*\(/g;

const SAFE_YAML_LOADER_ARGUMENT = /\bLoader\s*=\s*(?:yaml\.)?C?SafeLoader\b/;

const findCallEnd = (line: string, start: number): number => {
  let depth = 1;
  for (let index = start; index < line.length; index += 1) {
    depth += line[index] === '(' ? 1 : 0;
    depth -= line[index] === ')' ? 1 : 0;
    if (depth === 0) {
      return index;
    }
  }
  return line.length;
};

export const hasUnsafeYamlLoad = (line: string): boolean =>
  [...line.matchAll(YAML_LOAD_CALL)].some((call) => {
    const start = call.index + call[0].length;
    return !SAFE_YAML_LOADER_ARGUMENT.test(line.slice(start, findCallEnd(line, start)));
  });
