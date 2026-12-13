import { env } from '../config/env.js';

function hasConfiguredLlm() {
  if (env.llmProvider === 'openai' || env.llmProvider === 'openai-compatible') {
    return Boolean(env.openaiApiKey);
  }
  return Boolean(env.geminiApiKey);
}

async function callGemini({ systemInstruction, prompt, jsonMode = false }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.geminiModel
  )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;

  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.2,
      ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
    },
  };

  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 200)}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  if (!text) throw new Error('Gemini API returned empty response.');
  return { text, model: env.geminiModel };
}

async function callOpenAICompatible({ systemInstruction, messages, jsonMode = false }) {
  const baseUrl = env.openaiBaseUrl.replace(/\/$/, '');
  const body = {
    model: env.openaiModel,
    temperature: 0.2,
    messages: [
      ...(systemInstruction ? [{ role: 'system', content: systemInstruction }] : []),
      ...messages,
    ],
    ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
  };

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.openaiApiKey}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`OpenAI-compatible API error (${response.status}): ${errText.slice(0, 200)}`);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content || '';
  if (!text) throw new Error('LLM returned empty response.');
  return { text, model: env.openaiModel };
}

async function runPrompt({ systemInstruction, prompt, messages, jsonMode = false }) {
  if (env.llmProvider === 'openai' || env.llmProvider === 'openai-compatible') {
    return callOpenAICompatible({
      systemInstruction,
      messages: messages || [{ role: 'user', content: prompt }],
      jsonMode,
    });
  }
  const combinedPrompt = messages
    ? messages.map((m) => `${m.role.toUpperCase()}: ${m.content}`).join('\n\n')
    : prompt;
  return callGemini({ systemInstruction, prompt: combinedPrompt, jsonMode });
}

function stripEmDashes(value) {
  return String(value || '').replace(/\s*[—–]\s*/g, ' - ');
}

