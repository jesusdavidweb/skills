import { execFileSync } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const ROOT = process.cwd();
const SKILLS_ROOT = join(ROOT, 'skills');
const JUNK_FILE_RE = /(\.DS_Store|Thumbs\.db|desktop\.ini|(^|\/)\._|\.swp$|\.swo$)/i;

async function findSkillFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const out: string[] = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await findSkillFiles(full));
    else if (entry.name === 'SKILL.md') out.push(full);
  }
  return out;
}

const errors: string[] = [];

// 1. Check for tracked OS/editor junk files in git
const trackedFiles = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n')
  .filter(Boolean);

for (const file of trackedFiles) {
  if (JUNK_FILE_RE.test(file)) {
    errors.push(`Tracked junk file in git: ${file}`);
  }
}

// 2. Count actual skills and deep skills on disk
const skillFiles = await findSkillFiles(SKILLS_ROOT);
const skillCount = skillFiles.length;
let deepCount = 0;

for (const file of skillFiles) {
  const dirEntries = await readdir(dirname(file), { withFileTypes: true });
  if (dirEntries.some((e) => e.isDirectory() && ['references', 'scripts', 'assets'].includes(e.name))) {
    deepCount++;
  }
}

// 3. Verify catalog/skills.json matches disk counts
const catalog = JSON.parse(await readFile(join(ROOT, 'catalog', 'skills.json'), 'utf8')) as {
  skillCount: number;
  skills: unknown[];
};
if (catalog.skillCount !== skillCount) {
  errors.push(`catalog/skills.json skillCount (${catalog.skillCount}) != actual (${skillCount})`);
}
if (!Array.isArray(catalog.skills) || catalog.skills.length !== skillCount) {
  errors.push(`catalog/skills.json skills.length (${catalog.skills?.length}) != actual (${skillCount})`);
}

// 4. Verify README.md counts match actual counts
const readme = await readFile(join(ROOT, 'README.md'), 'utf8');
const expectedSnippets = [
  `Skills-${skillCount}-`,
  `Deep_Skills-${deepCount}-`,
  `${skillCount} reusable skills`,
  `**${deepCount} deep skills**`,
];

for (const snippet of expectedSnippets) {
  if (!readme.includes(snippet)) {
    errors.push(`README.md is missing expected count snippet: '${snippet}'`);
  }
}

if (errors.length > 0) {
  for (const err of errors) console.error(`ERROR ${err}`);
  process.exit(1);
}

console.log(`Hygiene check passed (${skillCount} skills, ${deepCount} deep skills, 0 tracked junk files).`);
