import { runCrap } from '../cli.js';

process.exitCode = runCrap({ cwd: process.cwd(), write: (text) => process.stdout.write(text) });