function safeParseJson(rawText) {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

/**
 * Enrich baseline repository analysis with LLM insights when an API key is configured.
 */
export async function generateRepositoryInsights({
  metadata,
  languages,
  entries,
  dependencies,
  snippets,
  baseline,
}) {
  if (!hasConfiguredLlm()) {
    return {
      architecture: baseline.architecture,
      codeHealth: baseline.codeHealth,
      analysisSource: 'heuristic',
      llmModelUsed: '',
    };
  }

  const treeSample = entries
    .slice(0, 140)
    .map((e) => `${e.type === 'dir' ? '[DIR]' : '[FILE]'} ${e.path}`)
    .join('\n');

  const depSummary = dependencies
    .slice(0, 40)
    .map((d) => `${d.name}${d.version ? `@${d.version}` : ''} (${d.source})`)
    .join('\n');

  const snippetBlock = snippets
    .slice(0, 12)
    .map((s) => `--- FILE: ${s.path} ---\n${s.excerpt.slice(0, 2400)}`)
    .join('\n\n');

  const systemInstruction = `You are a senior software architect analyzing a GitHub repository.
Strictly base EVERY claim, file path, module name, and dependency on the repository context provided below.
Never invent file paths or features that are not present in the provided tree or file excerpts.
Never use em dashes or en dashes; use commas, colons, parentheses, or plain hyphens instead.
Return valid JSON matching the exact schema requested.`;

  const prompt = `Analyze this repository and return a JSON object with this exact structure:
{
  "architecture": {
    "summary": "2-4 sentence architectural explanation citing actual directories and entry files.",
    "pattern": "Short architecture pattern label (e.g. REST API + React SPA, CLI Tool, Library, Microservice)",
    "entryPoints": ["actual/file/path"],
    "keyModules": [
      { "path": "actual/file/path", "responsibility": "concise description of what this file does" }
    ]
  },
  "codeHealth": {
    "score": 0-100,
    "summary": "1-2 sentence assessment grounded in observed code.",
    "strengths": ["specific observed strength referencing actual files/configs"],
    "observations": ["specific architectural or code-quality observation"],
    "improvements": ["concrete actionable improvement referencing real files or missing practices"]
  }
}

REPOSITORY METADATA:
Name: ${metadata.owner}/${metadata.repositoryName}
Description: ${metadata.description || 'None'}
Primary Language: ${metadata.primaryLanguage}
Languages: ${languages.map((l) => `${l.name} (${l.percentage}%)`).join(', ') || 'Unknown'}

FILE TREE SAMPLE:
${treeSample}

DEPENDENCIES:
${depSummary || 'None detected'}

KEY FILE EXCERPTS:
${snippetBlock}`;

  try {
    const { text, model } = await runPrompt({ systemInstruction, prompt, jsonMode: true });
    const parsed = safeParseJson(text);

    const validPaths = new Set(entries.map((e) => e.path));
    const filterValidPaths = (arr) =>
      Array.isArray(arr) ? arr.filter((p) => typeof p === 'string' && validPaths.has(p)).slice(0, 10) : [];

    const keyModules = Array.isArray(parsed?.architecture?.keyModules)
      ? parsed.architecture.keyModules
          .filter((m) => m && typeof m.path === 'string' && validPaths.has(m.path))
          .slice(0, 10)
          .map((m) => ({
            path: m.path,
            responsibility: stripEmDashes(m.responsibility),
          }))
      : baseline.architecture.keyModules;

    // Enrich React Flow node descriptions with LLM module responsibilities when matched
    const respMap = new Map(keyModules.map((m) => [m.path, m.responsibility]));
    const enrichedNodes = baseline.architecture.nodes.map((node) => {
      const resp = respMap.get(node?.data?.path);
      if (!resp) return node;
      return {
        ...node,
        data: {
          ...node.data,
          description: resp,
        },
      };
    });

    const entryPoints = filterValidPaths(parsed?.architecture?.entryPoints);
    const llmScore = Number(parsed?.codeHealth?.score);

    return {
      architecture: {
        summary: stripEmDashes(parsed?.architecture?.summary || baseline.architecture.summary),
        pattern: stripEmDashes(parsed?.architecture?.pattern || baseline.architecture.pattern),
        entryPoints: entryPoints.length > 0 ? entryPoints : baseline.architecture.entryPoints,
        keyModules: keyModules.length > 0 ? keyModules : baseline.architecture.keyModules,
        nodes: enrichedNodes,
        edges: baseline.architecture.edges,
      },
      codeHealth: {
        score: Number.isFinite(llmScore) ? Math.max(0, Math.min(100, Math.round(llmScore))) : baseline.codeHealth.score,
        summary: stripEmDashes(parsed?.codeHealth?.summary || baseline.codeHealth.summary),
        strengths:
          Array.isArray(parsed?.codeHealth?.strengths) && parsed.codeHealth.strengths.length > 0
            ? parsed.codeHealth.strengths.slice(0, 6).map(stripEmDashes)
            : baseline.codeHealth.strengths,
        observations:
          Array.isArray(parsed?.codeHealth?.observations) && parsed.codeHealth.observations.length > 0
            ? parsed.codeHealth.observations.slice(0, 6).map(stripEmDashes)
            : baseline.codeHealth.observations,
        improvements:
          Array.isArray(parsed?.codeHealth?.improvements) && parsed.codeHealth.improvements.length > 0
            ? parsed.codeHealth.improvements.slice(0, 6).map(stripEmDashes)
            : baseline.codeHealth.improvements,
        metrics: baseline.codeHealth.metrics,
      },
      analysisSource: 'llm',
      llmModelUsed: model,
    };
  } catch (err) {
    console.warn('[LLM] Falling back to heuristic analysis:', err.message);
    return {
      architecture: baseline.architecture,
      codeHealth: baseline.codeHealth,
      analysisSource: 'heuristic',
      llmModelUsed: '',
    };
  }
}

/**
 * Flatten folderStructure tree back to a compact list of paths for AI Chat grounding.
 */
function flattenPaths(node, out = [], limit = 250) {
  if (!node || out.length >= limit) return out;
  if (node.path) {
    out.push(`${node.type === 'dir' ? '[DIR]' : '[FILE]'} ${node.path}`);
  }
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      if (out.length >= limit) break;
      flattenPaths(child, out, limit);
    }
  }
  return out;
}

