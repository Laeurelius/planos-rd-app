import { describe, expect, it } from 'vitest';
import { functionMetrics } from '../../tools/quality/complexity.js';

const metricsOf = (code: string): { name: string; complexity: number }[] =>
  functionMetrics(code, 'sample.ts').map(({ name, complexity }) => ({ name, complexity }));

describe('functionMetrics', () => {
  it('gives complexity 1 to a straight-line function', () => {
    expect(metricsOf('function a(): number { return 1; }')).toEqual([{ name: 'a', complexity: 1 }]);
  });

  it('counts if, ternary, loops, catch and logical operators', () => {
    const code = `
function b(x: number, y?: number): number {
  if (x > 1) { x++; }
  for (let i = 0; i < 2; i++) { x++; }
  while (x < 0) { x++; }
  try { x = x && 1; } catch { x = 0; }
  return x > 2 ? (y ?? 0) : x || 3;
}`;
    expect(metricsOf(code)).toEqual([{ name: 'b', complexity: 9 }]);
  });

  it('counts non-default switch cases only', () => {
    const code = `
const c = (k: string): number => {
  switch (k) { case 'a': return 1; case 'b': return 2; default: return 0; }
};`;
    expect(metricsOf(code)).toEqual([{ name: 'c', complexity: 3 }]);
  });

  it('measures nested functions separately', () => {
    const code = `
class K {
  m(v: number[]): number[] { return v.map((n) => (n > 0 ? n : 0)); }
}`;
    expect(metricsOf(code)).toEqual([
      { name: 'K.m', complexity: 1 },
      { name: 'K.m:<anonymous>', complexity: 2 },
    ]);
  });

  it('names object methods, accessors and constructors', () => {
    const code = `
const o = { run(): void { return; } };
class P { constructor() { return; } get v(): number { return 1; } }
export default function (): void { return; }`;
    expect(metricsOf(code).map((m) => m.name)).toEqual(['run', 'P.constructor', 'P.v', '<anonymous>']);
  });

  it('reports 1-based start and end lines', () => {
    const [info] = functionMetrics('\nfunction d(): void {\n  return;\n}\n', 'x.ts');
    expect(info).toMatchObject({ startLine: 2, endLine: 4 });
  });
});
