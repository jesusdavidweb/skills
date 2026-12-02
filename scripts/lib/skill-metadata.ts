import { readdir, readFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';

export const ANTIGRAVITY_CUSTOMIZATION_BUDGET = 20_000;
export const ANTIGRAVITY_RULES_BUDGET = 20_000;
export const ANTIGRAVITY_PRELOAD_BODY_BYTES = 24_000;
export const DEFAULT_WARN_SINGLE_PRESET_TOKENS = 1_000;
export const DEFAULT_WARN_COMBO_TOKENS = 2_000;

export type ParsedSkillDocument = {
  name: string;
  description: string;
  hasFrontmatter: boolean;
  frontmatter: Record<string, string>;
  body: string;
  bodyBytes: number;
};

export type CanonicalSkillMetadata = {
  file: string;
  dir: string;
  name: string;
  description: string;
  estTokens: number;
};

function stripQuotes(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
    (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
  ) {
    return value.slice(1, -1);
  }
  return value;
}

function foldYamlBlock(lines: string[], style: '>' | '|', chomp: '' | '-' | '+'): string {
  const nonEmptyIndents = lines
    .filter((line) => line.trim().length > 0)
    .map((line) => line.match(/^(\s*)/)?.[1].length ?? 0);
  const minIndent = nonEmptyIndents.length > 0 ? Math.min(...nonEmptyIndents) : 0;
  const dedented = lines.map((line) => (line.length >= minIndent ? line.slice(minIndent) : line));

  let result: string;
  if (style === '|') {
    result = dedented.join('\n');
  } else {
    const paragraphs: string[] = [];
    let current: string[] = [];
    for (const line of dedented) {
      if (line.trim().length === 0) {
        if (current.length > 0) {
          paragraphs.push(current.join(' '));
          current = [];
        }
        paragraphs.push('');
      } else {
        current.push(line.trim());
      }
    }
    if (current.length > 0) {
      paragraphs.push(current.join(' '));
    }
    result = paragraphs.join('\n').replace(/\n{3,}/g, '\n\n');
  }

  if (chomp === '-') {
    return result.replace(/\n+$/, '');
  }
  return result.trim();
}

export function parseSkillDocument(source: string, fallbackName = ''): ParsedSkillDocument {
  const normalized = source.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return {
      name: fallbackName,
      description: '',
      hasFrontmatter: false,
      frontmatter: {},
      body: normalized,
      bodyBytes: Buffer.byteLength(normalized, 'utf8'),
    };
  }

  const endIdx = normalized.indexOf('\n---\n', 4);
  const endAtEof = endIdx < 0 && normalized.endsWith('\n---') ? normalized.length - 4 : -1;
  const closeIdx = endIdx >= 0 ? endIdx : endAtEof;
  if (closeIdx < 0) {
    return {
      name: fallbackName,
      description: '',
      hasFrontmatter: false,
      frontmatter: {},
      body: normalized,
      bodyBytes: Buffer.byteLength(normalized, 'utf8'),
    };
  }

  const fmText = normalized.slice(4, closeIdx);
  const body = endIdx >= 0 ? normalized.slice(closeIdx + 5) : '';
  const frontmatter: Record<string, string> = {};
  const lines = fmText.split('\n');

  let i = 0;
  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      i++;
      continue;
    }

    const keyMatch = raw.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!keyMatch) {
      i++;
      continue;
    }

    const key = keyMatch[1];
    const rest = keyMatch[2].trim();
    const blockMatch = rest.match(/^([>|])([-+])?$/);

    if (blockMatch) {
      const style = blockMatch[1] as '>' | '|';
      const chomp = (blockMatch[2] ?? '') as '' | '-' | '+';
      const blockLines: string[] = [];
      i++;
      while (i < lines.length) {
        const nextLine = lines[i];
        if (nextLine.trim() === '' || /^\s+/.test(nextLine)) {
          blockLines.push(nextLine);
          i++;
        } else {
          break;
        }
      }
      frontmatter[key] = foldYamlBlock(blockLines, style, chomp);
      continue;
    }

    if (rest.length === 0) {
      const contLines: string[] = [];
      i++;
      while (i < lines.length && (/^\s+/.test(lines[i]) || lines[i].trim() === '')) {
        if (lines[i].trim().length > 0) {
          contLines.push(lines[i].trim());
        }
        i++;
      }
      frontmatter[key] = stripQuotes(contLines.join(' '));
      continue;
    }

    const contLines = [rest];
    i++;
    while (i < lines.length && /^\s+/.test(lines[i])) {
      contLines.push(lines[i].trim());
      i++;
    }
    frontmatter[key] = stripQuotes(contLines.join(' '));
  }

  return {
    name: frontmatter.name || fallbackName,
    description: frontmatter.description || '',
    hasFrontmatter: true,
    frontmatter,
    body,
    bodyBytes: Buffer.byteLength(body, 'utf8'),
  };
}

export function estimateSkillMetadataTokens(input: {
  name: string;
  description: string;
  skillPath?: string;
}): number {
  const pathLabel = input.skillPath ?? `~/.agents/skills/${input.name}/SKILL.md`;
  const rendered = `- ${input.name} (${pathLabel}): ${input.description}`;
  return Math.ceil(rendered.length / 4);
}

async function findSkillFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const out: string[] = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await findSkillFiles(full)));
    } else if (entry.name === 'SKILL.md') {
      out.push(full);
    }
  }
  return out;
}

export async function walkCanonicalSkills(skillsRoot: string): Promise<CanonicalSkillMetadata[]> {
  const files = await findSkillFiles(skillsRoot);
  const skills: CanonicalSkillMetadata[] = [];
  for (const file of files) {
    const dir = dirname(file);
    const fallbackName = basename(dir);
    const source = await readFile(file, 'utf8');
    const parsed = parseSkillDocument(source, fallbackName);
    skills.push({
      file,
      dir,
      name: parsed.name,
      description: parsed.description,
      estTokens: estimateSkillMetadataTokens({
        name: parsed.name,
        description: parsed.description,
      }),
    });
  }
  return skills;
}
