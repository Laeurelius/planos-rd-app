import type { SourceFile } from './sources.js';

export interface LongFile {
  readonly path: string;
  readonly lines: number;
}

export const countLines = (content: string): number => {
  if (content === '') {
    return 0;
  }
  const trimmed = content.endsWith('\n') ? content.slice(0, -1) : content;
  return trimmed.split('\n').length;
};

export const findLongFiles = (files: readonly SourceFile[], maxLines: number): LongFile[] =>
  files
    .map((file) => ({ path: file.path, lines: countLines(file.content) }))
    .filter((file) => file.lines >= maxLines);
