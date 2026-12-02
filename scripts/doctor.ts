import { existsSync } from 'node:fs';
import { lstat, readdir, readFile, realpath } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';
import {
  ANTIGRAVITY_CUSTOMIZATION_BUDGET,
  ANTIGRAVITY_PRELOAD_BODY_BYTES,
  estimateSkillMetadataTokens,
  parseSkillDocument,
} from './lib/skill-metadata.ts';

type RootScope = 'workspace' | 'global';

type DiscoveredSkill = {
  effectiveName: string;
  rawName: string;
  description: string;
  estTokens: number;
  descriptionChars: number;
  bodyBytes: number;
  skillMdPath: string;
  realPath: string;
  isSymlink: boolean;
  rootId: string;
  rootLabel: string;
  scope: RootScope;
  precedenceRank: number;
  pluginName?: string;
};

type BrokenSkillEntry = {
  path: string;
  rootLabel: string;
  reason: string;
};

type RootSummary = {
  id: string;
  label: string;
  path: string;
  scope: RootScope;
  exists: boolean;
  skillCount: number;
  estTokens: number;
  advisory?: string;
};

type ManifestEntry = {
  path: string;
  include_only?: string[];
  exclude?: string[];
};

type SkillsManifest = {
  entries?: ManifestEntry[];
  inherits?: ManifestEntry[];
  exclude?: string[];
};

type CollisionPair = {
  pair: [string, string];
  reason: string;
};

type NoisySkillSpec = {
  name: string;
  reason: string;
};

const KNOWN_COLLISIONS: CollisionPair[] = [
  {
    pair: ['mcp-builder', 'mcp-server-development'],
    reason: 'Both target MCP server authoring; keep one to avoid routing ambiguity.',
  },
  {
    pair: ['skill-creator', 'skill-authoring'],
    reason: 'Both target creating/maintaining Agent Skills.',
  },
  {
    pair: ['figma', 'figma-design-system'],
    reason: 'Overlapping Figma triggers (HyperFrames video assets vs. design system tokens).',
  },
  {
    pair: ['webapp-testing', 'testing-strategy'],
    reason: 'Overlapping testing triggers (Playwright browser E2E vs. repository testing strategy).',
  },
  {
    pair: ['webapp-testing', 'web-quality-audit'],
    reason: 'Overlapping web app verification/audit vocabulary.',
  },
];

const NOISY_OR_TEMPLATE_SKILLS: NoisySkillSpec[] = [
  {
    name: 'template-skill',
    reason: 'Placeholder template skill with no operational workflow; wastes base context.',
  },
  {
    name: 'discernment-nudge',
    reason: 'Meta-prompting skill with a long description that consumes customization budget on every turn.',
  },
];

function usage(): void {
  console.log(`Usage:
  npm run doctor [-- [--cwd <path>] [--no-global] [--json]]
  npx --yes github:jesusdavidweb/skills --doctor [--cwd <path>] [--no-global] [--json]

Options:
  --cwd <path>   Workspace directory to inspect (default: current directory)
  --no-global    Skip global/home Antigravity skill roots
  --json         Output machine-readable JSON report
  --help, -h     Show this help message

Read-only diagnostic: never modifies files, configs, or installed skills.`);
}

function parseArgs(argv: string[]): {
  cwd: string;
  includeGlobal: boolean;
  json: boolean;
  help: boolean;
} {
  let cwd = process.cwd();
  let includeGlobal = true;
  let json = false;
  let help = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      help = true;
    } else if (arg === '--no-global') {
      includeGlobal = false;
    } else if (arg === '--json') {
      json = true;
    } else if (arg === '--cwd') {
      const next = argv[i + 1];
      if (!next) {
        throw new Error('--cwd requires a directory path');
      }
      cwd = resolve(next);
      i++;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  return { cwd, includeGlobal, json, help };
}

function shortenHome(p: string, home: string): string {
  if (p === home) return '~';
  if (p.startsWith(`${home}/`)) return `~/${p.slice(home.length + 1)}`;
  return p;
}

