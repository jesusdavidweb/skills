import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, sep } from 'node:path';
import type { PresetsFile } from './generate-presets-docs.ts';

const ROOT = process.cwd();
const SKILLS_DIR = join(ROOT, 'skills');
const PRESETS_PATH = join(ROOT, 'catalog', 'presets.json');
const PACKAGE_JSON_PATH = join(ROOT, 'package.json');
const OUT_DIR = join(ROOT, '.dist', 'antigravity-plugins');
const JUNK_FILE_RE = /^(\.DS_Store|\._.*|Thumbs\.db|desktop\.ini|\.swp$|\.swo$)$/;

const DISPLAY_NAMES: Record<string, string> = {
  'core-global': 'JeDavid Core Global',
  wordpress: 'JeDavid WordPress',
  'web-app': 'JeDavid Web App',
  cloudflare: 'JeDavid Cloudflare',
  infra: 'JeDavid Infra',
  security: 'JeDavid Security',
  email: 'JeDavid Email',
  'product-seo': 'JeDavid Product & SEO',
  'ai-agents': 'JeDavid AI & Agents',
  'automation-data': 'JeDavid Automation & Data',
};

function toDisplayName(presetName: string): string {
  if (DISPLAY_NAMES[presetName]) return DISPLAY_NAMES[presetName];
  const words = presetName
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  return `JeDavid ${words}`;
}

async function walkFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (JUNK_FILE_RE.test(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkFiles(full)));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

async function mapSkillDirs(): Promise<Map<string, string>> {
  const files = await walkFiles(SKILLS_DIR);
  const map = new Map<string, string>();
  for (const file of files) {
    if (basename(file) === 'SKILL.md') {
      const skillDir = dirname(file);
      map.set(basename(skillDir), skillDir);
    }
  }
  return map;
}

const pkg = JSON.parse(await readFile(PACKAGE_JSON_PATH, 'utf8')) as { version: string };
const presetsData = JSON.parse(await readFile(PRESETS_PATH, 'utf8')) as PresetsFile;
const skillDirByName = await mapSkillDirs();

await rm(OUT_DIR, { recursive: true, force: true });
await mkdir(OUT_DIR, { recursive: true });

let pluginCount = 0;

for (const [presetName, preset] of Object.entries(presetsData.presets)) {
  const pluginDirName = `jedavid-${presetName}`;
  const pluginDir = join(OUT_DIR, pluginDirName);
  const pluginSkillsDir = join(pluginDir, 'skills');
  await mkdir(pluginSkillsDir, { recursive: true });

  for (const skillName of preset.skills) {
    const sourceSkillDir = skillDirByName.get(skillName);
    if (!sourceSkillDir) {
      throw new Error(`Preset '${presetName}' references unknown skill '${skillName}'`);
    }
    const targetSkillDir = join(pluginSkillsDir, skillName);
    const skillFiles = await walkFiles(sourceSkillDir);
    for (const srcFile of skillFiles) {
      const rel = relative(sourceSkillDir, srcFile).split(sep).join('/');
      const destFile = join(targetSkillDir, rel);
      await mkdir(dirname(destFile), { recursive: true });
      await cp(srcFile, destFile);
    }
  }

  const manifest: Record<string, unknown> = {
    name: pluginDirName,
    displayName: toDisplayName(presetName),
    version: pkg.version,
    description: preset.description,
    repository: `https://github.com/${presetsData.repository}`,
  };
  if (preset.scope === 'project') {
    manifest.disabled = true;
  }

  await writeFile(join(pluginDir, 'plugin.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  pluginCount++;
}

console.log(
  `Generated ${pluginCount} optional Antigravity plugin bundles at .dist/antigravity-plugins (install with \`agy plugin install ./.dist/antigravity-plugins/jedavid-<preset>\`).`,
);
