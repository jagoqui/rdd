import { isCommentOnlySourceLine } from '#assessment/domain/risk-evidence/is-comment-only-source-line/is-comment-only-source-line.ts';

describe('isCommentOnlySourceLine', () => {
  it.each([
    ['tools/a.go', '// exec.Command("sh")'],
    ['tools/a.go', '   // indented'],
    ['tools/a.go', '/* exec.Command("sh") */'],
    ['tools/a.go', '/* exec.Command("sh")'],
    ['tools/a.go', ' * exec.Command("sh")'],
    ['tools/a.go', ' *\texec'],
    ['tools/a.go', ' *'],
    ['tools/a.go', ' */'],
    ['tools/a.go', '/* closed */   '],
    ['src/a.TS', '// exec(command)'],
    ['tools/a.py', '# subprocess.run(argv)'],
    ['tools/a.sh', '# exec "$@"'],
    ['tools/a.rb', '# exec(command)'],
    ['config/app.yml', '# subprocess.run(argv)'],
    ['requirements.txt', '# subprocess.run(argv)'],
    ['requirements-dev.txt', '# subprocess.run(argv)'],
    ['Dockerfile', '# subprocess.run(argv)'],
    ['build/Makefile', '# exec'],
    ['CMakeLists.txt', '# exec'],
    ['.env', '# exec'],
    ['config/.env.production', '# exec'],
    ['db/query.sql', '-- exec'],
    ['scripts/a.lua', '-- os.execute'],
  ])('treats %s line %o as a comment', (path, line) => {
    expect(isCommentOnlySourceLine(path, line)).toBe(true);
  });

  it.each([
    ['tools/a.go', '*cmd = *exec.Command("sh")'],
    ['tools/a.go', '*/ exec.Command("sh")'],
    ['tools/a.go', '/* run it */ var cmd = exec.Command("sh")'],
    ['tools/a.go', '# exec.Command("sh")'],
    ['tools/a.go', 'var run = exec // spawns'],
    ['src/open.c', '#define OPEN(c) popen(c, "r")'],
    ['src/runner.ts', "#run = () => require('child_process')"],
    ['src/run.rs', '#[allow(unused)] fn g() {}'],
    ['src/run.js', "--i; execSync('ls')"],
    ['tools/a.py', '-- exec'],
    ['db/query.sql', '# exec'],
    ['notes/a.txt', '# subprocess.run(argv)'],
    ['notes/unknown', '// exec'],
    ['tools/a.go', ''],
  ])('does not treat %s line %o as a comment', (path, line) => {
    expect(isCommentOnlySourceLine(path, line)).toBe(false);
  });
});