function findAncestorDirsUpToGitRoot(startDir: string): string[] {
  const dirs: string[] = [];
  let current = resolve(startDir);
  while (true) {
    dirs.push(current);
    if (existsSync(join(current, '.git'))) {
      break;
    }
    const parent = dirname(current);
    if (parent === current) {
      // Not inside a git repo: Antigravity checks only the workspace folder.
      return [resolve(startDir)];
    }
    current = parent;
  }
  return dirs;
}

async function readJsonSafe<T>(filePath: string): Promise<T | null> {
  try {
    const text = await readFile(filePath, 'utf8');
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

async function isPluginDisabledGlobal(
  pluginDir: string,
  pluginDirName: string,
  globalConfig: { plugins?: Record<string, { enabled?: boolean }> } | null,
): Promise<boolean> {
  const userEntry = globalConfig?.plugins?.[pluginDirName];
  if (userEntry && typeof userEntry.enabled === 'boolean') {
    return !userEntry.enabled;
  }
  const manifest = await readJsonSafe<{ disabled?: boolean }>(join(pluginDir, 'plugin.json'));
  return manifest?.disabled === true;
}

async function scanSkillFolderOneLevel(opts: {
  dir: string;
  rootId: string;
  rootLabel: string;
  scope: RootScope;
  precedenceRank: number;
  home: string;
  pluginName?: string;
  includeOnly?: Set<string>;
  exclude?: Set<string>;
}): Promise<{
  found: DiscoveredSkill[];
  broken: BrokenSkillEntry[];
}> {
  const found: DiscoveredSkill[] = [];
  const broken: BrokenSkillEntry[] = [];
  if (!existsSync(opts.dir)) return { found, broken };

  let entries;
  try {
    entries = await readdir(opts.dir, { withFileTypes: true });
  } catch {
    return { found, broken };
  }

  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name.startsWith('.')) continue;
    if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
    if (opts.includeOnly && !opts.includeOnly.has(entry.name)) continue;
    if (opts.exclude && opts.exclude.has(entry.name)) continue;

    const skillDir = join(opts.dir, entry.name);
    const skillMdPath = join(skillDir, 'SKILL.md');

    let isSymlink = entry.isSymbolicLink();
    if (!isSymlink) {
      try {
        const st = await lstat(skillMdPath);
        isSymlink = st.isSymbolicLink();
      } catch {
        // Handled below if SKILL.md is missing
      }
    }

    if (!existsSync(skillMdPath)) {
      if (entry.isSymbolicLink()) {
        broken.push({
          path: shortenHome(skillDir, opts.home),
          rootLabel: opts.rootLabel,
          reason: 'Broken symlink or missing SKILL.md',
        });
      }
      continue;
    }

    let resolvedRealPath = skillMdPath;
    try {
      resolvedRealPath = await realpath(skillMdPath);
    } catch {
      broken.push({
        path: shortenHome(skillMdPath, opts.home),
        rootLabel: opts.rootLabel,
        reason: 'Unresolvable symlink target',
      });
      continue;
    }

    let source: string;
    try {
      source = await readFile(skillMdPath, 'utf8');
    } catch {
      broken.push({
        path: shortenHome(skillMdPath, opts.home),
        rootLabel: opts.rootLabel,
        reason: 'Unreadable SKILL.md',
      });
      continue;
    }

    const parsed = parseSkillDocument(source, entry.name);
    const rawName = parsed.name || entry.name;
    const effectiveName = opts.pluginName ? `${opts.pluginName}:${rawName}` : rawName;
    const displayPath = shortenHome(skillMdPath, opts.home);
    const estTokens = estimateSkillMetadataTokens({
      name: effectiveName,
      description: parsed.description,
      skillPath: displayPath,
    });

    found.push({
      effectiveName,
      rawName,
      description: parsed.description,
      estTokens,
      descriptionChars: parsed.description.length,
      bodyBytes: parsed.bodyBytes,
      skillMdPath,
      realPath: resolvedRealPath,
      isSymlink,
      rootId: opts.rootId,
      rootLabel: opts.rootLabel,
      scope: opts.scope,
      precedenceRank: opts.precedenceRank,
      ...(opts.pluginName ? { pluginName: opts.pluginName } : {}),
    });
  }

  return { found, broken };
}

