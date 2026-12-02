import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  computePresetMetrics,
  renderPresetsDoc,
  type PresetsFile,
} from './generate-presets-docs.ts';
import {
  ANTIGRAVITY_CUSTOMIZATION_BUDGET,
  DEFAULT_WARN_COMBO_TOKENS,
  DEFAULT_WARN_SINGLE_PRESET_TOKENS,
  walkCanonicalSkills,
} from './lib/skill-metadata.ts';

const ROOT = process.cwd();
const PRESETS_PATH = join(ROOT, 'catalog', 'presets.json');
const DOCS_PATH = join(ROOT, 'docs', 'PRESETS.md');
const SKILLS_ROOT = join(ROOT, 'skills');

const canonicalSkills = await walkCanonicalSkills(SKILLS_ROOT);
const skillNames = new Set<string>(canonicalSkills.map((s) => s.name));

const data = JSON.parse(await readFile(PRESETS_PATH, 'utf8')) as PresetsFile;
const errors: string[] = [];
const warnings: string[] = [];
const covered = new Set<string>();

const capTokens =
  data.antigravityBudget?.otherCustomizationsTokens ?? ANTIGRAVITY_CUSTOMIZATION_BUDGET;
const warnSingleTokens =
  data.antigravityBudget?.warnSinglePresetTokens ?? DEFAULT_WARN_SINGLE_PRESET_TOKENS;
const warnComboTokens =
  data.antigravityBudget?.warnRecommendedComboTokens ?? DEFAULT_WARN_COMBO_TOKENS;

if (data.antigravityBudget) {
  if (
    typeof data.antigravityBudget.otherCustomizationsTokens !== 'number' ||
    data.antigravityBudget.otherCustomizationsTokens <= 0
  ) {
    errors.push('catalog/presets.json: antigravityBudget.otherCustomizationsTokens must be > 0');
  }
}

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

const metrics = await computePresetMetrics(data);
for (const metric of metrics.perPreset) {
  const recorded = data.presets[metric.name]?.estMetadataTokens;
  if (typeof recorded !== 'number' || recorded !== metric.estMetadataTokens) {
    errors.push(
      `preset '${metric.name}': estMetadataTokens (${recorded ?? 'missing'}) != calculated (${metric.estMetadataTokens}) — run \`npm run presets:docs\``,
    );
  }
  if (metric.estMetadataTokens > warnSingleTokens) {
    warnings.push(
      `preset '${metric.name}' metadata footprint (~${metric.estMetadataTokens} tokens, ${metric.pctOfCap.toFixed(1)}% of ${capTokens}) exceeds ${warnSingleTokens}-token guardrail`,
    );
  }
}

if (metrics.worstComboTokens > warnComboTokens) {
  warnings.push(
    `recommended combo (${metrics.worstComboPresets.join(' + ')}) uses ~${metrics.worstComboTokens} tokens (${metrics.worstComboPct.toFixed(1)}% of ${capTokens}), exceeding ${warnComboTokens}-token guardrail`,
  );
}

try {
  const expectedDoc = await renderPresetsDoc();
  const actualDoc = await readFile(DOCS_PATH, 'utf8');
  if (actualDoc !== expectedDoc) {
    errors.push(
      'docs/PRESETS.md is out of sync with catalog/presets.json (run `npm run presets:docs`)',
    );
  }
} catch {
  errors.push('docs/PRESETS.md is missing (run `npm run presets:docs`)');
}

for (const w of warnings) {
  console.warn(`WARN  ${w}`);
}

if (errors.length) {
  console.error(errors.map((e) => `ERROR ${e}`).join('\n'));
  process.exit(1);
}

console.log(
  `Preset validation passed (${Object.keys(data.presets).length} presets, ${covered.size}/${skillNames.size} skills covered; max recommended combo ${metrics.worstComboPresets.join(' + ')} = ~${metrics.worstComboTokens} tokens / ${metrics.worstComboPct.toFixed(1)}% of ${capTokens}).`,
);
