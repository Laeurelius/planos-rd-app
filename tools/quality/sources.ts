import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface SourceFile {
  readonly path: string;
  readonly content: string;
}

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        return walk(full);
      }
      return /\.tsx?$/.test(entry.name) ? [full] : [];
    });

export const listSourceFiles = (roots: readonly string[]): string[] =>
  roots.filter((root) => existsSync(root)).flatMap(walk);

const GENERATED_FILES = new Set(['package-lock.json']);

/** Binary assets (images, databases, PDFs, jars) have no lines to count. */
const IMAGE = /\.(jpe?g|png|gif|webp|avif|ico|db|sqlite|pdf|jar)$/i;

export const listRepoFiles = (cwd: string): string[] =>
  execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd, encoding: 'utf8' })
    .split('\n')
    .filter((file) => file !== '' && !GENERATED_FILES.has(file) && !IMAGE.test(file))
    .sort();

export const readSources =(paths: readonly string[]): SourceFile[] =>
  paths.map((path) => ({ path, content: readFileSync(path, 'utf8') }));