async function scanManifestSkills(opts: {
  manifestPath: string;
  baseDir: string;
  repoRoot: string;
  rootId: string;
  rootLabel: string;
  scope: RootScope;
  precedenceRank: number;
  home: string;
  globalExclude: Set<string>;
  visited?: Set<string>;
}): Promise<{ found: DiscoveredSkill[]; broken: BrokenSkillEntry[]; exists: boolean }> {
  const visited = opts.visited ?? new Set<string>();
  const resolvedManifest = resolve(opts.manifestPath);
  if (visited.has(resolvedManifest) || !existsSync(resolvedManifest)) {
    return { found: [], broken: [], exists: existsSync(resolvedManifest) };
  }
  visited.add(resolvedManifest);

  const manifest = await readJsonSafe<SkillsManifest>(resolvedManifest);
  if (!manifest) {
    return { found: [], broken: [], exists: true };
  }

  for (const ex of manifest.exclude ?? []) {
    opts.globalExclude.add(ex);
  }

  const found: DiscoveredSkill[] = [];
  const broken: BrokenSkillEntry[] = [];

  for (const inh of manifest.inherits ?? []) {
    if (!inh.path) continue;
    const inhPath = isAbsolute(inh.path) ? inh.path : resolve(opts.baseDir, inh.path);
    const res = await scanManifestSkills({
      ...opts,
      manifestPath: inhPath,
      baseDir: dirname(inhPath),
      visited,
    });
    const inc = inh.include_only ? new Set(inh.include_only) : null;
    const exc = inh.exclude ? new Set(inh.exclude) : null;
    for (const s of res.found) {
      if (inc && !inc.has(s.rawName) && !inc.has(basename(dirname(s.skillMdPath)))) continue;
      if (exc && (exc.has(s.rawName) || exc.has(basename(dirname(s.skillMdPath))))) continue;
      found.push(s);
    }
    broken.push(...res.broken);
  }

  for (const entry of manifest.entries ?? []) {
    if (!entry.path) continue;
    let targetPath = isAbsolute(entry.path) ? entry.path : resolve(opts.baseDir, entry.path);
    if (!existsSync(targetPath) && !isAbsolute(entry.path)) {
      const repoFallback = resolve(opts.repoRoot, entry.path);
      if (existsSync(repoFallback)) targetPath = repoFallback;
    }
    if (!existsSync(targetPath)) continue;

    const includeOnly = entry.include_only ? new Set(entry.include_only) : undefined;
    const exclude = entry.exclude ? new Set(entry.exclude) : undefined;

    if (existsSync(join(targetPath, 'SKILL.md'))) {
      const parentDir = dirname(targetPath);
      const folderName = basename(targetPath);
      const res = await scanSkillFolderOneLevel({
        dir: parentDir,
        rootId: opts.rootId,
        rootLabel: opts.rootLabel,
        scope: opts.scope,
        precedenceRank: opts.precedenceRank,
        home: opts.home,
        includeOnly: new Set([folderName]),
        exclude,
      });
      found.push(...res.found);
      broken.push(...res.broken);
    } else {
      const res = await scanSkillFolderOneLevel({
        dir: targetPath,
        rootId: opts.rootId,
        rootLabel: opts.rootLabel,
        scope: opts.scope,
        precedenceRank: opts.precedenceRank,
        home: opts.home,
        includeOnly,
        exclude,
      });
      found.push(...res.found);
      broken.push(...res.broken);
    }
  }

  return { found, broken, exists: true };
}

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  usage();
  process.exit(0);
}

const home = homedir();
const workspaceDirs = findAncestorDirsUpToGitRoot(args.cwd);
const repoRoot = workspaceDirs[workspaceDirs.length - 1];

const allDiscovered: DiscoveredSkill[] = [];
const allBroken: BrokenSkillEntry[] = [];
const rootSummaries: RootSummary[] = [];
const globalExclude = new Set<string>();
let rank = 1;

