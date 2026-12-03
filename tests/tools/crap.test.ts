import { describe, expect, it } from 'vitest';
import { analyzeCrap, crapScore, functionCoverage, type FileCoverage } from '../../tools/quality/crap.js';

const coverage = (lines: [number, number][]): FileCoverage => ({
  statementMap: Object.fromEntries(
    lines.map(([line], i) => [String(i), { start: { line }, end: { line } }]),
  ),
  s: Object.fromEntries(lines.map(([, hits], i) => [String(i), hits])),
});

describe('crapScore', () => {
  it('equals complexity when fully covered', () => {
    expect(crapScore(4, 1)).toBe(4);
  });

  it('grows with the square of complexity when uncovered', () => {
    expect(crapScore(3, 0)).toBe(12);
  });
});

describe('functionCoverage', () => {
  it('returns the covered fraction of statements in range', () => {
    expect(functionCoverage(coverage([[1, 1], [2, 0], [3, 1], [9, 0]]), 1, 4)).toBeCloseTo(2 / 3);
  });

  it('treats functions without statements as covered', () => {
    expect(functionCoverage(coverage([]), 1, 2)).toBe(1);
  });

  it('treats statements without hit counts as uncovered', () => {
    const partial: FileCoverage = { statementMap: { a: { start: { line: 1 }, end: { line: 1 } } }, s: {} };
    expect(functionCoverage(partial, 1, 1)).toBe(0);
  });

  it('treats a file missing from the report as uncovered', () => {
    expect(functionCoverage(undefined, 1, 2)).toBe(0);
  });
});

describe('analyzeCrap', () => {
  const source = 'function f(a: boolean): number {\n  if (a) { return 1; }\n  return 0;\n}\n';

  it('flags functions whose score reaches the threshold', () => {
    const report = analyzeCrap([{ path: '/p/f.ts', content: source }], { '/p/f.ts': coverage([[2, 0]]) }, 6);
    expect(report.violations).toEqual([{ file: '/p/f.ts', name: 'f', line: 1, complexity: 2, coverage: 0, crap: 6 }]);
  });

  it('passes covered functions and reports the worst score', () => {
    const report = analyzeCrap([{ path: '/p/f.ts', content: source }], { '/p/f.ts': coverage([[2, 3]]) }, 6);
    expect(report).toEqual({ violations: [], functions: 1, worst: 2 });
  });

  it('reports a worst score of zero when there are no functions', () => {
    expect(analyzeCrap([], {}, 6)).toEqual({ violations: [], functions: 0, worst: 0 });
  });
});
