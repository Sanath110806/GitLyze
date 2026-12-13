import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, FileCode2, Folder, FolderOpen, Search } from 'lucide-react';

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function matchesSearch(node, query) {
  if (!query) return true;
  if (node.name.toLowerCase().includes(query) || (node.path || '').toLowerCase().includes(query)) {
    return true;
  }
  if (Array.isArray(node.children)) {
    return node.children.some((child) => matchesSearch(child, query));
  }
  return false;
}

function TreeNode({ node, depth, query }) {
  const isDir = node.type === 'dir';
  const [open, setOpen] = useState(depth < 1);

  const visible = useMemo(() => matchesSearch(node, query), [node, query]);
  if (!visible) return null;

  const isExpanded = query ? true : open;

  return (
    <div>
      {isDir ? (
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setOpen((prev) => !prev)}
          style={{ paddingLeft: `${depth * 14 + 8}px` }}
          className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-xs font-mono transition-colors cursor-pointer hover:bg-white/[0.06] text-zinc-200"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            {isExpanded ? (
              <ChevronDown className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
            )}
            {isExpanded ? (
              <FolderOpen className="h-3.5 w-3.5 text-zinc-200 shrink-0" />
            ) : (
              <Folder className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
            )}
            <span className="truncate">{node.name}</span>
          </div>
        </button>
      ) : (
        <div
          style={{ paddingLeft: `${depth * 14 + 8}px` }}
          className="flex items-center justify-between rounded-lg px-2 py-1 text-xs font-mono transition-colors text-zinc-400 hover:bg-white/[0.04]"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-3.5 shrink-0" />
            <FileCode2 className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
            <span className="truncate">{node.name}</span>
          </div>
          {node.size > 0 && (
            <span className="text-[11px] text-zinc-500 shrink-0 ml-3 tabular-nums">{formatBytes(node.size)}</span>
          )}
        </div>
      )}

      {isDir && isExpanded && Array.isArray(node.children) && (
        <div>
          {node.children.map((child) => (
            <TreeNode key={child.path || child.name} node={child} depth={depth + 1} query={query} />
          ))}
        </div>
      )}
    </div>
  );
}

export function FolderTree({ root, fileCount, directoryCount, truncated }) {
  const [search, setSearch] = useState('');
  const normalizedQuery = search.trim().toLowerCase();

  const hasMatches = useMemo(() => {
    if (!root || !Array.isArray(root.children)) return false;
    if (!normalizedQuery) return root.children.length > 0;
    return root.children.some((child) => matchesSearch(child, normalizedQuery));
  }, [root, normalizedQuery]);

  if (!root || !Array.isArray(root.children) || root.children.length === 0) {
    return (
      <div className="liquid-glass rounded-2xl p-6 text-sm text-zinc-400">
        No folder hierarchy available for this repository.
      </div>
    );
  }

  return (
    <div className="liquid-glass rounded-2xl overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3">
        <div className="flex items-center gap-2.5 text-xs text-zinc-400 font-mono tabular-nums">
          <span>{directoryCount} directories</span>
          <span className="text-zinc-600">·</span>
          <span>{fileCount} files</span>
          {truncated && (
            <span className="rounded-md border border-white/[0.12] bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-zinc-300">
              capped
            </span>
          )}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
          <input
            type="text"
            aria-label="Filter files and folders"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter files..."
            className="w-full rounded-xl border border-white/[0.1] bg-white/[0.04] pl-8 pr-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:border-white/30 focus:outline-none"
          />
        </div>
      </div>

      <div className="max-h-[540px] overflow-y-auto p-2">
        {hasMatches ? (
          root.children.map((child) => (
            <TreeNode key={child.path || child.name} node={child} depth={0} query={normalizedQuery} />
          ))
        ) : (
          <div className="py-10 text-center text-xs text-zinc-400">
            No files match &ldquo;{search.trim()}&rdquo;.
          </div>
        )}
      </div>
    </div>
  );
}