// 1. Workspace discovery (CWD up to repo root)
for (const wsDir of workspaceDirs) {
  const relLabel = shortenHome(wsDir, home);
  const dotCandidates = [
    { rel: '.agents/skills', advisory: undefined },
    { rel: '.agent/skills', advisory: 'Legacy .agent/ folder; prefer .agents/skills/.' },
    { rel: '_agents/skills', advisory: 'Legacy _agents/ folder; prefer .agents/skills/.' },
    { rel: '_agent/skills', advisory: 'Legacy _agent/ folder; prefer .agents/skills/.' },
  ];

  for (const cand of dotCandidates) {
    const fullPath = join(wsDir, cand.rel);
    const exists = existsSync(fullPath);
    const res = await scanSkillFolderOneLevel({
      dir: fullPath,
      rootId: `ws:${fullPath}`,
      rootLabel: `${relLabel}/${cand.rel}`,
      scope: 'workspace',
      precedenceRank: rank++,
      home,
    });
    if (exists) {
      rootSummaries.push({
        id: `ws:${fullPath}`,
        label: `${relLabel}/${cand.rel}`,
        path: fullPath,
        scope: 'workspace',
        exists: true,
        skillCount: res.found.length,
        estTokens: res.found.reduce((s, item) => s + item.estTokens, 0),
        ...(cand.advisory && res.found.length > 0 ? { advisory: cand.advisory } : {}),
      });
    }
    allDiscovered.push(...res.found);
    allBroken.push(...res.broken);
  }

  // Workspace plugins (.agents/plugins/<plugin>/skills)
  const wsPluginsDir = join(wsDir, '.agents', 'plugins');
  if (existsSync(wsPluginsDir)) {
    const pluginEntries = await readdir(wsPluginsDir, { withFileTypes: true }).catch(() => []);
    let pluginSkillCount = 0;
    let pluginTokens = 0;
    for (const pEntry of pluginEntries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (!pEntry.isDirectory() && !pEntry.isSymbolicLink()) continue;
      const pluginDir = join(wsPluginsDir, pEntry.name);
      const manifest = await readJsonSafe<{ name?: string; disabled?: boolean }>(
        join(pluginDir, 'plugin.json'),
      );
      if (manifest?.disabled === true) continue;
      const pluginName = manifest?.name || pEntry.name;
      const res = await scanSkillFolderOneLevel({
        dir: join(pluginDir, 'skills'),
        rootId: `ws-plugins:${wsPluginsDir}`,
        rootLabel: `${relLabel}/.agents/plugins`,
        scope: 'workspace',
        precedenceRank: rank++,
        home,
        pluginName,
      });
      pluginSkillCount += res.found.length;
      pluginTokens += res.found.reduce((s, item) => s + item.estTokens, 0);
      allDiscovered.push(...res.found);
      allBroken.push(...res.broken);
    }
    if (pluginSkillCount > 0) {
      rootSummaries.push({
        id: `ws-plugins:${wsPluginsDir}`,
        label: `${relLabel}/.agents/plugins/*/skills`,
        path: wsPluginsDir,
        scope: 'workspace',
        exists: true,
        skillCount: pluginSkillCount,
        estTokens: pluginTokens,
      });
    }
  }

  // Workspace manifest (.agents/skills.json)
  const wsManifestPath = join(wsDir, '.agents', 'skills.json');
  if (existsSync(wsManifestPath)) {
    const res = await scanManifestSkills({
      manifestPath: wsManifestPath,
      baseDir: wsDir,
      repoRoot,
      rootId: `ws-manifest:${wsManifestPath}`,
      rootLabel: `${relLabel}/.agents/skills.json`,
      scope: 'workspace',
      precedenceRank: rank++,
      home,
      globalExclude,
    });
    rootSummaries.push({
      id: `ws-manifest:${wsManifestPath}`,
      label: `${relLabel}/.agents/skills.json`,
      path: wsManifestPath,
      scope: 'workspace',
      exists: true,
      skillCount: res.found.length,
      estTokens: res.found.reduce((s, item) => s + item.estTokens, 0),
    });
    allDiscovered.push(...res.found);
    allBroken.push(...res.broken);
  }
}

// 2. Global discovery
let builtinSkillCount = 0;
let mcpServerCount = 0;

