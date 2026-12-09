import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  applyEdgeChanges,
  applyNodeChanges,
  addEdge,
  useReactFlow,
  type Connection,
  type EdgeChange,
  type NodeChange,
  type OnSelectionChangeParams,
} from '@xyflow/react';
import {
  Download,
  LayoutGrid,
  Sparkles,
  Upload,
  Workflow,
  X,
} from 'lucide-react';
import { generateCodeFromProject } from './codegen/generator';
import { CodeAndPreviewPanel } from './components/CodeAndPreviewPanel';
import { EdgeInspector } from './components/EdgeInspector';
import { NodeInspector } from './components/NodeInspector';
import { NodePalette } from './components/NodePalette';
import { STUDIO_NODE_TYPES } from './components/nodes/StudioNodes';
import { createDefaultNodeData, nextId } from './constants/nodeRegistry';
import { STUDIO_TEMPLATES } from './constants/templates';
import type {
  ComponentDefinition,
  ComponentRenderNodeData,
  ComponentInstanceNodeData,
  CodegenOptions,
  EdgeLineStyle,
  PropField,
  QueueKind,
  StudioEdge,
  StudioNode,
  StudioNodeData,
  StudioProject,
  StudioNodeType,
} from './types/flow';
import {
  applyDagreLayout,
  decorateEdge,
  removeGlobalCodeEdges,
} from './utils/layout';
import {
  createEmptyComponent,
  createStudioProjectFromGraph,
  normalizeStudioProject,
} from './utils/project';

const STORAGE_KEY = 'flowforge_react_graph_v1';
const EDGE_LINE_STYLE_STORAGE_KEY = 'flowforge_edge_line_style_v1';
const EDGE_LINE_STYLES: EdgeLineStyle[] = [
  'straight',
  'bezier',
  'step',
  'smoothstep',
  'simplebezier',
];

function isEdgeLineStyle(value: string): value is EdgeLineStyle {
  return EDGE_LINE_STYLES.some((style) => style === value);
}

function loadEdgeLineStyle(): EdgeLineStyle {
  try {
    const stored = localStorage.getItem(EDGE_LINE_STYLE_STORAGE_KEY);
    return stored && isEdgeLineStyle(stored) ? stored : 'straight';
  } catch {
    return 'straight';
  }
}

function decorateProjectEdges(
  project: StudioProject,
  lineStyle: EdgeLineStyle,
): StudioProject {
  return {
    ...project,
    components: project.components.map((component) => ({
      ...component,
      edges: removeGlobalCodeEdges(component.nodes, component.edges).map((edge) =>
        decorateEdge(edge, component.nodes, lineStyle),
      ),
    })),
  };
}

function loadInitialProject(): StudioProject {
  const lineStyle = loadEdgeLineStyle();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        version?: number;
        rootComponentId?: string;
        components?: ComponentDefinition[];
        nodes?: StudioNode[];
        edges?: StudioEdge[];
      };
      if (Array.isArray(parsed.components) && parsed.components.length > 0) {
        return decorateProjectEdges(
          normalizeStudioProject(parsed as StudioProject),
          lineStyle,
        );
      }
      if (Array.isArray(parsed.nodes) && parsed.nodes.length > 0 && Array.isArray(parsed.edges)) {
        return decorateProjectEdges(
          createStudioProjectFromGraph(parsed.nodes, parsed.edges),
          lineStyle,
        );
      }
    }
  } catch {
    // ignore invalid localStorage
  }
  return decorateProjectEdges(
    createStudioProjectFromGraph(
      STUDIO_TEMPLATES[0].nodes,
      STUDIO_TEMPLATES[0].edges,
    ),
    lineStyle,
  );
}

