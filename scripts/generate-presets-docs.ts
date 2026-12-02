import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  ANTIGRAVITY_CUSTOMIZATION_BUDGET,
  ANTIGRAVITY_RULES_BUDGET,
  walkCanonicalSkills,
} from './lib/skill-metadata.ts';

export type Preset = {
  scope: 'global' | 'project';
  description: string;
  estMetadataTokens?: number;
  skills: string[];
};

export type AntigravityBudgetConfig = {
  otherCustomizationsTokens: number;
  warnSinglePresetTokens: number;
  warnRecommendedComboTokens: number;
};

export type PresetsFile = {
  schemaVersion: number;
  repository: string;
  antigravityBudget?: AntigravityBudgetConfig;
  presets: Record<string, Preset>;
};

export type PresetMetric = {
  name: string;
  scope: 'global' | 'project';
  skillCount: number;
  estMetadataTokens: number;
  pctOfCap: number;
};

export type PresetMetricsSummary = {
  capTokens: number;
  perPreset: PresetMetric[];
  worstComboPresets: string[];
  worstComboSkillCount: number;
  worstComboTokens: number;
  worstComboPct: number;
};

const ROOT = process.cwd();
const PRESETS_PATH = join(ROOT, 'catalog', 'presets.json');
const SKILLS_ROOT = join(ROOT, 'skills');
const OUT_PATH = join(ROOT, 'docs', 'PRESETS.md');

export async function computePresetMetrics(data?: PresetsFile): Promise<PresetMetricsSummary> {
  const presetsData = data ?? (JSON.parse(await readFile(PRESETS_PATH, 'utf8')) as PresetsFile);
  const capTokens =
    presetsData.antigravityBudget?.otherCustomizationsTokens ?? ANTIGRAVITY_CUSTOMIZATION_BUDGET;

  const canonicalSkills = await walkCanonicalSkills(SKILLS_ROOT);
  const tokenMap = new Map<string, number>(canonicalSkills.map((s) => [s.name, s.estTokens]));

  const perPreset: PresetMetric[] = [];
  for (const [name, preset] of Object.entries(presetsData.presets)) {
    const tokens = preset.skills.reduce((sum, skill) => sum + (tokenMap.get(skill) ?? 0), 0);
    perPreset.push({
      name,
      scope: preset.scope,
      skillCount: preset.skills.length,
      estMetadataTokens: tokens,
      pctOfCap: Number(((tokens / capTokens) * 100).toFixed(1)),
    });
  }

  const core = presetsData.presets['core-global'];
  const heaviestProject = perPreset
    .filter((p) => p.scope === 'project')
    .sort((a, b) => b.estMetadataTokens - a.estMetadataTokens)
    .slice(0, 2);

  const comboNames = [
    ...(core ? ['core-global'] : []),
    ...heaviestProject.map((p) => p.name),
  ];
  const comboSkills = new Set<string>();
  for (const presetName of comboNames) {
    for (const skill of presetsData.presets[presetName]?.skills ?? []) {
      comboSkills.add(skill);
    }
  }

  const worstComboTokens = Array.from(comboSkills).reduce(
    (sum, skill) => sum + (tokenMap.get(skill) ?? 0),
    0,
  );

  return {
    capTokens,
    perPreset,
    worstComboPresets: comboNames,
    worstComboSkillCount: comboSkills.size,
    worstComboTokens,
    worstComboPct: Number(((worstComboTokens / capTokens) * 100).toFixed(1)),
  };
}

