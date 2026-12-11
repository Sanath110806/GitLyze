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
  Repository: 'border-white/30 bg-white/15 text-white',
  'Frontend / UI': 'border-white/15 bg-white/[0.06] text-neutral-200',
  'API / Backend': 'border-white/15 bg-white/[0.06] text-neutral-200',
  'Data / Models': 'border-white/15 bg-white/[0.06] text-neutral-200',
  'Core / Services': 'border-white/15 bg-white/[0.06] text-neutral-300',
  Dependencies: 'border-white/15 bg-white/[0.04] text-neutral-300',
  Testing: 'border-white/12 bg-white/[0.04] text-neutral-300',
  'Infra / Config': 'border-white/12 bg-white/[0.04] text-neutral-400',
  Module: 'border-white/10 bg-white/[0.03] text-neutral-300',
};

function ArchitectureNode({ data, selected }) {
  const badgeClass = CATEGORY_STYLES[data.category] || CATEGORY_STYLES.Module;
  const isActive = selected || data._isActive;
  const isDimmed = data._isDimmed;

  return (
    <div
      className={`min-w-[175px] max-w-[225px] rounded-lg border bg-[#0a0a0a] px-3 py-2.5 transition-all duration-150 ${
        isActive
          ? 'border-white ring-1 ring-white/30 shadow-[0_0_24px_rgba(255,255,255,0.08)]'
          : 'border-white/[0.1] hover:border-white/25'
      } ${isDimmed ? 'opacity-30' : 'opacity-100'}`}
    >
      <Handle type="target" position={Position.Top} className="!bg-neutral-500 !w-1.5 !h-1.5 !border-0" />
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-mono leading-none ${badgeClass}`}>
          {data.category || 'Module'}
        </span>
        {typeof data.fileCount === 'number' && (
          <span className="text-[10px] text-neutral-500 font-mono tabular-nums">{data.fileCount}f</span>
        )}
      </div>
      <div className="text-xs font-medium text-neutral-100 truncate font-mono">{data.label}</div>
      {data.path && <div className="text-[10px] text-neutral-500 truncate mt-0.5 font-mono">{data.path}</div>}
      <Handle type="source" position={Position.Bottom} className="!bg-white/70 !w-1.5 !h-1.5 !border-0" />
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

  // Sync if repository is re-analyzed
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
          stroke: isConnected ? '#ffffff' : edge.animated ? '#a3a3a3' : '#2e2e2e',
          strokeWidth: isConnected ? 2 : 1.25,
          opacity: isDimmed ? 0.15 : 1,
          transition: 'opacity 150ms ease, stroke 150ms ease',
        },
        labelStyle: {
          fill: isConnected ? '#ffffff' : '#737373',
          fontSize: 10,
          fontFamily: 'JetBrains Mono, monospace',
          opacity: isDimmed ? 0.15 : 1,
        },
        labelBgStyle: {
          fill: '#000000',
          fillOpacity: isDimmed ? 0.2 : 0.85,
        },
        labelBgPadding: [4, 2],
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
      <div className="rounded-xl border border-white/[0.08] bg-[#0a0a0a] p-8 text-center text-sm text-neutral-400">
        No architecture graph nodes were generated for this repository.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-black'
          : 'relative rounded-xl border border-white/[0.08] bg-black overflow-hidden'
      }
    >
      {/* Toolbar */}
      <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#0a0a0a] px-4 py-2.5 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 text-xs text-neutral-200">
            <Box className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
            <span className="font-medium truncate">{pattern || 'Architecture Map'}</span>
          </div>
          <span className="hidden sm:inline text-neutral-700">·</span>
          <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono text-neutral-500 tabular-nums">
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
            className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-black px-2.5 py-1 text-[11px] font-medium text-neutral-300 hover:border-white/20 hover:text-white transition-colors cursor-pointer"
          >
            <Focus className="h-3 w-3" />
            <span className="hidden sm:inline">Fit</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen (Esc)' : 'Fullscreen'}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-black px-2.5 py-1 text-[11px] font-medium text-neutral-300 hover:border-white/20 hover:text-white transition-colors cursor-pointer"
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
          <Background color="#1a1a1a" gap={24} size={1} />
          <Controls />
          <MiniMap
            nodeColor={(n) => (n.id === activeNodeId ? '#ffffff' : n.data?.category === 'Repository' ? '#a3a3a3' : '#2e2e2e')}
            maskColor="rgba(0, 0, 0, 0.78)"
          />
        </ReactFlow>

        {/* Node Inspector HUD (shows on hover AND click) */}
        {activeNode && (
          <div
            className={`absolute top-4 right-4 z-20 w-80 sm:w-96 max-w-[calc(100%-2rem)] rounded-xl border border-white/[0.14] bg-[#0a0a0a]/95 backdrop-blur-md p-4 shadow-2xl transition-all ${
              isPinnedView ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="rounded border border-white/[0.12] bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-mono text-neutral-200">
                    {activeNode.data?.category || 'Module'}
                  </span>
                  {typeof activeNode.data?.fileCount === 'number' && (
                    <span className="text-[10px] font-mono text-neutral-500 tabular-nums">
                      {activeNode.data.fileCount} files
                    </span>
                  )}
                  <span className="text-[10px] font-mono text-neutral-500">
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
                  className="rounded-md p-1 text-neutral-500 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {activeNode.data?.path && (
              <div className="mt-2.5 rounded-md border border-white/[0.08] bg-black px-2.5 py-1.5 text-[11px] font-mono text-neutral-300 break-all">
                {activeNode.data.path}
              </div>
            )}

            {activeNode.data?.description && (
              <p className="mt-2.5 text-xs leading-relaxed text-neutral-400">
                {activeNode.data.description}
              </p>
            )}

            {(activeConnections.incoming.length > 0 || activeConnections.outgoing.length > 0) && (
              <div className="mt-3 pt-3 border-t border-white/[0.08] space-y-2.5">
                {activeConnections.incoming.length > 0 && (
                  <div>
                    <div className="flex items-center gap-1 text-[10px] font-mono text-neutral-500 mb-1">
                      <ArrowDownLeft className="h-3 w-3" />
                      <span>Incoming ({activeConnections.incoming.length})</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {activeConnections.incoming.slice(0, 6).map((conn) => (
                        <button
                          key={conn.id}
                          type="button"
                          onClick={() => isPinnedView && setSelectedNodeId(conn.peerId)}
                          className={`rounded border border-white/[0.08] bg-black px-1.5 py-0.5 text-[10px] font-mono text-neutral-300 ${
                            isPinnedView ? 'hover:border-white/25 hover:text-white cursor-pointer' : ''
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
                    <div className="flex items-center gap-1 text-[10px] font-mono text-neutral-500 mb-1">
                      <ArrowUpRight className="h-3 w-3" />
                      <span>Outgoing ({activeConnections.outgoing.length})</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {activeConnections.outgoing.slice(0, 6).map((conn) => (
                        <button
                          key={conn.id}
                          type="button"
                          onClick={() => isPinnedView && setSelectedNodeId(conn.peerId)}
                          className={`rounded border border-white/[0.08] bg-black px-1.5 py-0.5 text-[10px] font-mono text-neutral-300 ${
                            isPinnedView ? 'hover:border-white/25 hover:text-white cursor-pointer' : ''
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
