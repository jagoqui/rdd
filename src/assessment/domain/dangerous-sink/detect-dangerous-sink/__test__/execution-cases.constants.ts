import type { DangerousSinkCase } from './dangerous-sink-case.model.ts';

export const EXECUTION_CASES: ReadonlyArray<DangerousSinkCase> = [
  { id: 'eval', path: 'src/run.ts', positive: 'result = eval(input)', negative: 'result = evaluate(input)' },
  {
    id: 'function-constructor',
    path: 'src/run.js',
    positive: "const run = new Function('a', body);",
    negative: 'const run = (a) => a;',
  },
  {
    id: 'node-vm',
    path: 'src/run.js',
    positive: 'vm.runInNewContext(code, sandbox);',
    negative: 'vm.isContext(sandbox);',
  },
  {
    id: 'php-create-function',
    path: 'src/run.php',
    positive: "$run = create_function('$a', $body);",
    negative: '$run = fn($a) => $a;',
  },
  {
    id: 'ruby-string-eval',
    path: 'src/run.rb',
    positive: 'target.instance_eval("puts 1")',
    negative: 'target.instance_eval { puts 1 }',
  },
  {
    id: 'python-shell',
    path: 'src/run.py',
    positive: 'subprocess.run(command, shell=True)',
    negative: 'subprocess.run(command, shell=False)',
  },
  {
    id: 'python-system-composition',
    path: 'src/run.py',
    positive: 'os.system("rm -rf " + target)',
    negative: 'os.system("rm -rf build")',
  },
  { id: 'php-shell-variable', path: 'src/run.php', positive: 'shell_exec($command);', negative: "shell_exec('ls');" },
  {
    id: 'ruby-interpolated-shell',
    path: 'src/run.rb',
    positive: 'output = `echo #{name}`',
    negative: 'output = `echo hello`',
  },
  {
    id: 'composed-sh-c',
    path: 'src/run.go',
    positive: 'exec.Command("sh", "-c", command)',
    negative: 'exec.Command("sh", "-c", "ls")',
  },
];
