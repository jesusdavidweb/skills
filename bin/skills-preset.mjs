#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const scriptPath = join(__dirname, '..', 'scripts', 'install-preset.ts');

const result = spawnSync(
  process.execPath,
  ['--experimental-strip-types', scriptPath, ...process.argv.slice(2)],
  { stdio: 'inherit', shell: false },
);

process.exit(result.status ?? 1);
