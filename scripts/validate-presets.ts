import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { renderPresetsDoc } from './generate-presets-docs.ts';

type Preset = {
  scope: string;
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
const DOCS_PATH = join(ROOT, 'docs', 'PRESETS.md');
const SKILLS_ROOT = join(ROOT, 'skills');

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

const skillNames = new Set<string>();
for (const file of await walkSkills(SKILLS_ROOT)) {
  const text = await readFile(file, 'utf8');
  const name = text.match(/^name:\s*(.+)$/m)?.[1]?.trim();
  if (name) skillNames.add(name);
}

const data = JSON.parse(await readFile(PRESETS_PATH, 'utf8')) as PresetsFile;
const errors: string[] = [];
const covered = new Set<string>();

if (!data.presets || typeof data.presets !== 'object') {
  errors.push('catalog/presets.json: missing presets object');
} else {
  for (const [presetName, preset] of Object.entries(data.presets)) {
    if (preset.scope !== 'global' && preset.scope !== 'project') {
      errors.push(`preset '${presetName}': scope must be 'global' or 'project'`);
    }
    if (!preset.description || typeof preset.description !== 'string') {
      errors.push(`preset '${presetName}': missing description`);
    }
    if (!Array.isArray(preset.skills) || preset.skills.length === 0) {
      errors.push(`preset '${presetName}': skills must be a non-empty array`);
      continue;
    }
    for (const skill of preset.skills) {
      if (!skillNames.has(skill)) {
        errors.push(`preset '${presetName}': unknown skill '${skill}'`);
      }
      covered.add(skill);
    }
  }

  const core = data.presets['core-global'];
  if (!core) {
    errors.push("catalog/presets.json: missing 'core-global' preset");
  } else {
    if (core.scope !== 'global') errors.push("'core-global' must have scope 'global'");
    if (core.skills.length < 5 || core.skills.length > 8) {
      errors.push(`'core-global' must contain 5-8 skills (found ${core.skills.length})`);
    }
  }
}

for (const skill of skillNames) {
  if (!covered.has(skill)) {
    errors.push(`skill '${skill}' is not assigned to any preset in catalog/presets.json`);
  }
}

try {
  const expectedDoc = await renderPresetsDoc();
  const actualDoc = await readFile(DOCS_PATH, 'utf8');
  if (actualDoc !== expectedDoc) {
    errors.push('docs/PRESETS.md is out of sync with catalog/presets.json (run `npm run presets:docs`)');
  }
} catch {
  errors.push('docs/PRESETS.md is missing (run `npm run presets:docs`)');
}

if (errors.length) {
  console.error(errors.map((e) => `ERROR ${e}`).join('\n'));
  process.exit(1);
}

console.log(`Preset validation passed (${Object.keys(data.presets).length} presets, ${covered.size}/${skillNames.size} skills covered).`);
