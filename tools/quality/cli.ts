import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyzeCrap, type CoverageMap, type CrapViolation } from './crap.js';
import { findLongFiles } from './file-lines.js';
import { listRepoFiles, listSourceFiles, readSources } from './sources.js';

export const CRAP_THRESHOLD = 6;
export const MAX_FILE_LINES = 300;

interface CliIo {
  readonly cwd: string;
  readonly write: (text: string) => void;
}

interface FileLinesIo extends CliIo {
  readonly listFiles?: (cwd: string) => string[];
}

const describeViolation = (v: CrapViolation): string =>
  `  ${v.file}:${String(v.line)} ${v.name} (complexity ${String(v.complexity)}, ` +
  `coverage ${String(Math.round(v.coverage * 100))}%, CRAP ${v.crap.toFixed(2)})\n`;

export const runCrap = ({ cwd, write }: CliIo): number => {
  const reportPath = join(cwd, 'coverage', 'coverage-final.json');
  if (!existsSync(reportPath)) {
    write(`CRAP: missing ${reportPath}. Run the tests with coverage first.\n`);
    return 1;
  }
  const coverage = JSON.parse(readFileSync(reportPath, 'utf8')) as CoverageMap;
  const files = readSources(listSourceFiles([join(cwd, 'src'), join(cwd, 'tools')]));
  const report = analyzeCrap(files, coverage, CRAP_THRESHOLD);
  if (report.violations.length > 0) {
    write(`CRAP FAILED: ${String(report.violations.length)} functions with CRAP >= ${String(CRAP_THRESHOLD)}\n`);
    report.violations.forEach((v) => { write(describeViolation(v)); });
    return 1;
  }
  write(`CRAP OK: ${String(report.functions)} functions, worst ${report.worst.toFixed(2)} (< ${String(CRAP_THRESHOLD)})\n`);
  return 0;
};

export const runFileLines = ({ cwd, write, listFiles = listRepoFiles }: FileLinesIo): number => {
  const paths = listFiles(cwd);
  const long = findLongFiles(readSources(paths.map((p) => join(cwd, p))), MAX_FILE_LINES);
  if (long.length > 0) {
    write(`File length FAILED: ${String(long.length)} files with ${String(MAX_FILE_LINES)}+ lines\n`);
    long.forEach((f) => { write(`  ${f.path.slice(cwd.length + 1)}: ${String(f.lines)} lines\n`); });
    return 1;
  }
  write(`File length OK: ${String(paths.length)} files under ${String(MAX_FILE_LINES)} lines\n`);
  return 0;
};