function buildGroundedFallbackAnswer({ analysis, question, treePaths, allSnippets, reason }) {
  const qTokens = question
    .toLowerCase()
    .split(/[^a-z0-9_.-]+/)
    .filter((t) => t.length >= 3);

  const matchedSnippets = allSnippets.filter((s) => {
    const hay = `${s.path} ${s.excerpt}`.toLowerCase();
    return qTokens.some((tok) => hay.includes(tok));
  });

  const matchedTree = treePaths
    .filter((line) => qTokens.some((tok) => line.toLowerCase().includes(tok)))
    .slice(0, 8);

  const refs = Array.from(
    new Set([
      ...matchedSnippets.map((s) => s.path),
      ...matchedTree.map((l) => l.replace(/^\[(DIR|FILE)\]\s+/, '')),
    ])
  ).slice(0, 6);

  const lines = [
    `**Grounded Repository Summary (${analysis.owner}/${analysis.repositoryName})**`,
    '',
    reason ||
      'No live LLM API key (`GEMINI_API_KEY` or `OPENAI_API_KEY`) is currently configured on the server, so this response is built directly from the stored repository index:',
    '',
    `- **Architecture**: ${analysis.architecture?.summary || 'No summary available.'}`,
  ];

  if (matchedSnippets.length > 0) {
    lines.push(`- **Relevant inspected files**: ${matchedSnippets.map((s) => `\`${s.path}\``).join(', ')}`);
  } else if (matchedTree.length > 0) {
    lines.push(`- **Matching paths in tree**: ${matchedTree.map((m) => `\`${m.replace(/^\[(DIR|FILE)\]\s+/, '')}\``).join(', ')}`);
  } else {
    lines.push(`- **Entry points**: ${(analysis.architecture?.entryPoints || []).map((p) => `\`${p}\``).join(', ') || 'None detected'}`);
  }

  return {
    answer: lines.join('\n'),
    referencedFiles: refs,
  };
}

/**
 * Answer a user's question about an analyzed repository using grounded repository context.
 */
export async function answerCodebaseQuestion({ analysis, history, question, onDemandFiles = [] }) {
  const treePaths = flattenPaths(analysis.folderStructure, [], 220);
  const allSnippets = [...(analysis.contextSnippets || []), ...onDemandFiles];

  const validPaths = new Set([
    ...treePaths.map((line) => line.replace(/^\[(DIR|FILE)\]\s+/, '')),
    ...allSnippets.map((s) => s.path),
  ]);

  if (!hasConfiguredLlm()) {
    return buildGroundedFallbackAnswer({ analysis, question, treePaths, allSnippets });
  }

  const contextBlock = [
    `Repository: ${analysis.owner}/${analysis.repositoryName} (${analysis.repositoryUrl})`,
    `Description: ${analysis.description || 'None'}`,
    `Primary Language: ${analysis.primaryLanguage}`,
    `Languages: ${(analysis.languages || []).map((l) => `${l.name} ${l.percentage}%`).join(', ')}`,
    `Architecture Pattern: ${analysis.architecture?.pattern || 'Unknown'}`,
    `Architecture Summary: ${analysis.architecture?.summary || ''}`,
    `Entry Points: ${(analysis.architecture?.entryPoints || []).join(', ') || 'None identified'}`,
    `Dependencies: ${(analysis.dependencies || []).slice(0, 40).map((d) => `${d.name}@${d.version}`).join(', ') || 'None'}`,
    '',
    'FOLDER & FILE TREE (indexed subset):',
    treePaths.join('\n'),
    '',
    'RETRIEVED FILE CONTENTS:',
    allSnippets
      .slice(0, 16)
      .map((s) => `=== ${s.path} ===\n${s.excerpt.slice(0, 3200)}`)
      .join('\n\n'),
  ].join('\n');

  const systemInstruction = `You are GitLyze Assistant, an expert codebase guide helping a developer understand ${analysis.owner}/${analysis.repositoryName}.
CRITICAL GROUNDING RULES:
1. Only cite file paths, functions, endpoints, and dependencies that explicitly appear in the REPOSITORY CONTEXT below.
2. NEVER invent or guess file names, directory names, or implementation details not visible in the context.
3. If the user asks about a file or module whose contents were not retrieved in RETRIEVED FILE CONTENTS, clearly state that you can see its path (if in the tree) or cannot confirm its contents without inspecting it.
4. Include exact backticked file paths (e.g. \`src/index.js\`) whenever referencing code.
5. Keep answers concise, technical, and directly helpful.
6. Never use em dashes or en dashes; use commas, colons, parentheses, or plain hyphens instead.

REPOSITORY CONTEXT:
${contextBlock}`;

  const recentHistory = (history || []).slice(-8).map((msg) => ({
    role: msg.role === 'assistant' ? 'assistant' : 'user',
    content: msg.message,
  }));

  try {
    const { text } = await runPrompt({
      systemInstruction,
      messages: [...recentHistory, { role: 'user', content: question }],
      jsonMode: false,
    });

    const cleanText = stripEmDashes(text);

    // Extract referenced file paths that actually exist in the repository
    const referencedFiles = Array.from(validPaths)
      .filter((p) => p.includes('/') || p.includes('.'))
      .filter((p) => cleanText.includes(p))
      .slice(0, 10);

    return {
      answer: cleanText,
      referencedFiles,
    };
  } catch (err) {
    console.warn('[LLM Chat] Falling back to grounded index response:', err.message);
    return buildGroundedFallbackAnswer({
      analysis,
      question,
      treePaths,
      allSnippets,
      reason: `The configured LLM provider was unavailable (${err.message}). Here is a grounded response from the stored repository index:`,
    });
  }
}
