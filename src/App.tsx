import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type OnSelectionChangeParams,
} from '@xyflow/react';
import {
  Download,
  LayoutGrid,
  Sparkles,
  Upload,
  Workflow,
} from 'lucide-react';
import { generateCodeFromGraph } from './codegen/generator';
import { CodeAndPreviewPanel } from './components/CodeAndPreviewPanel';
import { NodeInspector } from './components/NodeInspector';
import { NodePalette } from './components/NodePalette';
import { STUDIO_NODE_TYPES } from './components/nodes/StudioNodes';
import { createDefaultNodeData, nextId } from './constants/nodeRegistry';
import { STUDIO_TEMPLATES } from './constants/templates';
import type {
  CodegenOptions,
  StudioEdge,
  StudioNode,
  StudioNodeData,
  StudioNodeType,
} from './types/flow';
import {
  applyDagreLayout,
  decorateEdge,
  groupComponentScopeNodes,
} from './utils/layout';

const STORAGE_KEY = 'flowforge_react_graph_v1';

function loadInitialGraph(): { nodes: StudioNode[]; edges: StudioEdge[] } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { nodes?: StudioNode[]; edges?: StudioEdge[] };
      if (Array.isArray(parsed.nodes) && parsed.nodes.length > 0 && Array.isArray(parsed.edges)) {
        return {
          nodes: groupComponentScopeNodes(parsed.nodes),
          edges: parsed.edges.map(decorateEdge),
        };
      }
    }
  } catch {
    // ignore invalid localStorage
  }
  return {
    nodes: groupComponentScopeNodes(STUDIO_TEMPLATES[0].nodes),
    edges: STUDIO_TEMPLATES[0].edges,
  };
}

