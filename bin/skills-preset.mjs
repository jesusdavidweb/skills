#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const isDoctor = args.includes('--doctor') || args[0] === 'doctor';

const scriptPath = join(
  __dirname,
  '..',
  'scripts',
  isDoctor ? 'doctor.ts' : 'install-preset.ts',
);

const forwardedArgs = isDoctor
  ? args.filter((arg, idx) => arg !== '--doctor' && !(idx === 0 && arg === 'doctor'))
  : args;

const result = spawnSync(
  process.execPath,
  ['--experimental-strip-types', scriptPath, ...forwardedArgs],
  { stdio: 'inherit', shell: false },
);

process.exit(result.status ?? 1);
