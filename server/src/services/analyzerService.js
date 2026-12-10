import { env } from '../config/env.js';

const PRIORITY_FILES = [
  'readme.md',
  'package.json',
  'requirements.txt',
  'pyproject.toml',
  'go.mod',
  'cargo.toml',
  'pom.xml',
  'composer.json',
  'dockerfile',
  'docker-compose.yml',
  'docker-compose.yaml',
  '.env.example',
  'tsconfig.json',
  'vite.config.js',
  'vite.config.ts',
  'next.config.js',
  'next.config.mjs',
  'next.config.ts',
];

/**
 * Build a capped nested folder/file tree from flat GitHub tree entries.
 */
export function buildFolderStructure(entries, maxNodes = 450) {
  const root = {
    name: '/',
    path: '',
    type: 'dir',
    children: [],
  };

  let added = 0;
  const dirMap = new Map([['', root]]);

  // Sort directories before files and shallow paths first
  const sorted = [...entries].sort((a, b) => {
    const depthA = a.path.split('/').length;
    const depthB = b.path.split('/').length;
    if (depthA !== depthB) return depthA - depthB;
    if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
    return a.path.localeCompare(b.path);
  });

  for (const entry of sorted) {
    if (added >= maxNodes) break;

    const parts = entry.path.split('/');
    const name = parts[parts.length - 1];
    const parentPath = parts.slice(0, -1).join('/');

    let parentNode = dirMap.get(parentPath);
    if (!parentNode) {
      // Ensure intermediate directories exist
      let currentPath = '';
      parentNode = root;
      for (const seg of parts.slice(0, -1)) {
        currentPath = currentPath ? `${currentPath}/${seg}` : seg;
        if (!dirMap.has(currentPath)) {
          if (added >= maxNodes) break;
          const intermediate = { name: seg, path: currentPath, type: 'dir', children: [] };
          parentNode.children.push(intermediate);
          dirMap.set(currentPath, intermediate);
          added += 1;
        }
        parentNode = dirMap.get(currentPath);
      }
    }

    if (!parentNode || added >= maxNodes) break;

    if (entry.type === 'dir') {
      if (!dirMap.has(entry.path)) {
        const dirNode = { name, path: entry.path, type: 'dir', children: [] };
        parentNode.children.push(dirNode);
        dirMap.set(entry.path, dirNode);
        added += 1;
      }
    } else {
      parentNode.children.push({
        name,
        path: entry.path,
        type: 'file',
        size: entry.size || 0,
      });
      added += 1;
    }
  }

  const sortTree = (node) => {
    if (!node.children) return;
    node.children.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    for (const child of node.children) {
      if (child.type === 'dir') sortTree(child);
    }
  };

  sortTree(root);
  return root;
}

/**
 * Score repository files to pick the most informative manifests, configs, entrypoints, and modules.
 */
export function selectImportantFiles(entries, maxFiles = env.limits.maxFilesToAnalyze) {
  const files = entries.filter((e) => e.type === 'file');

  const scored = files.map((file) => {
    const lower = file.path.toLowerCase();
    const base = lower.split('/').pop() || '';
    const depth = lower.split('/').length;
    let score = 0;

    if (PRIORITY_FILES.includes(base)) score += 100 - depth * 5;
    if (base === 'package.json' && depth <= 2) score += 120;
    if (base === 'readme.md' && depth === 1) score += 110;

    if (/^(index|main|app|server|cli)\.(js|jsx|ts|tsx|py|go|rs|java)$/.test(base)) {
      score += 80 - depth * 6;
    }
    if (/(routes?|controllers?|models?|services?|middleware|schema|config|db|auth)\b/.test(lower)) {
      score += 55 - depth * 4;
    }
    if (/\.(test|spec)\./.test(lower) || lower.includes('__tests__')) {
      score -= 20;
    }
    if (/\.(css|scss|less|md|txt|svg|lock)$/.test(lower) && base !== 'readme.md' && base !== 'requirements.txt') {
      score -= 35;
    }
    if (file.size > env.limits.maxFileBytes * 2) {
      score -= 40;
    }

    return { path: file.path, size: file.size, score };
  });

  return scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxFiles)
    .map((item) => item.path);
}

