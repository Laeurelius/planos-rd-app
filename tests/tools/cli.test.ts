import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runCrap, runFileLines } from '../../tools/quality/cli.js';
import { listRepoFiles, listSourceFiles } from '../../tools/quality/sources.js';

const project = (): string => {
  const cwd = mkdtempSync(join(tmpdir(), 'cli-'));
  mkdirSync(join(cwd, 'src'));
  mkdirSync(join(cwd, 'coverage'));
  return cwd;
};

const capture = (): { out: string[]; write: (text: string) => void } => {
  const out: string[] = [];
  return { out, write: (text: string): void => { out.push(text); } };
};

const fnSource = 'export function f(a: boolean): number {\n  if (a) { return 1; }\n  return 0;\n}\n';

describe('runCrap', () => {
  it('fails when the coverage report is missing', () => {
    const io = capture();
    expect(runCrap({ cwd: project(), write: io.write })).toBe(1);
    expect(io.out.join('')).toContain('coverage-final.json');
  });

  it('fails and lists offending functions', () => {
    const cwd = project();
    writeFileSync(join(cwd, 'src', 'f.ts'), fnSource);
    writeFileSync(join(cwd, 'coverage', 'coverage-final.json'), '{}');
    const io = capture();
    expect(runCrap({ cwd, write: io.write })).toBe(1);
    expect(io.out.join('')).toContain('f (complexity 2, coverage 0%, CRAP 6.00)');
  });

  it('passes when every function is under the threshold', () => {
    const cwd = project();
    const file = join(cwd, 'src', 'f.ts');
    writeFileSync(file, fnSource);
    const report = { [file]: { statementMap: { '0': { start: { line: 2 }, end: { line: 2 } } }, s: { '0': 1 } } };
    writeFileSync(join(cwd, 'coverage', 'coverage-final.json'), JSON.stringify(report));
    const io = capture();
    expect(runCrap({ cwd, write: io.write })).toBe(0);
    expect(io.out.join('')).toContain('CRAP OK: 1 functions, worst 2.00');
  });
});

describe('runFileLines', () => {
  it('fails listing files with 300 lines or more', () => {
    const cwd = project();
    writeFileSync(join(cwd, 'big.ts'), 'x\n'.repeat(300));
    const io = capture();
    expect(runFileLines({ cwd, write: io.write, listFiles: () => ['big.ts'] })).toBe(1);
    expect(io.out.join('')).toContain('big.ts: 300 lines');
  });

  it('passes when all files are short', () => {
    const cwd = project();
    writeFileSync(join(cwd, 'ok.ts'), 'x\n');
    const io = capture();
    expect(runFileLines({ cwd, write: io.write, listFiles: () => ['ok.ts'] })).toBe(0);
    expect(io.out.join('')).toContain('File length OK: 1 files');
  });
});

describe('listSourceFiles', () => {
  it('lists .ts and .tsx sources recursively, skipping other files and missing roots', () => {
    const cwd = project();
    mkdirSync(join(cwd, 'src', 'ui'));
    writeFileSync(join(cwd, 'src', 'a.ts'), '');
    writeFileSync(join(cwd, 'src', 'ui', 'b.tsx'), '');
    writeFileSync(join(cwd, 'src', 'cts.json'), '');
    writeFileSync(join(cwd, 'src', 'notes.md'), '');
    writeFileSync(join(cwd, 'src', 'shortcuts'), '');
    const found = listSourceFiles([join(cwd, 'src'), join(cwd, 'nope')]).map((p) => p.slice(cwd.length + 1));
    expect(found).toEqual([join('src', 'a.ts'), join('src', 'ui', 'b.tsx')]);
  });
});

describe('listRepoFiles', () => {
  it('lists tracked and untracked files, honouring .gitignore and skipping lockfiles and images', () => {
    const cwd = project();
    execFileSync('git', ['init', '-q'], { cwd });
    writeFileSync(join(cwd, '.gitignore'), 'coverage/\n');
    writeFileSync(join(cwd, 'package-lock.json'), '{}');
    for (const image of ['foto.jpg', 'logo.PNG', 'b.jpeg', 'c.webp', 'd.gif', 'e.avif', 'f.ico', 'demo.db', 'datos.sqlite', 'plantilla.pdf', 'gradle-wrapper.jar']) {
      writeFileSync(join(cwd, 'src', image), '\n'.repeat(400));
    }
    writeFileSync(join(cwd, 'src', 'a.ts'), 'a');
    writeFileSync(join(cwd, 'coverage', 'x.json'), '{}');
    expect(listRepoFiles(cwd)).toEqual(['.gitignore', 'src/a.ts']);
  });
});