if (args.includeGlobal) {
  const globalConfig = await readJsonSafe<{
    plugins?: Record<string, { enabled?: boolean }>;
  }>(join(home, '.gemini', 'config', 'config.json'));

  const mcpConfig = await readJsonSafe<{ mcpServers?: Record<string, unknown> }>(
    join(home, '.gemini', 'config', 'mcp_config.json'),
  );
  if (mcpConfig?.mcpServers && typeof mcpConfig.mcpServers === 'object') {
    mcpServerCount = Object.keys(mcpConfig.mcpServers).length;
  }

  const globalSkillRoots: Array<{
    path: string;
    label: string;
    advisory?: string;
  }> = [
    {
      path: join(home, '.gemini', 'antigravity-cli', 'skills'),
      label: '~/.gemini/antigravity-cli/skills',
      advisory:
        'Loaded by Antigravity CLI only (ignored by Antigravity App); takes highest CLI priority.',
    },
    {
      path: join(home, '.gemini', 'skills'),
      label: '~/.gemini/skills',
      advisory:
        'Loaded by Antigravity CLI only (ignored by Antigravity App); takes highest CLI priority.',
    },
    {
      path: join(home, '.gemini', 'config', 'skills'),
      label: '~/.gemini/config/skills',
    },
    {
      path: join(home, '.agents', 'skills'),
      label: '~/.agents/skills',
    },
    {
      path: join(home, '.gemini', 'antigravity', 'skills'),
      label: '~/.gemini/antigravity/skills',
      advisory: 'Legacy Antigravity IDE global path; prefer ~/.gemini/config/skills/.',
    },
  ];

  // Scan ~/.gemini/config/skills and ~/.gemini/config/plugins before ~/.agents/skills
  for (const root of globalSkillRoots.slice(0, 3)) {
    const exists = existsSync(root.path);
    const res = await scanSkillFolderOneLevel({
      dir: root.path,
      rootId: `global:${root.path}`,
      rootLabel: root.label,
      scope: 'global',
      precedenceRank: rank++,
      home,
    });
    if (exists) {
      rootSummaries.push({
        id: `global:${root.path}`,
        label: root.label,
        path: root.path,
        scope: 'global',
        exists: true,
        skillCount: res.found.length,
        estTokens: res.found.reduce((s, item) => s + item.estTokens, 0),
        ...(root.advisory && res.found.length > 0 ? { advisory: root.advisory } : {}),
      });
    }
    allDiscovered.push(...res.found);
    allBroken.push(...res.broken);
  }

  // Global plugins (~/.gemini/config/plugins/<plugin>/skills)
  const globalPluginsDir = join(home, '.gemini', 'config', 'plugins');
  if (existsSync(globalPluginsDir)) {
    const pluginEntries = await readdir(globalPluginsDir, { withFileTypes: true }).catch(() => []);
    let pluginSkillCount = 0;
    let pluginTokens = 0;
    for (const pEntry of pluginEntries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (!pEntry.isDirectory() && !pEntry.isSymbolicLink()) continue;
      const pluginDir = join(globalPluginsDir, pEntry.name);
      if (await isPluginDisabledGlobal(pluginDir, pEntry.name, globalConfig)) continue;
      const manifest = await readJsonSafe<{ name?: string }>(join(pluginDir, 'plugin.json'));
      const pluginName = manifest?.name || pEntry.name;
      const res = await scanSkillFolderOneLevel({
        dir: join(pluginDir, 'skills'),
        rootId: `global-plugins:${globalPluginsDir}`,
        rootLabel: '~/.gemini/config/plugins/*/skills',
        scope: 'global',
        precedenceRank: rank++,
        home,
        pluginName,
      });
      pluginSkillCount += res.found.length;
      pluginTokens += res.found.reduce((s, item) => s + item.estTokens, 0);
      allDiscovered.push(...res.found);
      allBroken.push(...res.broken);
    }
    if (pluginSkillCount > 0) {
      rootSummaries.push({
        id: `global-plugins:${globalPluginsDir}`,
        label: '~/.gemini/config/plugins/*/skills',
        path: globalPluginsDir,
        scope: 'global',
        exists: true,
        skillCount: pluginSkillCount,
        estTokens: pluginTokens,
      });
    }
  }

  // Global manifest (~/.gemini/config/skills.json)
  const globalManifestPath = join(home, '.gemini', 'config', 'skills.json');
  if (existsSync(globalManifestPath)) {
    const res = await scanManifestSkills({
      manifestPath: globalManifestPath,
      baseDir: join(home, '.gemini', 'config'),
      repoRoot,
      rootId: `global-manifest:${globalManifestPath}`,
      rootLabel: '~/.gemini/config/skills.json',
      scope: 'global',
      precedenceRank: rank++,
      home,
      globalExclude,
    });
    rootSummaries.push({
      id: `global-manifest:${globalManifestPath}`,
      label: '~/.gemini/config/skills.json',
      path: globalManifestPath,
      scope: 'global',
      exists: true,
      skillCount: res.found.length,
      estTokens: res.found.reduce((s, item) => s + item.estTokens, 0),
    });
    allDiscovered.push(...res.found);
    allBroken.push(...res.broken);
  }

  // Remaining global roots (~/.agents/skills, ~/.gemini/antigravity/skills)
  for (const root of globalSkillRoots.slice(3)) {
    const exists = existsSync(root.path);
    const res = await scanSkillFolderOneLevel({
      dir: root.path,
      rootId: `global:${root.path}`,
      rootLabel: root.label,
      scope: 'global',
      precedenceRank: rank++,
      home,
    });
    if (exists) {
      rootSummaries.push({
        id: `global:${root.path}`,
        label: root.label,
        path: root.path,
        scope: 'global',
        exists: true,
        skillCount: res.found.length,
        estTokens: res.found.reduce((s, item) => s + item.estTokens, 0),
        ...(root.advisory && res.found.length > 0 ? { advisory: root.advisory } : {}),
      });
    }
    allDiscovered.push(...res.found);
    allBroken.push(...res.broken);
  }

  // Built-in skills count (informational only; not counted as user duplicates)
  const builtinDir = join(home, '.gemini', 'antigravity', 'builtin', 'skills');
  if (existsSync(builtinDir)) {
    const entries = await readdir(builtinDir, { withFileTypes: true }).catch(() => []);
    builtinSkillCount = entries.filter((e) => e.isDirectory() && !e.name.startsWith('.')).length;
  }
}

