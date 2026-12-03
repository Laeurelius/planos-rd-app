import { functionMetrics } from './complexity.js';
import type { SourceFile } from './sources.js';

interface Location {
  readonly start: { readonly line: number };
  readonly end: { readonly line: number };
}

export interface FileCoverage {
  readonly statementMap: Readonly<Record<string, Location>>;
  readonly s: Readonly<Record<string, number>>;
}

export type CoverageMap = Readonly<Record<string, FileCoverage>>;

export interface CrapViolation {
  readonly file: string;
  readonly name: string;
  readonly line: number;
  readonly complexity: number;
  readonly coverage: number;
  readonly crap: number;
}

export interface CrapReport {
  readonly violations: CrapViolation[];
  readonly functions: number;
  readonly worst: number;
}

export const crapScore = (complexity: number, coverage: number): number =>
  complexity ** 2 * (1 - coverage) ** 3 + complexity;

export const functionCoverage = (file: FileCoverage | undefined, startLine: number, endLine: number): number => {
  if (file === undefined) {
    return 0;
  }
  const ids = Object.entries(file.statementMap)
    .filter(([, loc]) => loc.start.line >= startLine && loc.end.line <= endLine)
    .map(([id]) => id);
  if (ids.length === 0) {
    return 1;
  }
  const covered = ids.filter((id) => (file.s[id] ?? 0) > 0).length;
  return covered / ids.length;
};

const scoreFile = (file: SourceFile, coverage: CoverageMap): CrapViolation[] =>
  functionMetrics(file.content, file.path).map((fn) => {
    const ratio = functionCoverage(coverage[file.path], fn.startLine, fn.endLine);
    return {
      file: file.path,
      name: fn.name,
      line: fn.startLine,
      complexity: fn.complexity,
      coverage: ratio,
      crap: crapScore(fn.complexity, ratio),
    };
  });

export const analyzeCrap = (files: readonly SourceFile[], coverage: CoverageMap, threshold: number): CrapReport => {
  const scored = files.flatMap((file) => scoreFile(file, coverage));
  return {
    violations: scored.filter((entry) => entry.crap >= threshold),
    functions: scored.length,
    worst: Math.max(0, ...scored.map((entry) => entry.crap)),
  };
};