const StudioWorkspace: React.FC = () => {
  const [project, setProject] = useState<StudioProject>(loadInitialProject);
  const [activeComponentId, setActiveComponentId] = useState(project.rootComponentId);
  const [openComponentIds, setOpenComponentIds] = useState<string[]>([
    project.rootComponentId,
  ]);
  const [edgeLineStyle, setEdgeLineStyle] = useState<EdgeLineStyle>(loadEdgeLineStyle);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [activeTemplateId, setActiveTemplateId] = useState<string>(STUDIO_TEMPLATES[0].id);
  const [codegenOptions, setCodegenOptions] = useState<CodegenOptions>({
    language: 'typescript',
    modularStore: true,
  });
  const [rightTab, setRightTab] = useState<'split' | 'code' | 'inspector'>('split');

  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { screenToFlowPosition, fitView } = useReactFlow<StudioNode, StudioEdge>();
  const activeComponent =
    project.components.find((component) => component.id === activeComponentId) ??
    project.components[0];
  const nodes = activeComponent?.nodes ?? [];
  const edges = activeComponent?.edges ?? [];

  const setNodes = useCallback<React.Dispatch<React.SetStateAction<StudioNode[]>>>(
    (update) => {
      setProject((current) => {
        const component = current.components.find(
          (item) => item.id === activeComponentId,
        );
        if (!component) return current;
        const updatedNodes =
          typeof update === 'function' ? update(component.nodes) : update;
        return {
          ...current,
          components: current.components.map((item) =>
            item.id === activeComponentId
              ? { ...item, nodes: updatedNodes }
              : item,
          ),
        };
      });
    },
    [activeComponentId],
  );

  const setEdges = useCallback<React.Dispatch<React.SetStateAction<StudioEdge[]>>>(
    (update) => {
      setProject((current) => {
        const component = current.components.find(
          (item) => item.id === activeComponentId,
        );
        if (!component) return current;
        const updatedEdges =
          typeof update === 'function' ? update(component.edges) : update;
        return {
          ...current,
          components: current.components.map((item) =>
            item.id === activeComponentId
              ? { ...item, edges: updatedEdges }
              : item,
          ),
        };
      });
    },
    [activeComponentId],
  );

  const onNodesChange = useCallback(
    (changes: NodeChange<StudioNode>[]) => {
      const movedRenderIds = new Set<string>();
      for (const change of changes) {
        if (change.type === 'position' && change.position) {
          movedRenderIds.add(change.id);
        }
      }
      setNodes((current) =>
        applyNodeChanges(changes, current).map((node) =>
          node.type === 'componentRender' && movedRenderIds.has(node.id)
            ? {
                ...node,
                data: {
                  ...(node.data as ComponentRenderNodeData),
                  positionMode: 'manual',
                },
              }
            : node,
        ),
      );
    },
    [setNodes],
  );
  const onEdgesChange = useCallback(
    (changes: EdgeChange<StudioEdge>[]) =>
      setEdges((current) => applyEdgeChanges(changes, current)),
    [setEdges],
  );

  // Auto-save project to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
    } catch {
      // ignore storage quota errors
    }
  }, [project]);

  useEffect(() => {
    try {
      localStorage.setItem(EDGE_LINE_STYLE_STORAGE_KEY, edgeLineStyle);
    } catch {
      // ignore storage errors
    }
  }, [edgeLineStyle]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );
  const selectedEdge = useMemo(
    () => edges.find((edge) => edge.id === selectedEdgeId) ?? null,
    [edges, selectedEdgeId],
  );

  const codegen = useMemo(
    () => generateCodeFromProject(project, codegenOptions),
    [project, codegenOptions],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      const newEdge = decorateEdge({
        ...connection,
        id: nextId('edge'),
      } as StudioEdge, nodes, edgeLineStyle);
      setEdges((eds) => addEdge(newEdge, eds));
    },
    [edgeLineStyle, nodes, setEdges],
  );

  const handleOpenComponent = useCallback(
    (componentId: string) => {
      if (!project.components.some((component) => component.id === componentId)) return;
      setOpenComponentIds((current) =>
        current.includes(componentId) ? current : [...current, componentId],
      );
      setActiveComponentId(componentId);
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
    },
    [project.components],
  );

  const handleCloseComponent = useCallback(
    (componentId: string) => {
      if (componentId === project.rootComponentId) return;
      setOpenComponentIds((current) => current.filter((id) => id !== componentId));
      if (activeComponentId === componentId) {
        setActiveComponentId(project.rootComponentId);
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
      }
    },
    [activeComponentId, project.rootComponentId],
  );

  const handleComponentMetaChange = useCallback(
    (patch: Partial<Pick<ComponentDefinition, 'name' | 'props' | 'exportDefault'>>) => {
      setProject((current) => {
        const definition = current.components.find(
          (component) => component.id === activeComponentId,
        );
        if (!definition) return current;
        const updatedDefinition = { ...definition, ...patch };
        const validPropIds = new Set(updatedDefinition.props.map((prop) => prop.id));
        const components = current.components.map((component) => {
          if (component.id === activeComponentId) return updatedDefinition;
          const nodes = component.nodes.map((node) => {
            if (
              node.type !== 'componentInstance' ||
              (node.data as ComponentInstanceNodeData).componentId !== activeComponentId
            ) {
              return node;
            }
            const instance = node.data as ComponentInstanceNodeData;
            const oldBindings = new Map(instance.props.map((prop) => [prop.id, prop]));
            const oldBindingsByName = new Map(
              instance.props.map((prop) => [prop.name, prop]),
            );
            return {
              ...node,
              data: {
                ...instance,
                label: updatedDefinition.name,
                props: updatedDefinition.props.map((prop) => {
                  const previous = oldBindings.get(prop.id) || oldBindingsByName.get(prop.name);
                  return {
                    ...prop,
                    expression:
                      previous?.expression === previous?.defaultValue
                        ? prop.defaultValue
                        : previous?.expression ?? prop.defaultValue,
                  };
                }),
              },
            };
          });
          const nodeMap = new Map(nodes.map((node) => [node.id, node]));
          const edges = component.edges.filter((edge) => {
            const target = nodeMap.get(edge.target);
            if (
              target?.type !== 'componentInstance' ||
              (target.data as ComponentInstanceNodeData).componentId !== activeComponentId ||
              !edge.targetHandle?.startsWith('prop-')
            ) {
              return true;
            }
            return validPropIds.has(edge.targetHandle.slice('prop-'.length));
          });
          return { ...component, nodes, edges };
        });
        return { ...current, components };
      });
    },
    [activeComponentId],
  );

  const onSelectionChange = useCallback(
    ({
      nodes: selNodes,
      edges: selEdges,
    }: OnSelectionChangeParams<StudioNode, StudioEdge>) => {
      if (selNodes.length === 1 && selEdges.length === 0) {
        setSelectedNodeId(selNodes[0].id);
        setSelectedEdgeId(null);
      } else if (selEdges.length === 1 && selNodes.length === 0) {
        setSelectedNodeId(null);
        setSelectedEdgeId(selEdges[0].id);
      } else {
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
      }
    },
    [],
  );

  const handleAddNodeAt = useCallback(
    (type: StudioNodeType, position: { x: number; y: number }) => {
      if (type === 'componentInstance') {
        let suffix = 1;
        let name = `Component${suffix}`;
        while (project.components.some((component) => component.name === name)) {
          suffix += 1;
          name = `Component${suffix}`;
        }
        const definition = createEmptyComponent(nextId('component'), name);
        const instance: StudioNode = {
          id: nextId('component-instance'),
          type: 'componentInstance',
          position,
          data: {
            label: name,
            componentId: definition.id,
            props: definition.props.map((prop) => ({
              ...prop,
              expression: prop.defaultValue,
            })),
          },
        };
        setProject((current) => ({
          ...current,
          components: [
            ...current.components.map((component) =>
              component.id === activeComponentId
                ? { ...component, nodes: [...component.nodes, instance] }
                : component,
            ),
            definition,
          ],
        }));
        setSelectedNodeId(instance.id);
        setSelectedEdgeId(null);
        return;
      }

      const newNode: StudioNode = {
        id: nextId(type),
        type,
        position,
        data: createDefaultNodeData(type),
      };
      setNodes((nds) => [...nds, newNode]);
      setSelectedNodeId(newNode.id);
      setSelectedEdgeId(null);
    },
    [activeComponentId, project.components, setNodes],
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
      const updatedNodes = nodes.map((node) =>
          node.id === nodeId
            ? { ...node, data: { ...node.data, ...patch } as StudioNodeData }
            : node
      );
      setNodes(updatedNodes);
      setEdges((currentEdges) =>
        removeGlobalCodeEdges(updatedNodes, currentEdges).map((edge) =>
          decorateEdge(edge, updatedNodes, edgeLineStyle),
        ),
      );
    },
    [edgeLineStyle, nodes, setNodes, setEdges],
  );

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      const target = nodes.find((node) => node.id === nodeId);
      if (
        target?.type === 'renderFlow' ||
        target?.type === 'componentRender' ||
        target?.deletable === false
      ) {
        return;
      }
      setNodes((nds) => nds.filter((node) => node.id !== nodeId));
      setEdges((eds) =>
        eds.filter((edge) => edge.source !== nodeId && edge.target !== nodeId),
      );
      setSelectedNodeId((curr) => (curr === nodeId ? null : curr));
      setSelectedEdgeId(null);
    },
    [nodes, setNodes, setEdges],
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

  const handleQueueKindChange = useCallback(
    (edgeId: string, queueKind: QueueKind | 'auto') => {
      setEdges((currentEdges) =>
        currentEdges.map((edge) =>
          edge.id === edgeId
            ? decorateEdge(
                {
                  ...edge,
                  data: {
                    ...edge.data,
                    queueKind: queueKind === 'auto' ? undefined : queueKind,
                    queueKindMode: queueKind === 'auto' ? 'auto' : 'manual',
                  },
                },
                nodes,
                edgeLineStyle,
              )
            : edge,
        ),
      );
    },
    [edgeLineStyle, nodes, setEdges],
  );

  const handleEdgeLineStyleChange = useCallback(
    (lineStyle: EdgeLineStyle) => {
      setEdgeLineStyle(lineStyle);
      setProject((current) => ({
        ...current,
        components: current.components.map((component) => ({
          ...component,
          edges: component.edges.map((edge) =>
            decorateEdge(edge, component.nodes, lineStyle),
          ),
        })),
      }));
    },
    [],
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
      const newProject = createStudioProjectFromGraph(tpl.nodes, tpl.edges);
      setProject({
        ...newProject,
        components: newProject.components.map((component) => ({
          ...component,
          edges: component.edges.map((edge) =>
            decorateEdge(edge, component.nodes, edgeLineStyle),
          ),
        })),
      });
      setActiveComponentId(newProject.rootComponentId);
      setOpenComponentIds([newProject.rootComponentId]);
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setTimeout(() => fitView({ padding: 0.16, duration: 300 }), 40);
    },
    [edgeLineStyle, fitView],
  );

  const handleExportJson = () => {
    const payload = JSON.stringify(project, null, 2);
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
          version?: number;
          rootComponentId?: string;
          components?: ComponentDefinition[];
          nodes?: StudioNode[];
          edges?: StudioEdge[];
        };
        const imported =
          Array.isArray(parsed.components) && parsed.components.length > 0
            ? normalizeStudioProject(parsed as StudioProject)
            : Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)
              ? createStudioProjectFromGraph(parsed.nodes, parsed.edges)
              : null;
        if (!imported) throw new Error('Invalid project file.');
        const normalized = decorateProjectEdges(imported, edgeLineStyle);
        setProject(normalized);
        setActiveComponentId(normalized.rootComponentId);
        setOpenComponentIds([normalized.rootComponentId]);
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
        setTimeout(() => fitView({ padding: 0.16, duration: 300 }), 40);
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleNodeDoubleClick = useCallback(
    (_event: React.MouseEvent, node: StudioNode) => {
      if (node.type === 'componentInstance') {
        handleOpenComponent((node.data as ComponentInstanceNodeData).componentId);
      }
    },
    [handleOpenComponent],
  );

  const handleAddComponentProp = () => {
    if (!activeComponent) return;
    const newProp: PropField = {
      id: nextId('prop'),
      name: `prop${activeComponent.props.length + 1}`,
      type: 'string',
      defaultValue: "''",
    };
    handleComponentMetaChange({ props: [...activeComponent.props, newProp] });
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
          <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
            Lines
            <select
              aria-label="Connection line style"
              title="Connection line style"
              value={edgeLineStyle}
              onChange={(event) => {
                if (isEdgeLineStyle(event.target.value)) {
                  handleEdgeLineStyleChange(event.target.value);
                }
              }}
              className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              {EDGE_LINE_STYLES.map((style) => (
                <option key={style} value={style}>
                  {style === 'simplebezier'
                    ? 'Simple Bezier'
                    : style === 'smoothstep'
                      ? 'Smooth Step'
                      : style.charAt(0).toUpperCase() + style.slice(1)}
                </option>
              ))}
            </select>
          </label>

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
        <main ref={reactFlowWrapper} className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="shrink-0 border-b border-slate-800 bg-slate-900/80">
            <div className="flex h-9 items-center gap-1 overflow-x-auto px-2">
              {openComponentIds.map((componentId) => {
                const component = project.components.find((item) => item.id === componentId);
                if (!component) return null;
                const isActive = component.id === activeComponentId;
                return (
                  <div
                    key={component.id}
                    className={`flex h-7 shrink-0 items-center rounded-t-md border px-2 text-xs ${
                      isActive
                        ? 'border-slate-700 border-b-slate-900 bg-slate-900 text-white'
                        : 'border-transparent text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <button onClick={() => handleOpenComponent(component.id)}>
                      {component.id === project.rootComponentId ? 'App' : component.name}
                    </button>
                    {component.id !== project.rootComponentId && (
                      <button
                        aria-label={`Close ${component.name}`}
                        className="ml-2 rounded p-0.5 hover:bg-slate-700"
                        onClick={() => handleCloseComponent(component.id)}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {activeComponent && (
              <div className="flex min-h-12 flex-wrap items-center gap-3 px-3 py-2">
                <label className="flex items-center gap-2 text-[11px] text-slate-400">
                  Component
                  <input
                    aria-label="Component name"
                    value={activeComponent.name}
                    onChange={(event) =>
                      handleComponentMetaChange({ name: event.target.value })
                    }
                    className="w-36 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                  />
                </label>
                <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <input
                    type="checkbox"
                    checked={activeComponent.exportDefault}
                    onChange={(event) =>
                      handleComponentMetaChange({ exportDefault: event.target.checked })
                    }
                  />
                  Default export
                </label>
                <details className="relative">
                  <summary className="cursor-pointer select-none rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800">
                    Props ({activeComponent.props.length})
                  </summary>
                  <div className="absolute left-0 top-full z-20 mt-1 w-80 rounded-md border border-slate-700 bg-slate-900 p-2 shadow-xl">
                    <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-200">
                      Component props
                      <button
                        onClick={handleAddComponentProp}
                        className="rounded bg-indigo-600 px-2 py-1 text-[11px] hover:bg-indigo-500"
                      >
                        Add prop
                      </button>
                    </div>
                    <div className="max-h-56 space-y-1 overflow-y-auto">
                      {activeComponent.props.map((prop) => (
                        <div key={prop.id} className="grid grid-cols-[1fr_0.7fr_1fr_auto] gap-1">
                          <input
                            aria-label={`${prop.name} prop name`}
                            value={prop.name}
                            onChange={(event) =>
                              handleComponentMetaChange({
                                props: activeComponent.props.map((item) =>
                                  item.id === prop.id
                                    ? { ...item, name: event.target.value }
                                    : item,
                                ),
                              })
                            }
                            className="min-w-0 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px]"
                          />
                          <input
                            aria-label={`${prop.name} prop type`}
                            value={prop.type}
                            onChange={(event) =>
                              handleComponentMetaChange({
                                props: activeComponent.props.map((item) =>
                                  item.id === prop.id
                                    ? { ...item, type: event.target.value }
                                    : item,
                                ),
                              })
                            }
                            className="min-w-0 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px]"
                          />
                          <input
                            aria-label={`${prop.name} default value`}
                            value={prop.defaultValue}
                            onChange={(event) =>
                              handleComponentMetaChange({
                                props: activeComponent.props.map((item) =>
                                  item.id === prop.id
                                    ? { ...item, defaultValue: event.target.value }
                                    : item,
                                ),
                              })
                            }
                            className="min-w-0 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px]"
                          />
                          <button
                            aria-label={`Remove ${prop.name} prop`}
                            onClick={() =>
                              handleComponentMetaChange({
                                props: activeComponent.props.filter(
                                  (item) => item.id !== prop.id,
                                ),
                              })
                            }
                            className="rounded px-1 text-slate-400 hover:bg-slate-800 hover:text-red-400"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </details>
                <span className="ml-auto text-[10px] text-slate-500">
                  Double-click a component block to open its canvas
                </span>
              </div>
            )}
          </div>
          <div className="relative min-h-0 flex-1">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onSelectionChange={onSelectionChange}
              onNodeDoubleClick={handleNodeDoubleClick}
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

            <div className="pointer-events-none absolute top-3 left-3 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1 text-[11px] text-slate-400 backdrop-blur">
              {nodes.length} blocks • {edges.length} connections • Backspace/Del removes selected
            </div>
          </div>
        </main>

        {/* Right Inspector + Code/Preview Panel */}
        <aside className="flex h-full w-[480px] shrink-0 flex-col border-l border-slate-800 bg-slate-900/70">
          {rightTab === 'split' && (
            <>
              <div
                className={`overflow-hidden border-b border-slate-800 ${
                  selectedNode || selectedEdge ? 'h-[44%]' : 'h-24'
                }`}
              >
                {selectedEdge ? (
                  <EdgeInspector
                    edge={selectedEdge}
                    nodes={nodes}
                    onQueueKindChange={(queueKind) =>
                      handleQueueKindChange(selectedEdge.id, queueKind)
                    }
                    onClose={() => setSelectedEdgeId(null)}
                  />
                ) : (
                  <NodeInspector
                    node={selectedNode}
                    nodes={nodes}
                    edges={edges}
                    onChange={handleNodeDataChange}
                    onDelete={handleDeleteNode}
                    onDuplicate={handleDuplicateNode}
                    onOpenComponent={handleOpenComponent}
                    onClose={() => setSelectedNodeId(null)}
                  />
                )}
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
              {selectedEdge ? (
                <EdgeInspector
                  edge={selectedEdge}
                  nodes={nodes}
                  onQueueKindChange={(queueKind) =>
                    handleQueueKindChange(selectedEdge.id, queueKind)
                  }
                  onClose={() => setSelectedEdgeId(null)}
                />
              ) : (
                <NodeInspector
                  node={selectedNode}
                  nodes={nodes}
                  edges={edges}
                  onChange={handleNodeDataChange}
                  onDelete={handleDeleteNode}
                  onDuplicate={handleDuplicateNode}
                  onOpenComponent={handleOpenComponent}
                  onClose={() => setSelectedNodeId(null)}
                />
              )}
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
