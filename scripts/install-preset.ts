import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

type Preset = {
  scope: 'global' | 'project';
  description: string;
  skills: string[];
};

type PresetsFile = {
  schemaVersion: number;
  repository: string;
  presets: Record<string, Preset>;
};

const PRESETS_PATH = join(import.meta.dirname, '..', 'catalog', 'presets.json');
const SAFE_AGENT_RE = /^[a-z0-9-]+$/;

function usage(): void {
  console.log(`Usage:
  npm run preset -- --list
  npm run preset -- <preset-name> [--global] [-a <agent>] [--source <repo-or-path>] [--copy] [--run]
  npm run doctor [-- [--cwd <path>] [--no-global] [--json]]

Options:
  --list              List available presets
  --doctor            Run read-only Antigravity discovery & budget diagnostics
  --global, -g        Install globally instead of project-level
  -a, --agent <name>  Target a specific agent (e.g. antigravity, codex, claude-code, opencode)
  --source <target>   Override source (default: jesusdavidweb/skills; use . for local checkout)
  --copy              Copy files instead of symlinking
  --run               Execute the command instead of only printing it`);
}

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  usage();
  process.exit(0);
}

const data = JSON.parse(await readFile(PRESETS_PATH, 'utf8')) as PresetsFile;

if (args.includes('--list')) {
  for (const [name, preset] of Object.entries(data.presets)) {
    console.log(`${name.padEnd(18)} [${preset.scope.padEnd(7)}] (${preset.skills.length} skills) ${preset.description}`);
  }
  process.exit(0);
}

const presetName = args.find((a) => !a.startsWith('-'));
if (!presetName || !Object.prototype.hasOwnProperty.call(data.presets, presetName)) {
  console.error(`Unknown or missing preset. Run with --list to see available presets.`);
  process.exit(1);
}

const preset = data.presets[presetName];
const isGlobal = args.includes('--global') || args.includes('-g');
const shouldCopy = args.includes('--copy');
const shouldRun = args.includes('--run');

let source = data.repository;
const sourceIdx = args.indexOf('--source');
if (sourceIdx >= 0 && args[sourceIdx + 1]) {
  source = args[sourceIdx + 1];
}

const agents: string[] = [];
for (let i = 0; i < args.length; i++) {
  if ((args[i] === '-a' || args[i] === '--agent') && args[i + 1]) {
    const agent = args[i + 1];
    if (!SAFE_AGENT_RE.test(agent)) {
      console.error(`Invalid agent name: ${agent}`);
      process.exit(1);
    }
    agents.push(agent);
  }
}

if (isGlobal && preset.scope === 'project') {
  console.warn(`WARN: '${presetName}' is a project-scoped preset; installing it globally adds ${preset.skills.length} skill descriptions to every session.`);
}

const cliArgs = ['--yes', 'skills@latest', 'add', source];
if (isGlobal) cliArgs.push('-g');
cliArgs.push('-y');
for (const agent of agents) {
  cliArgs.push('-a', agent);
}
if (shouldCopy) cliArgs.push('--copy');
cliArgs.push('--skill', ...preset.skills);

console.log(`npx ${cliArgs.join(' ')}`);

if (shouldRun) {
  const result = spawnSync('npx', cliArgs, { stdio: 'inherit', shell: false });
  process.exit(result.status ?? 1);
}
