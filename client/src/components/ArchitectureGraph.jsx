import { useMemo, useState } from 'react';
import {
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  useEdgesState,
  useNodesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Box, Info, X } from 'lucide-react';

const CATEGORY_STYLES = {
  Repository: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300',
  'Frontend / UI': 'border-blue-500/40 bg-blue-500/10 text-blue-300',
  'API / Backend': 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  'Data / Models': 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
  'Core / Services': 'border-zinc-500/40 bg-zinc-500/10 text-zinc-300',
  Dependencies: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  Testing: 'border-violet-500/40 bg-violet-500/10 text-violet-300',
  'Infra / Config': 'border-zinc-600 bg-zinc-800/60 text-zinc-300',
  Module: 'border-zinc-700 bg-zinc-900 text-zinc-300',
};

function ArchitectureNode({ data, selected }) {
  const badgeClass = CATEGORY_STYLES[data.category] || CATEGORY_STYLES.Module;

  return (
    <div
      className={`min-w-[170px] max-w-[220px] rounded-lg border bg-[#111114] px-3 py-2.5 shadow-lg transition-colors ${
        selected ? 'border-emerald-400 ring-1 ring-emerald-500/40' : 'border-zinc-800 hover:border-zinc-700'
      }`}
    >
      <Handle type="target" position={Position.Top} className="!bg-zinc-600 !w-2 !h-2 !border-0" />
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-mono ${badgeClass}`}>
          {data.category || 'Module'}
        </span>
        {typeof data.fileCount === 'number' && (
          <span className="text-[10px] text-zinc-500 font-mono">{data.fileCount}f</span>
        )}
      </div>
      <div className="text-xs font-semibold text-zinc-100 truncate font-mono">{data.label}</div>
      {data.path && <div className="text-[10px] text-zinc-500 truncate mt-0.5 font-mono">{data.path}</div>}
      <Handle type="source" position={Position.Bottom} className="!bg-emerald-500 !w-2 !h-2 !border-0" />
    </div>
  );
}

const nodeTypes = {
  architectureNode: ArchitectureNode,
};

export function ArchitectureGraph({ initialNodes = [], initialEdges = [] }) {
  const styledEdges = useMemo(
    () =>
      initialEdges.map((edge) => ({
        ...edge,
        style: { stroke: edge.animated ? '#10b981' : '#3f3f46', strokeWidth: 1.5 },
        labelStyle: { fill: '#a1a1aa', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' },
        labelBgStyle: { fill: '#09090b', fillOpacity: 0.85 },
        labelBgPadding: [4, 2],
      })),
    [initialEdges]
  );

  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(styledEdges);
  const [selectedNode, setSelectedNode] = useState(null);

  if (!initialNodes || initialNodes.length === 0) {
    return (
      <div className="rounded-lg border border-zinc-800 bg-[#111114] p-8 text-center text-sm text-zinc-400">
        No architecture graph nodes were generated for this repository.
      </div>
    );
  }

  return (
    <div className="relative rounded-lg border border-zinc-800 bg-[#0a0a0c] overflow-hidden">
      <div className="flex items-center justify-between border-b border-zinc-800 bg-[#111114] px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-zinc-300">
          <Box className="h-3.5 w-3.5 text-emerald-400" />
          <span className="font-medium">Interactive Component Map</span>
          <span className="text-zinc-500 hidden sm:inline">• Drag nodes, scroll to zoom, click any node to inspect</span>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-500">
          <span>{nodes.length} nodes</span>
          <span>{edges.length} edges</span>
        </div>
      </div>

      <div className="h-[520px] w-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          onNodeClick={(_event, node) => setSelectedNode(node)}
          onPaneClick={() => setSelectedNode(null)}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.25}
          maxZoom={1.75}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#1f1f23" gap={20} size={1} />
          <Controls />
          <MiniMap
            nodeColor={(n) => (n.data?.category === 'Repository' ? '#10b981' : '#3f3f46')}
            maskColor="rgba(9, 9, 11, 0.75)"
          />
        </ReactFlow>
      </div>

      {selectedNode && (
        <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-96 rounded-lg border border-zinc-700 bg-[#111114]/95 backdrop-blur-md p-4 shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-emerald-400 shrink-0" />
              <div>
                <div className="text-xs font-mono text-emerald-400">{selectedNode.data?.category}</div>
                <h4 className="text-sm font-semibold text-zinc-100 font-mono">{selectedNode.data?.label}</h4>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedNode(null)}
              className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {selectedNode.data?.path && (
            <div className="mt-2 rounded bg-[#09090b] border border-zinc-800 px-2.5 py-1 text-[11px] font-mono text-zinc-300 break-all">
              {selectedNode.data.path}
            </div>
          )}
          {selectedNode.data?.description && (
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">{selectedNode.data.description}</p>
          )}
        </div>
      )}
    </div>
  );
}
