import { runFileLines } from '../cli.js';

process.exitCode = runFileLines({ cwd: process.cwd(), write: (text) => process.stdout.write(text) });