// Apply top-level manifest excludes (CLI-only roots are exempt per Antigravity docs)
const activeEntries = allDiscovered.filter((item) => {
  if (
    item.rootLabel === '~/.gemini/antigravity-cli/skills' ||
    item.rootLabel === '~/.gemini/skills'
  ) {
    return true;
  }
  const folderName = basename(dirname(item.skillMdPath));
  return !globalExclude.has(item.rawName) && !globalExclude.has(folderName);
});

// Group by effectiveName
const byName = new Map<string, DiscoveredSkill[]>();
for (const entry of activeEntries) {
  const list = byName.get(entry.effectiveName) ?? [];
  list.push(entry);
  byName.set(entry.effectiveName, list);
}

const activeSkills: DiscoveredSkill[] = [];
const physicalDuplicates: Array<{
  name: string;
  winner: { root: string; path: string };
  shadowed: Array<{ root: string; path: string }>;
}> = [];
const symlinkAliases: Array<{
  name: string;
  realPath: string;
  locations: string[];
}> = [];

for (const [name, entries] of Array.from(byName.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
  entries.sort((a, b) => a.precedenceRank - b.precedenceRank);
  const winner = entries[0];
  activeSkills.push(winner);

  if (entries.length > 1) {
    const distinctRealPaths = new Set(entries.map((e) => e.realPath));
    if (distinctRealPaths.size > 1) {
      physicalDuplicates.push({
        name,
        winner: {
          root: winner.rootLabel,
          path: shortenHome(winner.skillMdPath, home),
        },
        shadowed: entries
          .slice(1)
          .filter((e) => e.realPath !== winner.realPath)
          .map((e) => ({
            root: e.rootLabel,
            path: shortenHome(e.skillMdPath, home),
          })),
      });
    } else {
      symlinkAliases.push({
        name,
        realPath: shortenHome(winner.realPath, home),
        locations: entries.map((e) => e.rootLabel),
      });
    }
  }
}

const totalTokens = activeSkills.reduce((sum, s) => sum + s.estTokens, 0);
const pctOfCap = Number(((totalTokens / ANTIGRAVITY_CUSTOMIZATION_BUDGET) * 100).toFixed(1));
const budgetStatus =
  totalTokens <= 5_000 ? 'OK' : totalTokens <= 10_000 ? 'CAUTION' : 'HIGH';

const heaviestSkills = [...activeSkills]
  .sort((a, b) => b.estTokens - a.estTokens)
  .slice(0, 10)
  .map((s) => ({
    name: s.effectiveName,
    estTokens: s.estTokens,
    descriptionChars: s.descriptionChars,
    root: s.rootLabel,
  }));

const oversizedDescriptions = activeSkills
  .filter((s) => s.descriptionChars > 600)
  .map((s) => ({
    name: s.effectiveName,
    descriptionChars: s.descriptionChars,
    estTokens: s.estTokens,
    root: s.rootLabel,
  }));

const oversizedBodies = activeSkills
  .filter((s) => s.bodyBytes > ANTIGRAVITY_PRELOAD_BODY_BYTES)
  .map((s) => ({
    name: s.effectiveName,
    bodyBytes: s.bodyBytes,
    root: s.rootLabel,
  }));

const activeNames = new Set(activeSkills.map((s) => s.rawName));
const triggerCollisions = KNOWN_COLLISIONS.filter(
  (c) => activeNames.has(c.pair[0]) && activeNames.has(c.pair[1]),
);
const noisySkills = NOISY_OR_TEMPLATE_SKILLS.filter((n) => activeNames.has(n.name));

const recommendations: string[] = [];
if (physicalDuplicates.length > 0) {
  recommendations.push(
    `Remove or deduplicate ${physicalDuplicates.length} physically duplicated skill(s) across roots (prefer symlinks over --copy when targeting multiple agents).`,
  );
}
if (totalTokens > 5_000) {
  recommendations.push(
    `Global/active skill metadata is ~${totalTokens} tokens (${pctOfCap}% of Antigravity's 20k Other Customizations cap, shared with MCP tools). Keep only 'core-global' global and scope domain presets per project.`,
  );
} else if (activeSkills.length > 25) {
  recommendations.push(
    `${activeSkills.length} active skills discovered (~${totalTokens} tokens). Even within budget, trimming global skills to 'core-global' reduces routing noise.`,
  );
}
if (triggerCollisions.length > 0) {
  recommendations.push(
    `Resolve ${triggerCollisions.length} trigger-collision pair(s) by keeping only one skill from each overlapping pair.`,
  );
}
if (noisySkills.length > 0) {
  recommendations.push(
    `Remove noisy/template skill(s): ${noisySkills.map((n) => n.name).join(', ')}.`,
  );
}
if (oversizedBodies.length > 0) {
  recommendations.push(
    `${oversizedBodies.length} skill(s) exceed Antigravity's 24 KB preloaded body cap; offload deep detail to references/.`,
  );
}
if (allBroken.length > 0) {
  recommendations.push(`Fix or remove ${allBroken.length} broken skill symlink(s)/entry(ies).`);
}
if (recommendations.length === 0) {
  recommendations.push('Antigravity skill discovery and metadata budget look healthy.');
}

const report = {
  cwd: shortenHome(args.cwd, home),
  repoRoot: shortenHome(repoRoot, home),
  includeGlobal: args.includeGlobal,
  budget: {
    otherCustomizationsCap: ANTIGRAVITY_CUSTOMIZATION_BUDGET,
    rulesCap: 20_000,
    activeSkillCount: activeSkills.length,
    estSkillMetadataTokens: totalTokens,
    pctOfCap,
    status: budgetStatus,
    configuredMcpServers: mcpServerCount,
    builtinSkillsDetected: builtinSkillCount,
  },
  roots: rootSummaries.map((r) => ({
    label: r.label,
    scope: r.scope,
    skillCount: r.skillCount,
    estTokens: r.estTokens,
    ...(r.advisory ? { advisory: r.advisory } : {}),
  })),
  physicalDuplicates,
  symlinkAliasesCount: symlinkAliases.length,
  brokenEntries: allBroken,
  triggerCollisions,
  noisySkills,
  oversizedDescriptions,
  oversizedBodies,
  heaviestSkills,
  recommendations,
};

if (args.json) {
  console.log(JSON.stringify(report, null, 2));
  process.exit(0);
}

console.log('Antigravity Skills Doctor (read-only)');
console.log(`Workspace: ${report.cwd} (repo root: ${report.repoRoot})`);
console.log('');

console.log('Discovery roots:');
if (rootSummaries.length === 0) {
  console.log('  (no workspace or global skill roots found)');
} else {
  for (const r of rootSummaries) {
    console.log(
      `  - ${r.label} [${r.scope}]: ${r.skillCount} skill(s), ~${r.estTokens} tokens${r.advisory ? ` — ${r.advisory}` : ''}`,
    );
  }
}
if (builtinSkillCount > 0) {
  console.log(`  - Built-in Antigravity skills (informational): ${builtinSkillCount}`);
}
console.log('');

console.log(
  `Budget summary: ${activeSkills.length} active unique skill(s) = ~${totalTokens} tokens (${pctOfCap}% of ${ANTIGRAVITY_CUSTOMIZATION_BUDGET.toLocaleString('en-US')} Other Customizations cap) [${budgetStatus}]`,
);
if (mcpServerCount > 0) {
  console.log(
    `Shared budget note: ${mcpServerCount} MCP server(s) configured in ~/.gemini/config/mcp_config.json also share this 20,000-token cap (Rules have a separate 20,000-token cap).`,
  );
} else {
  console.log(
    'Shared budget note: Custom subagents, workflows, and MCP tools share this 20,000-token cap (Rules have a separate 20,000-token cap).',
  );
}
console.log('');

if (physicalDuplicates.length > 0) {
  console.log(`Physical duplicates / shadowed skills (${physicalDuplicates.length}):`);
  for (const dup of physicalDuplicates) {
    const shadowedList = dup.shadowed.map((s) => `${s.root} (${s.path})`).join(', ');
    console.log(`  - ${dup.name}: winner ${dup.winner.root}; shadowed: ${shadowedList}`);
  }
  console.log('');
} else {
  console.log('Physical duplicates: none');
}

if (symlinkAliases.length > 0) {
  console.log(`Symlinked aliases (deduplicated by Antigravity): ${symlinkAliases.length}`);
}

if (allBroken.length > 0) {
  console.log(`Broken entries (${allBroken.length}):`);
  for (const b of allBroken) {
    console.log(`  - ${b.path} (${b.rootLabel}): ${b.reason}`);
  }
  console.log('');
}

if (triggerCollisions.length > 0) {
  console.log(`Trigger collisions (${triggerCollisions.length}):`);
  for (const c of triggerCollisions) {
    console.log(`  - ${c.pair[0]} <-> ${c.pair[1]}: ${c.reason}`);
  }
  console.log('');
}

if (noisySkills.length > 0) {
  console.log(`Noisy / template skills (${noisySkills.length}):`);
  for (const n of noisySkills) {
    console.log(`  - ${n.name}: ${n.reason}`);
  }
  console.log('');
}

if (oversizedDescriptions.length > 0) {
  console.log(`Oversized descriptions (>600 chars, ${oversizedDescriptions.length}):`);
  for (const d of oversizedDescriptions) {
    console.log(`  - ${d.name}: ${d.descriptionChars} chars (~${d.estTokens} tokens) [${d.root}]`);
  }
  console.log('');
}

if (oversizedBodies.length > 0) {
  console.log(`Oversized SKILL.md bodies (>24 KB preload cap, ${oversizedBodies.length}):`);
  for (const b of oversizedBodies) {
    console.log(`  - ${b.name}: ${b.bodyBytes} bytes [${b.root}]`);
  }
  console.log('');
}

if (heaviestSkills.length > 0) {
  console.log('Top heaviest skills by metadata tokens:');
  for (const s of heaviestSkills.slice(0, 5)) {
    console.log(`  - ${s.name}: ~${s.estTokens} tokens (${s.descriptionChars} chars) [${s.root}]`);
  }
  console.log('');
}

console.log('Recommendations:');
for (const rec of recommendations) {
  console.log(`  - ${rec}`);
}
