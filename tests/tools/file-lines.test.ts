import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { countLines, findLongFiles } from '../../tools/quality/file-lines.js';
import { listSourceFiles, readSources } from '../../tools/quality/sources.js';

describe('countLines', () => {
  it('ignores a single trailing newline', () => {
    expect(countLines('a\nb\n')).toBe(2);
  });

  it('counts a last line without newline', () => {
    expect(countLines('a\nb')).toBe(2);
  });

  it('counts empty content as zero lines', () => {
    expect(countLines('')).toBe(0);
  });
});

describe('findLongFiles', () => {
  it('returns files with max lines or more', () => {
    const files = [
      { path: 'ok.ts', content: 'x\n'.repeat(299) },
      { path: 'long.ts', content: 'x\n'.repeat(300) },
    ];
    expect(findLongFiles(files, 300)).toEqual([{ path: 'long.ts', lines: 300 }]);
  });
});

describe('listSourceFiles / readSources', () => {
  it('walks directories recursively for .ts files, skipping missing roots', () => {
    const root = mkdtempSync(join(tmpdir(), 'q-'));
    mkdirSync(join(root, 'sub'));
    writeFileSync(join(root, 'a.ts'), 'a');
    writeFileSync(join(root, 'sub', 'b.ts'), 'b');
    writeFileSync(join(root, 'c.md'), 'c');
    const files = listSourceFiles([root, join(root, 'missing')]);
    expect(files).toEqual([join(root, 'a.ts'), join(root, 'sub', 'b.ts')]);
    expect(readSources(files).map((f) => f.content)).toEqual(['a', 'b']);
  });
});