export async function renderPresetsDoc(): Promise<string> {
  const data = JSON.parse(await readFile(PRESETS_PATH, 'utf8')) as PresetsFile;
  const metrics = await computePresetMetrics(data);
  const metricByName = new Map(metrics.perPreset.map((m) => [m.name, m]));

  const lines: string[] = [
    '# Skill Presets',
    '',
    '<!-- Generated from catalog/presets.json via `npm run presets:docs`. Do not edit manually. -->',
    '',
    'Install only the skills you need to keep agent context lean. Keep `core-global` installed globally (`-g`) and install domain presets per project.',
    '',
    '## Overview',
    '',
    '| Preset | Scope | Skills | Est. metadata tokens | % of 20k AGY cap | Description |',
    '| --- | --- | --- | --- | --- | --- |',
  ];

  for (const [name, preset] of Object.entries(data.presets)) {
    const metric = metricByName.get(name);
    const tokens = metric?.estMetadataTokens ?? 0;
    const pct = metric ? `${metric.pctOfCap.toFixed(1)}%` : '0.0%';
    lines.push(
      `| \`${name}\` | \`${preset.scope}\` | ${preset.skills.length} | ~${tokens} | ${pct} | ${preset.description} |`,
    );
  }

  lines.push(
    '',
    `> **Antigravity budget note:** Antigravity enforces a dedicated **${ANTIGRAVITY_RULES_BUDGET.toLocaleString('en-US')}-token** \`Rules\` budget and a separate **${metrics.capTokens.toLocaleString('en-US')}-token** \`Other Customizations\` budget shared across **Skills** (\`name\` + path + \`description\`), custom subagents, workflows, and MCP tools. Even the heaviest recommended combination (\`${metrics.worstComboPresets.join('` + `')}\`, ${metrics.worstComboSkillCount} unique skills) uses only **~${metrics.worstComboTokens} tokens (${metrics.worstComboPct.toFixed(1)}%)**, leaving generous headroom for MCP servers.`,
  );

  lines.push('', '## Install commands', '');

  for (const [name, preset] of Object.entries(data.presets)) {
    const scopeFlag = preset.scope === 'global' ? '-g ' : '';
    const scopeNote =
      preset.scope === 'global' ? 'Global' : 'Project (run inside the target repository)';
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
      '',
    );
  }

  lines.push(
    '## Zero-clone CLI & OpenCode V2 feeds',
    '',
    'Install any preset or audit your local Antigravity skill footprint without cloning the repository (Node.js >= 22):',
    '',
    '```bash',
    `npx --yes github:${data.repository} --list`,
    `npx --yes github:${data.repository} core-global --global --run`,
    `npx --yes github:${data.repository} wordpress --run`,
    `npx --yes github:${data.repository} --doctor`,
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
    'npm run doctor',
    '```',
    '',
  );

  return lines.join('\n');
}

async function syncPresetsJsonTokens(): Promise<boolean> {
  const raw = await readFile(PRESETS_PATH, 'utf8');
  const data = JSON.parse(raw) as PresetsFile;
  const metrics = await computePresetMetrics(data);
  const metricByName = new Map(metrics.perPreset.map((m) => [m.name, m]));

  let changed = false;
  const updatedPresets: Record<string, Preset> = {};
  for (const [name, preset] of Object.entries(data.presets)) {
    const estMetadataTokens = metricByName.get(name)?.estMetadataTokens ?? 0;
    if (preset.estMetadataTokens !== estMetadataTokens) {
      changed = true;
    }
    updatedPresets[name] = {
      scope: preset.scope,
      description: preset.description,
      estMetadataTokens,
      skills: preset.skills,
    };
  }

  if (changed) {
    const nextData: PresetsFile = {
      schemaVersion: data.schemaVersion,
      repository: data.repository,
      ...(data.antigravityBudget ? { antigravityBudget: data.antigravityBudget } : {}),
      presets: updatedPresets,
    };
    await writeFile(PRESETS_PATH, `${JSON.stringify(nextData, null, 2)}\n`);
  }
  return changed;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const updatedPresetsJson = await syncPresetsJsonTokens();
  const content = await renderPresetsDoc();
  await writeFile(OUT_PATH, content);
  console.log(
    updatedPresetsJson
      ? 'Updated catalog/presets.json token metrics and generated docs/PRESETS.md'
      : 'Generated docs/PRESETS.md',
  );
}
