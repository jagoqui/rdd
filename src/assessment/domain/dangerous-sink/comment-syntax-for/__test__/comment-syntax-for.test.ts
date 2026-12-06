import { commentSyntaxFor } from '#assessment/domain/dangerous-sink/comment-syntax-for/comment-syntax-for.ts';

describe('commentSyntaxFor', () => {
  it.each([
    'Dockerfile',
    'src/DOCKERFILE',
    'Makefile',
    'CMakeLists.txt',
    '.env',
    'config/.env.local',
    'requirements.txt',
    'requirements-dev.txt',
  ])('treats the special file %s as hash comments', (path) => {
    expect(commentSyntaxFor(path)).toBe('hash');
  });

  it.each([
    'run.sh',
    'run.BASH',
    'run.zsh',
    'run.py',
    'run.rb',
    'run.ps1',
    'ci.yaml',
    'ci.yml',
    'a.toml',
    'main.tf',
    'flake.nix',
  ])('treats %s as hash comments', (path) => {
    expect(commentSyntaxFor(path)).toBe('hash');
  });

  it.each(['query.sql', 'init.lua', 'Main.hs', 'pkg.adb', 'pkg.ADS'])('treats %s as dash comments', (path) => {
    expect(commentSyntaxFor(path)).toBe('dash');
  });

  it.each([
    'a.c',
    'a.cpp',
    'a.h',
    'A.cs',
    'a.go',
    'A.java',
    'a.js',
    'a.jsx',
    'a.kt',
    'a.kts',
    'a.php',
    'a.rs',
    'a.swift',
    'a.TS',
    'a.tsx',
    'a.scala',
    'a.dart',
  ])('treats %s as slash comments', (path) => {
    expect(commentSyntaxFor(path)).toBe('slash');
  });

  it.each(['notes.txt', 'README.md', 'data.bin', 'plain', 'requirements.cfgx', 'requirements-dev.md'])(
    'does not recognize the language of %s',
    (path) => {
      expect(commentSyntaxFor(path)).toBe('unknown');
    },
  );
});