/**
 * Extract dependencies from common manifest files fetched from GitHub.
 */
export function extractDependencies(fileContentsMap) {
  const deps = [];
  const seen = new Set();

  const pushDep = (name, version, source, kind = 'runtime') => {
    const cleanName = String(name || '').trim();
    if (!cleanName) return;
    const key = `${cleanName.toLowerCase()}::${source}`;
    if (seen.has(key)) return;
    seen.add(key);
    deps.push({
      name: cleanName,
      version: String(version || '').trim(),
      source,
      kind,
    });
  };

  for (const [filePath, content] of Object.entries(fileContentsMap)) {
    const base = filePath.split('/').pop()?.toLowerCase();

    if (base === 'package.json') {
      try {
        const pkg = JSON.parse(content);
        for (const [name, ver] of Object.entries(pkg.dependencies || {})) {
          pushDep(name, ver, filePath, 'runtime');
        }
        for (const [name, ver] of Object.entries(pkg.devDependencies || {})) {
          pushDep(name, ver, filePath, 'dev');
        }
        for (const [name, ver] of Object.entries(pkg.peerDependencies || {})) {
          pushDep(name, ver, filePath, 'peer');
        }
      } catch {
        // Ignore malformed package.json
      }
    } else if (base === 'requirements.txt') {
      const lines = content.split(/\r?\n/);
      for (const line of lines) {
        const cleaned = line.split('#')[0].trim();
        if (!cleaned || cleaned.startsWith('-')) continue;
        const match = cleaned.match(/^([A-Za-z0-9_.-]+(?:\[[A-Za-z0-9_,.-]+\])?)\s*([=<>!~].+)?$/);
        if (match) {
          pushDep(match[1], match[2] || '', filePath, 'runtime');
        }
      }
    } else if (base === 'pyproject.toml') {
      const depMatches = content.matchAll(/["']([A-Za-z0-9_.-]+)\s*([=<>!~][^"']*)?["']/g);
      let inDepsSection = false;
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (/^dependencies\s*=\s*\[/i.test(trimmed) || /^\[tool\.poetry\.dependencies\]/i.test(trimmed)) {
          inDepsSection = true;
          continue;
        }
        if (inDepsSection && (trimmed === ']' || (trimmed.startsWith('[') && !trimmed.includes('dependencies')))) {
          inDepsSection = false;
        }
        if (inDepsSection) {
          const kv = trimmed.match(/^([A-Za-z0-9_.-]+)\s*=\s*["']([^"']+)["']/);
          if (kv && kv[1].toLowerCase() !== 'python') {
            pushDep(kv[1], kv[2], filePath, 'runtime');
          }
          const arrItem = trimmed.match(/["']([A-Za-z0-9_.-]+)\s*([=<>!~][^"']*)?["']/);
          if (arrItem) {
            pushDep(arrItem[1], arrItem[2] || '', filePath, 'runtime');
          }
        }
      }
      void depMatches;
    } else if (base === 'go.mod') {
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        const req = trimmed.match(/^(?:require\s+)?([^\s/]+\/[^\s]+)\s+(v[^\s]+)/);
        if (req) {
          pushDep(req[1], req[2], filePath, 'runtime');
        }
      }
    } else if (base === 'cargo.toml') {
      let section = '';
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (trimmed.startsWith('[')) {
          section = trimmed.toLowerCase();
          continue;
        }
        if (section === '[dependencies]' || section === '[dev-dependencies]') {
          const kv = trimmed.match(/^([A-Za-z0-9_-]+)\s*=\s*(?:"([^"]+)"|\{[^}]*version\s*=\s*"([^"]+)")/);
          if (kv) {
            pushDep(kv[1], kv[2] || kv[3] || '', filePath, section === '[dev-dependencies]' ? 'dev' : 'runtime');
          }
        }
      }
    }
  }

  return deps.slice(0, 120);
}