const StudioWorkspace: React.FC = () => {
  const initial = useMemo(() => loadInitialGraph(), []);
  const [nodes, setNodes, onNodesChange] = useNodesState<StudioNode>(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<StudioEdge>(initial.edges);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [activeTemplateId, setActiveTemplateId] = useState<string>(STUDIO_TEMPLATES[0].id);
  const [codegenOptions, setCodegenOptions] = useState<CodegenOptions>({
    language: 'typescript',
    modularStore: true,
  });
  const [rightTab, setRightTab] = useState<'split' | 'code' | 'inspector'>('split');

  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { screenToFlowPosition, fitView } = useReactFlow<StudioNode, StudioEdge>();

  // Auto-save graph to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ nodes, edges }));
    } catch {
      // ignore storage quota errors
    }
  }, [nodes, edges]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );

  const codegen = useMemo(
    () => generateCodeFromGraph(nodes, edges, codegenOptions),
    [nodes, edges, codegenOptions],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      const newEdge = decorateEdge({
        ...connection,
        id: nextId('edge'),
      } as StudioEdge);
      setEdges((eds) => addEdge(newEdge, eds));
    },
    [setEdges],
  );

  const onSelectionChange = useCallback(
    ({ nodes: selNodes }: OnSelectionChangeParams<StudioNode, StudioEdge>) => {
      if (selNodes.length === 1) {
        setSelectedNodeId(selNodes[0].id);
      } else if (selNodes.length === 0) {
        setSelectedNodeId(null);
      }
    },
    [],
  );

  const handleAddNodeAt = useCallback(
    (type: StudioNodeType, position: { x: number; y: number }) => {
      const newNode: StudioNode = {
        id: nextId(type),
        type,
        position,
        data: createDefaultNodeData(type),
      };
      setNodes((nds) => groupComponentScopeNodes([...nds, newNode]));
      setSelectedNodeId(newNode.id);
    },
    [setNodes],
  );

  const handlePaletteClickAdd = useCallback(
    (type: StudioNodeType) => {
      const bounds = reactFlowWrapper.current?.getBoundingClientRect();
      const center = bounds
        ? screenToFlowPosition({
            x: bounds.left + bounds.width / 2 + (Math.random() - 0.5) * 80,
            y: bounds.top + bounds.height / 2 + (Math.random() - 0.5) * 80,
          })
        : { x: 300, y: 200 };
      handleAddNodeAt(type, center);
    },
    [handleAddNodeAt, screenToFlowPosition],
  );

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const type = event.dataTransfer.getData('application/reactflow') as StudioNodeType;
      if (!type) return;
      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      handleAddNodeAt(type, position);
    },
    [handleAddNodeAt, screenToFlowPosition],
  );

  const handleNodeDataChange = useCallback(
    (nodeId: string, patch: Partial<StudioNodeData>) => {
      setNodes((nds) =>
        groupComponentScopeNodes(
          nds.map((n) =>
            n.id === nodeId
              ? { ...n, data: { ...n.data, ...patch } as StudioNodeData }
              : n,
          ),
        ),
      );
    },
    [setNodes],
  );

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      setNodes((nds) => {
        const deletedParent = nds.find((node) => node.id === nodeId);
        return nds
          .filter((node) => node.id !== nodeId)
          .map((node) => {
            if (!deletedParent || node.parentId !== nodeId) return node;
            return {
              ...node,
              parentId: undefined,
              extent: undefined,
              position: {
                x: node.position.x + deletedParent.position.x,
                y: node.position.y + deletedParent.position.y,
              },
            };
          });
      });
      setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
      setSelectedNodeId((curr) => (curr === nodeId ? null : curr));
    },
    [setNodes, setEdges],
  );

  const handleDuplicateNode = useCallback(
    (nodeId: string) => {
      const target = nodes.find((n) => n.id === nodeId);
      if (!target) return;
      const copy: StudioNode = {
        ...target,
        id: nextId(target.type || 'node'),
        position: {
          x: target.position.x + 40,
          y: target.position.y + 40,
        },
        selected: false,
        data: JSON.parse(JSON.stringify(target.data)) as StudioNodeData,
      };
      setNodes((nds) => [...nds, copy]);
      setSelectedNodeId(copy.id);
    },
    [nodes, setNodes],
  );

  const handleAutoLayout = useCallback(() => {
    setNodes((nds) => applyDagreLayout(nds, edges, 'LR'));
    setTimeout(() => fitView({ padding: 0.16, duration: 300 }), 40);
  }, [edges, setNodes, fitView]);

  const handleLoadTemplate = useCallback(
    (templateId: string) => {
      const tpl = STUDIO_TEMPLATES.find((t) => t.id === templateId);
      if (!tpl) return;
      setActiveTemplateId(templateId);
      setNodes(groupComponentScopeNodes(tpl.nodes));
      setEdges(tpl.edges);
      setSelectedNodeId(null);
      setTimeout(() => fitView({ padding: 0.16, duration: 300 }), 40);
    },
    [setNodes, setEdges, fitView],
  );

  const handleExportJson = () => {
    const payload = JSON.stringify({ nodes, edges }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'flowforge-graph.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as {
          nodes?: StudioNode[];
          edges?: StudioEdge[];
        };
        if (Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)) {
          setNodes(groupComponentScopeNodes(parsed.nodes));
          setEdges(parsed.edges.map(decorateEdge));
          setSelectedNodeId(null);
          setTimeout(() => fitView({ padding: 0.16, duration: 300 }), 40);
        }
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  return (
    <div className="flex h-screen w-screen flex-col bg-slate-950 text-slate-100">
      {/* Header Toolbar */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900/95 px-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-emerald-500 text-white shadow">
              <Workflow className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-slate-100">
                FlowForge React
              </h1>
            </div>
          </div>

          <div className="h-5 w-px bg-slate-800" />

          {/* Template Switcher */}
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span className="text-[11px] text-slate-400">Template:</span>
            <select
              value={activeTemplateId}
              onChange={(e) => handleLoadTemplate(e.target.value)}
              className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              {STUDIO_TEMPLATES.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Center/Right Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleAutoLayout}
            className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-indigo-400" />
            Auto Layout
          </button>

          <button
            onClick={handleExportJson}
            title="Export graph JSON"
            className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            JSON
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            title="Import graph JSON"
            className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800"
          >
            <Upload className="h-3.5 w-3.5" />
            Load
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImportJson}
            className="hidden"
          />

          <div className="h-5 w-px bg-slate-800" />

          <div className="flex rounded-md border border-slate-700 bg-slate-950 p-0.5 text-[11px]">
            <button
              onClick={() => setRightTab('split')}
              className={`rounded px-2 py-0.5 ${
                rightTab === 'split'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Split
            </button>
            <button
              onClick={() => setRightTab('inspector')}
              className={`rounded px-2 py-0.5 ${
                rightTab === 'inspector'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Inspector
            </button>
            <button
              onClick={() => setRightTab('code')}
              className={`rounded px-2 py-0.5 ${
                rightTab === 'code'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Code / Preview
            </button>
          </div>
        </div>
      </header>

      {/* Main 3-Pane Studio */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Palette */}
        <NodePalette onAddNode={handlePaletteClickAdd} />

        {/* Center React Flow Canvas */}
        <main ref={reactFlowWrapper} className="relative flex-1 overflow-hidden">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onSelectionChange={onSelectionChange}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            nodeTypes={STUDIO_NODE_TYPES}
            fitView
            fitViewOptions={{ padding: 0.16 }}
            deleteKeyCode={['Backspace', 'Delete']}
            proOptions={{ hideAttribution: true }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={20}
              size={1.2}
              color="#1e293b"
            />
            <Controls position="bottom-left" />
            <MiniMap
              position="bottom-right"
              pannable
              zoomable
              nodeColor={(n) => {
                switch (n.type) {
                  case 'store':
                    return '#818cf8';
                  case 'action':
                  case 'eventHandler':
                    return '#fbbf24';
                  case 'condition':
                    return '#fb923c';
                  case 'style':
                    return '#fb7185';
                  case 'useState':
                  case 'useEffect':
                  case 'hook':
                    return '#38bdf8';
                  default:
                    return '#34d399';
                }
              }}
            />
          </ReactFlow>

          {/* Subtle status pill */}
          <div className="pointer-events-none absolute top-3 left-3 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1 text-[11px] text-slate-400 backdrop-blur">
            {nodes.length} blocks • {edges.length} connections • Backspace/Del removes selected
          </div>
        </main>

        {/* Right Inspector + Code/Preview Panel */}
        <aside className="flex h-full w-[480px] shrink-0 flex-col border-l border-slate-800 bg-slate-900/70">
          {rightTab === 'split' && (
            <>
              <div
                className={`overflow-hidden border-b border-slate-800 ${
                  selectedNode ? 'h-[44%]' : 'h-24'
                }`}
              >
                <NodeInspector
                  node={selectedNode}
                  onChange={handleNodeDataChange}
                  onDelete={handleDeleteNode}
                  onDuplicate={handleDuplicateNode}
                  onClose={() => setSelectedNodeId(null)}
                />
              </div>
              <div className="flex-1 overflow-hidden">
                <CodeAndPreviewPanel
                  codegen={codegen}
                  options={codegenOptions}
                  onChangeOptions={setCodegenOptions}
                />
              </div>
            </>
          )}

          {rightTab === 'inspector' && (
            <div className="flex-1 overflow-hidden">
              <NodeInspector
                node={selectedNode}
                onChange={handleNodeDataChange}
                onDelete={handleDeleteNode}
                onDuplicate={handleDuplicateNode}
                onClose={() => setSelectedNodeId(null)}
              />
            </div>
          )}

          {rightTab === 'code' && (
            <div className="flex-1 overflow-hidden">
              <CodeAndPreviewPanel
                codegen={codegen}
                options={codegenOptions}
                onChangeOptions={setCodegenOptions}
              />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <ReactFlowProvider>
      <StudioWorkspace />
    </ReactFlowProvider>
  );
}
