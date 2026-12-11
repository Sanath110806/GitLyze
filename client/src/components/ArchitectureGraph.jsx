import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ArrowDownLeft, ArrowUpRight, Box, Focus, Maximize2, Minimize2, X } from 'lucide-react';

const CATEGORY_STYLES = {
  Repository: 'border-zinc-400/50 bg-zinc-700/60 text-white',
  'Frontend / UI': 'border-zinc-600/70 bg-zinc-800/80 text-zinc-200',
  'API / Backend': 'border-zinc-600/70 bg-zinc-800/80 text-zinc-200',
  'Data / Models': 'border-zinc-600/70 bg-zinc-800/80 text-zinc-200',
  'Core / Services': 'border-zinc-600/60 bg-zinc-800/70 text-zinc-200',
  Dependencies: 'border-zinc-600/60 bg-zinc-800/60 text-zinc-300',
  Testing: 'border-zinc-700/80 bg-zinc-800/60 text-zinc-300',
  'Infra / Config': 'border-zinc-700/80 bg-zinc-800/50 text-zinc-300',
  Module: 'border-zinc-700/70 bg-zinc-800/60 text-zinc-300',
};

function ArchitectureNode({ data, selected }) {
  const badgeClass = CATEGORY_STYLES[data.category] || CATEGORY_STYLES.Module;
  const isActive = selected || data._isActive;
  const isDimmed = data._isDimmed;

  return (
    <div
      className={`min-w-[180px] max-w-[230px] rounded-lg border bg-gradient-to-b from-[#212129] to-[#141419] px-3.5 py-2.5 shadow-[0_6px_20px_rgba(0,0,0,0.45)] transition-all duration-150 ${
        isActive
          ? 'border-white ring-1 ring-white/40 shadow-[0_0_28px_rgba(255,255,255,0.14)]'
          : 'border-zinc-700/80 hover:border-zinc-500'
      } ${isDimmed ? 'opacity-40' : 'opacity-100'}`}
    >
      <Handle type="target" position={Position.Top} className="!bg-zinc-400 !w-2 !h-2 !border-0" />
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-mono leading-none ${badgeClass}`}>
          {data.category || 'Module'}
        </span>
        {typeof data.fileCount === 'number' && (
          <span className="text-[10px] text-zinc-400 font-mono tabular-nums">{data.fileCount}f</span>
        )}
      </div>
      <div className="text-xs font-medium text-white truncate font-mono">{data.label}</div>
      {data.path && <div className="text-[10px] text-zinc-400 truncate mt-0.5 font-mono">{data.path}</div>}
      <Handle type="source" position={Position.Bottom} className="!bg-zinc-200 !w-2 !h-2 !border-0" />
    </div>
  );
}

const nodeTypes = {
  architectureNode: ArchitectureNode,
};

function ArchitectureGraphInner({ initialNodes = [], initialEdges = [], pattern }) {
  const containerRef = useRef(null);
  const { fitView } = useReactFlow();

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [hoveredNodeId, setHoveredNodeId] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
    setSelectedNodeId(null);
    setHoveredNodeId(null);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  const activeNodeId = hoveredNodeId || selectedNodeId;
  const isPinnedView = !hoveredNodeId && Boolean(selectedNodeId);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const activeNode = activeNodeId ? nodeMap.get(activeNodeId) || null : null;

  const activeConnections = useMemo(() => {
    if (!activeNodeId) return { incoming: [], outgoing: [], connectedIds: new Set() };
    const incoming = [];
    const outgoing = [];
    const connectedIds = new Set([activeNodeId]);

    for (const edge of edges) {
      if (edge.target === activeNodeId) {
        connectedIds.add(edge.source);
        incoming.push({
          id: edge.id,
          label: edge.label || 'relates',
          peerId: edge.source,
          peerLabel: nodeMap.get(edge.source)?.data?.label || edge.source,
        });
      } else if (edge.source === activeNodeId) {
        connectedIds.add(edge.target);
        outgoing.push({
          id: edge.id,
          label: edge.label || 'relates',
          peerId: edge.target,
          peerLabel: nodeMap.get(edge.target)?.data?.label || edge.target,
        });
      }
    }

    return { incoming, outgoing, connectedIds };
  }, [activeNodeId, edges, nodeMap]);

  const displayNodes = useMemo(() => {
    if (!activeNodeId) return nodes;
    return nodes.map((n) => ({
      ...n,
      data: {
        ...n.data,
        _isActive: n.id === activeNodeId,
        _isDimmed: !activeConnections.connectedIds.has(n.id),
      },
    }));
  }, [nodes, activeNodeId, activeConnections.connectedIds]);

  const displayEdges = useMemo(() => {
    return edges.map((edge) => {
      const isConnected = activeNodeId
        ? edge.source === activeNodeId || edge.target === activeNodeId
        : false;
      const isDimmed = Boolean(activeNodeId) && !isConnected;

      return {
        ...edge,
        style: {
          stroke: isConnected ? '#ffffff' : edge.animated ? '#d4d4d8' : '#6b6b78',
          strokeWidth: isConnected ? 2.25 : edge.animated ? 1.75 : 1.5,
          opacity: isDimmed ? 0.22 : 1,
          transition: 'opacity 150ms ease, stroke 150ms ease',
        },
        labelStyle: {
          fill: isConnected ? '#ffffff' : '#b4b4c0',
          fontSize: 10,
          fontFamily: 'JetBrains Mono, monospace',
          opacity: isDimmed ? 0.22 : 1,
        },
        labelBgStyle: {
          fill: '#121217',
          fillOpacity: isDimmed ? 0.25 : 0.9,
        },
        labelBgPadding: [5, 2],
      };
    });
  }, [edges, activeNodeId]);

  const runFitView = useCallback(() => {
    setTimeout(() => {
      fitView({ padding: 0.2, duration: 220 });
    }, 60);
  }, [fitView]);

  const toggleFullscreen = useCallback(async () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (containerRef.current?.requestFullscreen && !document.fullscreenElement) {
          await containerRef.current.requestFullscreen();
        }
      } catch {
        // Fallback to fixed viewport fullscreen if native Fullscreen API is unavailable
      }
      runFitView();
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch {
        // Ignore
      }
      runFitView();
    }
  }, [isFullscreen, runFitView]);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen((prev) => {
          if (prev) runFitView();
          return false;
        });
      }
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false);
          runFitView();
        } else if (selectedNodeId) {
          setSelectedNodeId(null);
        }
      }
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen, selectedNodeId, runFitView]);

  if (!initialNodes || initialNodes.length === 0) {
    return (
      <div className="rounded-xl border border-white/[0.1] bg-gradient-to-b from-zinc-900/80 to-zinc-950/90 p-8 text-center text-sm text-zinc-400">
        No architecture graph nodes were generated for this repository.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#131318] via-[#0d0d11] to-[#08080a]'
          : 'relative rounded-xl border border-white/[0.12] bg-gradient-to-b from-[#131318] via-[#0d0d11] to-[#08080a] overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.5)]'
      }
    >
      {/* Toolbar */}
      <div className="flex items-center justify-between border-b border-white/[0.1] bg-gradient-to-b from-[#1c1c23] to-[#141419] px-4 py-2.5 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 text-xs text-zinc-200">
            <Box className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
            <span className="font-medium truncate">{pattern || 'Architecture Map'}</span>
          </div>
          <span className="hidden sm:inline text-zinc-600">·</span>
          <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono text-zinc-400 tabular-nums">
            <span>{nodes.length} nodes</span>
            <span>·</span>
            <span>{edges.length} edges</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={runFitView}
            title="Fit to screen"
            className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.12] bg-zinc-900/90 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:border-white/25 hover:text-white transition-colors cursor-pointer"
          >
            <Focus className="h-3 w-3" />
            <span className="hidden sm:inline">Fit</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen (Esc)' : 'Fullscreen'}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.12] bg-zinc-900/90 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:border-white/25 hover:text-white transition-colors cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
            <span>{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className={isFullscreen ? 'relative flex-1 w-full' : 'relative h-[560px] w-full'}>
        <ReactFlow
          nodes={displayNodes}
          edges={displayEdges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          onNodeClick={(_event, node) =>
            setSelectedNodeId((prev) => (prev === node.id ? null : node.id))
          }
          onNodeMouseEnter={(_event, node) => setHoveredNodeId(node.id)}
          onNodeMouseLeave={() => setHoveredNodeId(null)}
          onPaneClick={() => setSelectedNodeId(null)}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.2}
          maxZoom={2}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#33333d" gap={24} size={1.25} />
          <Controls />
          <MiniMap
            nodeColor={(n) =>
              n.id === activeNodeId ? '#ffffff' : n.data?.category === 'Repository' ? '#d4d4d8' : '#52525e'
            }
            maskColor="rgba(10, 10, 14, 0.72)"
          />
        </ReactFlow>

        {/* Node Inspector HUD (shows on hover AND click) */}
        {activeNode && (
          <div
            className={`absolute top-4 right-4 z-20 w-80 sm:w-96 max-w-[calc(100%-2rem)] rounded-xl border border-white/[0.16] bg-gradient-to-b from-[#1b1b22]/95 to-[#111116]/95 backdrop-blur-md p-4 shadow-2xl transition-all ${
              isPinnedView ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="rounded border border-zinc-600/70 bg-zinc-800/90 px-1.5 py-0.5 text-[10px] font-mono text-zinc-200">
                    {activeNode.data?.category || 'Module'}
                  </span>
                  {typeof activeNode.data?.fileCount === 'number' && (
                    <span className="text-[10px] font-mono text-zinc-400 tabular-nums">
                      {activeNode.data.fileCount} files
                    </span>
                  )}
                  <span className="text-[10px] font-mono text-zinc-400">
                    {isPinnedView ? 'Selected' : 'Preview'}
                  </span>
                </div>
                <h4 className="mt-2 text-sm font-semibold text-white font-mono truncate">
                  {activeNode.data?.label}
                </h4>
              </div>

              {isPinnedView && (
                <button
                  type="button"
                  onClick={() => setSelectedNodeId(null)}
                  className="rounded-md p-1 text-zinc-400 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {activeNode.data?.path && (
              <div className="mt-2.5 rounded-md border border-white/[0.1] bg-[#0a0a0e] px-2.5 py-1.5 text-[11px] font-mono text-zinc-200 break-all">
                {activeNode.data.path}
              </div>
            )}

            {activeNode.data?.description && (
              <p className="mt-2.5 text-xs leading-relaxed text-zinc-300">
                {activeNode.data.description}
              </p>
            )}

            {(activeConnections.incoming.length > 0 || activeConnections.outgoing.length > 0) && (
              <div className="mt-3 pt-3 border-t border-white/[0.1] space-y-2.5">
                {activeConnections.incoming.length > 0 && (
                  <div>
                    <div className="flex items-center gap-1 text-[10px] font-mono text-zinc-400 mb-1">
                      <ArrowDownLeft className="h-3 w-3" />
                      <span>Incoming ({activeConnections.incoming.length})</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {activeConnections.incoming.slice(0, 6).map((conn) => (
                        <button
                          key={conn.id}
                          type="button"
                          onClick={() => isPinnedView && setSelectedNodeId(conn.peerId)}
                          className={`rounded border border-white/[0.12] bg-[#0c0c10] px-1.5 py-0.5 text-[10px] font-mono text-zinc-200 ${
                            isPinnedView ? 'hover:border-white/30 hover:text-white cursor-pointer' : ''
                          }`}
                        >
                          {conn.peerLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeConnections.outgoing.length > 0 && (
                  <div>
                    <div className="flex items-center gap-1 text-[10px] font-mono text-zinc-400 mb-1">
                      <ArrowUpRight className="h-3 w-3" />
                      <span>Outgoing ({activeConnections.outgoing.length})</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {activeConnections.outgoing.slice(0, 6).map((conn) => (
                        <button
                          key={conn.id}
                          type="button"
                          onClick={() => isPinnedView && setSelectedNodeId(conn.peerId)}
                          className={`rounded border border-white/[0.12] bg-[#0c0c10] px-1.5 py-0.5 text-[10px] font-mono text-zinc-200 ${
                            isPinnedView ? 'hover:border-white/30 hover:text-white cursor-pointer' : ''
                          }`}
                        >
                          {conn.peerLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function ArchitectureGraph(props) {
  return (
    <ReactFlowProvider>
      <ArchitectureGraphInner {...props} />
    </ReactFlowProvider>
  );
}
