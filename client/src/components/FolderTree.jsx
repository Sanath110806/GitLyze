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
      <div
        onClick={() => isDir && setOpen((prev) => !prev)}
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
        className={`flex items-center justify-between rounded px-2 py-1 text-xs font-mono transition-colors ${
          isDir ? 'cursor-pointer hover:bg-zinc-900 text-zinc-200' : 'text-zinc-400 hover:bg-zinc-900/50'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {isDir ? (
            <>
              {isExpanded ? (
                <ChevronDown className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
              )}
              {isExpanded ? (
                <FolderOpen className="h-3.5 w-3.5 text-blue-400 shrink-0" />
              ) : (
                <Folder className="h-3.5 w-3.5 text-blue-400/80 shrink-0" />
              )}
            </>
          ) : (
            <>
              <span className="w-3.5 shrink-0" />
              <FileCode2 className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
            </>
          )}
          <span className="truncate">{node.name}</span>
        </div>
        {!isDir && node.size > 0 && (
          <span className="text-[11px] text-zinc-600 shrink-0 ml-3">{formatBytes(node.size)}</span>
        )}
      </div>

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

  if (!root || !Array.isArray(root.children) || root.children.length === 0) {
    return (
      <div className="rounded-lg border border-zinc-800 bg-[#111114] p-6 text-sm text-zinc-400">
        No folder hierarchy available for this repository.
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-zinc-800 bg-[#111114] overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-3 text-xs text-zinc-400 font-mono">
          <span>{directoryCount} directories</span>
          <span className="text-zinc-700">•</span>
          <span>{fileCount} files</span>
          {truncated && (
            <span className="rounded bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 text-[11px] text-amber-400">
              capped view
            </span>
          )}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter files or folders..."
            className="w-full rounded-md border border-zinc-800 bg-[#09090b] pl-8 pr-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-600 focus:border-emerald-500/60 focus:outline-none"
          />
        </div>
      </div>

      <div className="max-h-[520px] overflow-y-auto p-2">
        {root.children.map((child) => (
          <TreeNode key={child.path || child.name} node={child} depth={0} query={normalizedQuery} />
        ))}
      </div>
    </div>
  );
}
