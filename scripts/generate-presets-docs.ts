import { readdir, readFile, writeFile } from 'node:fs/promises';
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

const ROOT = process.cwd();
const PRESETS_PATH = join(ROOT, 'catalog', 'presets.json');
const SKILLS_ROOT = join(ROOT, 'skills');
const OUT_PATH = join(ROOT, 'docs', 'PRESETS.md');

async function walkSkills(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const out: string[] = [];
  for (const entry of entries) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await walkSkills(p));
    else if (entry.name === 'SKILL.md') out.push(p);
  }
  return out;
}

function frontmatterTokens(source: string): number {
  const end = source.indexOf('\n---\n', 4);
  if (!source.startsWith('---\n') || end < 0) return 0;
  const fm = source.slice(4, end);
  const name = fm.match(/^name:\s*(.+)$/m)?.[1]?.trim() ?? '';
  const desc = fm.match(/^description:\s*(.+)$/m)?.[1]?.trim().replace(/^['"]|['"]$/g, '') ?? '';
  return Math.ceil(`name: ${name}\ndescription: ${desc}`.length / 4);
}

export async function renderPresetsDoc(): Promise<string> {
  const data = JSON.parse(await readFile(PRESETS_PATH, 'utf8')) as PresetsFile;
  const tokenMap = new Map<string, number>();

  for (const file of await walkSkills(SKILLS_ROOT)) {
    const source = await readFile(file, 'utf8');
    const name = source.match(/^name:\s*(.+)$/m)?.[1]?.trim();
    if (name) tokenMap.set(name, frontmatterTokens(source));
  }

  const lines: string[] = [
    '# Skill Presets',
    '',
    '<!-- Generated from catalog/presets.json via `npm run presets:docs`. Do not edit manually. -->',
    '',
    'Install only the skills you need to keep agent context lean. Keep `core-global` installed globally (`-g`) and install domain presets per project.',
    '',
    '## Overview',
    '',
    '| Preset | Scope | Skills | Est. frontmatter tokens | Description |',
    '| --- | --- | --- | --- | --- |',
  ];

  for (const [name, preset] of Object.entries(data.presets)) {
    const tokens = preset.skills.reduce((sum, s) => sum + (tokenMap.get(s) ?? 0), 0);
    lines.push(`| \`${name}\` | \`${preset.scope}\` | ${preset.skills.length} | ~${tokens} | ${preset.description} |`);
  }

  lines.push('', '## Install commands', '');

  for (const [name, preset] of Object.entries(data.presets)) {
    const scopeFlag = preset.scope === 'global' ? '-g ' : '';
    const scopeNote = preset.scope === 'global' ? 'Global' : 'Project (run inside the target repository)';
    const skillArgs = preset.skills.join(' ');
    lines.push(
      `### \`${name}\` (${scopeNote})`,
      '',
      preset.description,
      '',
      '```bash',
      `npx skills add ${data.repository} ${scopeFlag}-y --skill ${skillArgs}`,
      '```',
      '',
      `Skills: ${preset.skills.map((s) => `\`${s}\``).join(', ')}`,
      ''
    );
  }

  lines.push(
    '## Zero-clone CLI & OpenCode V2 feeds',
    '',
    'Install any preset without cloning the repository (Node.js >= 22):',
    '',
    '```bash',
    `npx --yes github:${data.repository} --list`,
    `npx --yes github:${data.repository} core-global --global --run`,
    `npx --yes github:${data.repository} wordpress --run`,
    '```',
    '',
    'Or subscribe in OpenCode V2 (`~/.config/opencode/opencode.jsonc`) to only the presets you need instead of the full catalog:',
    '',
    '```jsonc',
    '{',
    '  "$schema": "https://opencode.ai/config.json",',
    '  "skills": [',
    '    "https://skills.jesusdavid.net/presets/core-global/",',
    '    "https://skills.jesusdavid.net/presets/wordpress/"',
    '  ]',
    '}',
    '```',
    '',
    'Available OpenCode V2 preset URLs: `https://skills.jesusdavid.net/presets/<preset>/` (for example `core-global`, `wordpress`, `web-app`, `cloudflare`, `infra`, `security`, `email`, `product-seo`, `ai-agents`, `automation-data`).',
    '',
    'From a local checkout, you can also run:',
    '',
    '```bash',
    'npm run preset -- --list',
    'npm run preset -- core-global --global --run',
    'npm run preset -- wordpress --run',
    '```',
    ''
  );

  return lines.join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const content = await renderPresetsDoc();
  await writeFile(OUT_PATH, content);
  console.log('Generated docs/PRESETS.md');
}