function classifyLayer(dirOrPath) {
  const lower = dirOrPath.toLowerCase();
  if (/(client|frontend|web|ui|components|pages|views|src\/app)/.test(lower)) return 'Frontend / UI';
  if (/(server|backend|api|routes|controllers|handlers|endpoints)/.test(lower)) return 'API / Backend';
  if (/(models?|schemas?|entities|db|database|migrations|prisma)/.test(lower)) return 'Data / Models';
  if (/(services?|core|lib|utils?|helpers?|middleware|auth)/.test(lower)) return 'Core / Services';
  if (/(tests?|__tests__|spec|e2e)/.test(lower)) return 'Testing';
  if (/(docker|k8s|helm|\.github|ci|scripts|infra|deploy|config)/.test(lower)) return 'Infra / Config';
  return 'Module';
}

function parseImportsFromSnippet(filePath, content) {
  const imports = [];
  const jsMatches = content.matchAll(/(?:import\s+[^'"]*?from\s+|require\s*\(\s*)['"](\.[^'"]+)['"]/g);
  for (const m of jsMatches) {
    imports.push(m[1]);
  }
  const pyMatches = content.matchAll(/^(?:from|import)\s+([a-zA-Z0-9_.]+)/gm);
  for (const m of pyMatches) {
    if (!m[1].includes('.')) continue;
    imports.push(m[1]);
  }
  return imports.slice(0, 15);
}

/**
 * Deterministic structural analysis + React Flow graph builder.
 */
export function buildBaselineAnalysis({ metadata, languages, entries, dependencies, fileContentsMap }) {
  const paths = entries.map((e) => e.path);
  const lowerPaths = paths.map((p) => p.toLowerCase());

  const hasReadme = lowerPaths.some((p) => /^readme(\.[a-z]+)?$/.test(p.split('/').pop() || ''));
  const hasTests = lowerPaths.some((p) => /(^|\/)(tests?|__tests__|spec)(\/|$)|\.(test|spec)\.[a-z]+$/.test(p));
  const hasLinting = lowerPaths.some((p) => /(\.eslintrc|eslint\.config|\.prettierrc|biome\.json|ruff\.toml|\.flake8)/.test(p));
  const hasCiCd = lowerPaths.some((p) => p.startsWith('.github/workflows/') || p === '.gitlab-ci.yml');
  const hasDocker = lowerPaths.some((p) => /(^|\/)dockerfile$|docker-compose\.ya?ml$/.test(p));
  const hasEnvExample = lowerPaths.some((p) => /\.env\.example$|\.env\.sample$/.test(p));

  let score = 50;
  if (hasReadme) score += 12;
  if (hasTests) score += 14;
  if (hasLinting) score += 8;
  if (hasCiCd) score += 8;
  if (hasEnvExample) score += 4;
  if (hasDocker) score += 4;
  score = Math.min(96, score);

  const topDirs = Array.from(
    new Set(
      entries
        .filter((e) => e.path.includes('/'))
        .map((e) => e.path.split('/')[0])
    )
  ).slice(0, 10);

  const entryPoints = paths
    .filter((p) => /(^|\/)(index|main|app|server)\.(js|jsx|ts|tsx|py|go|rs|java)$/.test(p.toLowerCase()))
    .slice(0, 8);

  // Build clean React Flow nodes grouped by layer
  const nodes = [];
  const edges = [];

  const rootNodeId = 'repo-root';
  nodes.push({
    id: rootNodeId,
    type: 'architectureNode',
    position: { x: 320, y: 20 },
    data: {
      label: metadata.repositoryName,
      category: 'Repository',
      path: '/',
      description: metadata.description || `${metadata.primaryLanguage} repository (${entries.length} indexed items)`,
      fileCount: entries.filter((e) => e.type === 'file').length,
    },
  });

  const dirGroups = topDirs.length > 0 ? topDirs : ['root'];
  const spacingX = 240;
  const startX = Math.max(20, 340 - ((dirGroups.length - 1) * spacingX) / 2);

  const dirNodeIds = new Map();
  dirGroups.forEach((dir, idx) => {
    const id = `dir-${dir.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    dirNodeIds.set(dir, id);
    const childFiles = entries.filter((e) => e.type === 'file' && (dir === 'root' ? !e.path.includes('/') : e.path.startsWith(`${dir}/`)));
    const category = classifyLayer(dir);

    nodes.push({
      id,
      type: 'architectureNode',
      position: { x: startX + idx * spacingX, y: 170 },
      data: {
        label: dir === 'root' ? 'Root Files' : `${dir}/`,
        category,
        path: dir === 'root' ? '/' : dir,
        description: `${category} (${childFiles.length} files)`,
        fileCount: childFiles.length,
      },
    });

    edges.push({
      id: `edge-root-${id}`,
      source: rootNodeId,
      target: id,
      label: 'contains',
      animated: false,
    });
  });

  // Add key inspected source modules on row 3
  const snippetPaths = Object.keys(fileContentsMap).filter((p) => !p.toLowerCase().endsWith('readme.md'));
  const selectedModules = snippetPaths.slice(0, 8);
  const modStartX = Math.max(20, 340 - ((selectedModules.length - 1) * 230) / 2);

  const pathToNodeId = new Map();
  selectedModules.forEach((filePath, idx) => {
    const id = `mod-${idx}`;
    pathToNodeId.set(filePath, id);
    const topDir = filePath.includes('/') ? filePath.split('/')[0] : 'root';
    const parentId = dirNodeIds.get(topDir) || rootNodeId;
    const category = classifyLayer(filePath);

    nodes.push({
      id,
      type: 'architectureNode',
      position: { x: modStartX + idx * 230, y: 340 },
      data: {
        label: filePath.split('/').pop(),
        category,
        path: filePath,
        description: `Key ${category.toLowerCase()} file at ${filePath}`,
      },
    });

    edges.push({
      id: `edge-${parentId}-${id}`,
      source: parentId,
      target: id,
      label: 'module',
    });
  });

  // Infer module-to-module edges from relative imports
  for (const filePath of selectedModules) {
    const sourceId = pathToNodeId.get(filePath);
    const content = fileContentsMap[filePath] || '';
    const relImports = parseImportsFromSnippet(filePath, content);
    const baseDir = filePath.includes('/') ? filePath.split('/').slice(0, -1).join('/') : '';

    for (const imp of relImports) {
      const normalizedSeg = imp.split('/').pop()?.replace(/\.(js|jsx|ts|tsx|py)$/, '');
      if (!normalizedSeg) continue;
      const targetPath = selectedModules.find((candidate) => {
        if (candidate === filePath) return false;
        const candBase = candidate.split('/').pop()?.replace(/\.(js|jsx|ts|tsx|py)$/, '');
        return candBase === normalizedSeg || (baseDir && candidate.startsWith(baseDir) && candidate.includes(normalizedSeg));
      });
      if (targetPath) {
        const targetId = pathToNodeId.get(targetPath);
        const edgeId = `import-${sourceId}-${targetId}`;
        if (targetId && !edges.some((e) => e.id === edgeId)) {
          edges.push({
            id: edgeId,
            source: sourceId,
            target: targetId,
            label: 'imports',
            animated: true,
          });
        }
      }
    }
  }

  // Add dependency hub node if dependencies exist
  if (dependencies.length > 0) {
    const depId = 'external-deps';
    nodes.push({
      id: depId,
      type: 'architectureNode',
      position: { x: 320, y: 500 },
      data: {
        label: `External Dependencies (${dependencies.length})`,
        category: 'Dependencies',
        path: dependencies.map((d) => d.source).filter((v, i, a) => a.indexOf(v) === i).join(', '),
        description: dependencies
          .slice(0, 8)
          .map((d) => d.name)
          .join(', '),
      },
    });

    const pkgOwner = selectedModules.find((p) => p.endsWith('package.json') || p.endsWith('requirements.txt') || p.endsWith('go.mod'));
    const fromId = (pkgOwner && pathToNodeId.get(pkgOwner)) || rootNodeId;
    edges.push({
      id: `edge-${fromId}-${depId}`,
      source: fromId,
      target: depId,
      label: 'declares',
    });
  }

  const strengths = [];
  if (hasReadme) strengths.push('Includes README documentation for onboarding.');
  if (hasTests) strengths.push('Contains automated test files or test directories.');
  if (hasLinting) strengths.push('Configures code formatting or linting rules.');
  if (hasCiCd) strengths.push('Uses CI/CD workflow automation.');
  if (hasEnvExample) strengths.push('Provides environment variable template (.env.example).');
  if (strengths.length === 0) {
    strengths.push(`Uses ${metadata.primaryLanguage} with ${entries.length} indexed project items.`);
  }

  const observations = [
    `Primary language is ${metadata.primaryLanguage}${languages.length > 1 ? `, alongside ${languages.slice(1, 4).map((l) => l.name).join(', ')}` : ''}.`,
    `Top-level structure organizes code across ${topDirs.length > 0 ? topDirs.join(', ') : 'the repository root'}.`,
    dependencies.length > 0
      ? `Detected ${dependencies.length} declared dependencies across ${new Set(dependencies.map((d) => d.source)).size} manifest file(s).`
      : 'No standard dependency manifest (package.json, requirements.txt, go.mod, Cargo.toml) was detected in the top files.',
  ];

  const improvements = [];
  if (!hasReadme) improvements.push('Add a comprehensive README.md covering setup, environment variables, and architecture.');
  if (!hasTests) improvements.push('Add unit and integration tests to verify core modules and prevent regressions.');
  if (!hasLinting) improvements.push('Configure a linter and formatter (e.g., ESLint/Prettier or Ruff) for consistent code style.');
  if (!hasCiCd) improvements.push('Add a GitHub Actions workflow to run tests and builds on pull requests.');
  if (!hasEnvExample) improvements.push('Document required runtime configuration using a .env.example template.');
  if (improvements.length === 0) {
    improvements.push('Consider documenting module boundaries and API contracts directly inside key directories.');
  }

  const keyModules = selectedModules.slice(0, 8).map((p) => ({
    path: p,
    responsibility: `${classifyLayer(p)} module`,
  }));

  return {
    architecture: {
      summary: `${metadata.repositoryName} is a ${metadata.primaryLanguage} project${
        topDirs.length > 0 ? ` organized around ${topDirs.slice(0, 5).join(', ')}` : ''
      }.`,
      pattern: topDirs.some((d) => /client|frontend/i.test(d)) && topDirs.some((d) => /server|api|backend/i.test(d))
        ? 'Client-Server Full-Stack Architecture'
        : topDirs.some((d) => /src/i.test(d))
          ? 'Modular Source Architecture'
          : 'Flat / Single-Package Structure',
      entryPoints,
      keyModules,
      nodes,
      edges,
    },
    codeHealth: {
      score,
      summary: `Structural baseline score ${score}/100 based on documentation, testing, tooling, and modular organization.`,
      strengths,
      observations,
      improvements,
      metrics: {
        hasReadme,
        hasTests,
        hasLinting,
        hasCiCd,
        hasDocker,
        hasEnvExample,
      },
    },
  };
}
