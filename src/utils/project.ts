import { createDefaultNodeData, nextId } from '../constants/nodeRegistry';
import type {
  ComponentDefinition,
  ComponentRenderNodeData,
  ComponentInstanceNodeData,
  ComponentNodeData,
  StudioEdge,
  StudioNode,
  StudioProject,
} from '../types/flow';

const DEFAULT_NODE_WIDTH = 260;
const RENDER_RIGHT_GAP = 120;
const RENDER_TOP_OFFSET = 48;

function migrateEventHandlerEdges(
  nodes: StudioNode[],
  edges: StudioEdge[],
): StudioEdge[] {
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  return edges.map((edge) => {
    const source = nodeById.get(edge.source);
    const target = nodeById.get(edge.target);
    if (
      source?.type === 'eventHandler' &&
      edge.sourceHandle === 'bind-out' &&
      target?.type === 'jsxElement' &&
      edge.targetHandle === 'event-in'
    ) {
      return {
        ...edge,
        source: target.id,
        sourceHandle: 'event-out',
        target: source.id,
        targetHandle: 'handler-in',
      };
    }
    return edge;
  });
}

function getRenderPosition(nodes: StudioNode[]): { x: number; y: number } {
  const contentNodes = nodes.filter(
    (node) => node.type !== 'renderFlow' && node.type !== 'componentRender',
  );
  const rightEdge = contentNodes.reduce(
    (right, node) =>
      Math.max(right, node.position.x + (node.width ?? DEFAULT_NODE_WIDTH)),
    0,
  );
  return {
    x: Math.max(800, rightEdge + RENDER_RIGHT_GAP),
    y: RENDER_TOP_OFFSET,
  };
}

export function ensureRenderFlowEntry(
  nodes: StudioNode[],
  componentId: string,
): StudioNode[] {
  const entry = nodes.find((node) => node.type === 'renderFlow');
  if (entry) {
    return nodes.map((node) =>
      node.id === entry.id
        ? {
            ...node,
            parentId: undefined,
            extent: undefined,
            draggable: true,
            deletable: false,
          }
        : node,
    );
  }

  const existingIds = new Set(nodes.map((node) => node.id));
  let id = `${componentId}-render-flow`;
  while (existingIds.has(id)) id = nextId('render-flow');

  return [
    ...nodes,
    {
      id,
      type: 'renderFlow',
      position: { x: 48, y: 48 },
      data: createDefaultNodeData('renderFlow'),
      draggable: true,
      deletable: false,
    },
  ];
}

function ensureComponentRenderEntry(
  nodes: StudioNode[],
  edges: StudioEdge[],
  componentId: string,
  preferredId = `${componentId}-render`,
): { nodes: StudioNode[]; edges: StudioEdge[] } {
  const existing = nodes.find((node) => node.type === 'componentRender');
  let newId = preferredId;
  while (!existing && nodes.some((node) => node.id === newId)) {
    newId = nextId('component-render');
  }
  const existingData = existing?.data as ComponentRenderNodeData | undefined;
  const isLegacyDefaultPosition =
    existing?.position.x === 220 &&
    existing?.position.y === RENDER_TOP_OFFSET &&
    existingData?.positionMode === undefined;
  const renderNode: StudioNode = existing
    ? {
        ...existing,
        position:
          isLegacyDefaultPosition
            ? getRenderPosition(nodes)
            : existing.position,
        data: {
          ...(existingData ?? { label: 'Render' }),
          positionMode:
            existingData?.positionMode ??
            (isLegacyDefaultPosition ? 'auto' : 'manual'),
        },
        parentId: undefined,
        extent: undefined,
        draggable: true,
        deletable: false,
      }
    : {
        id: newId,
        type: 'componentRender' as const,
        position: getRenderPosition(nodes),
        data: createDefaultNodeData('componentRender'),
        draggable: true,
        deletable: false,
      };
  const nextNodes = existing
    ? nodes.map((node) => (node.id === existing.id ? renderNode : node))
    : [...nodes, renderNode];
  if (existing) return { nodes: nextNodes, edges };

  const childSources = new Set(
    edges
      .filter(
        (edge) =>
          edge.targetHandle === 'children-in' ||
          edge.targetHandle?.startsWith('children-in-') ||
          edge.targetHandle === 'item-jsx-in' ||
          edge.targetHandle === 'true-jsx-in' ||
          edge.targetHandle === 'false-jsx-in' ||
          edge.targetHandle === 'default-jsx' ||
          edge.targetHandle?.startsWith('case-jsx-'),
      )
      .map((edge) => edge.source),
  );
  const renderableTypes = new Set([
    'jsxElement',
    'markup',
    'componentInstance',
    'condition',
    'switchBlock',
    'listMap',
  ]);
  const connectedSources = new Set(
    edges
      .filter(
        (edge) =>
          edge.target === renderNode.id && edge.targetHandle === 'jsx-in',
      )
      .map((edge) => edge.source),
  );
  const rootEdges = nodes
    .filter(
      (node) =>
        renderableTypes.has(node.type ?? '') &&
        !childSources.has(node.id) &&
        !connectedSources.has(node.id) &&
        (node.type !== 'condition' ||
          (node.data as { mode?: string }).mode === 'jsx') &&
        (node.type !== 'switchBlock' ||
          (node.data as { mode?: string }).mode === 'jsx'),
    )
    .map((node) => ({
      id: `${node.id}-${renderNode.id}-jsx`,
      source: node.id,
      sourceHandle: 'jsx-out',
      target: renderNode.id,
      targetHandle: 'jsx-in',
      data: { portKind: 'jsx' as const },
    }));

  return { nodes: nextNodes, edges: [...edges, ...rootEdges] };
}

export function createStudioProjectFromGraph(
  nodes: StudioNode[],
  edges: StudioEdge[],
  componentId = 'app',
): StudioProject {
  const rootNode = nodes.find((node) => node.type === 'component');
  const componentData = rootNode
    ? (rootNode.data as ComponentNodeData)
    : {
        label: 'App',
        name: 'App',
        props: [],
        exportDefault: true,
      };

  let componentNodes: StudioNode[] = nodes
    .filter((node) => node.id !== rootNode?.id)
    .map((node) => {
      if (node.parentId !== rootNode?.id) {
        return { ...node, parentId: undefined, extent: undefined };
      }

      return {
        ...node,
        parentId: undefined,
        extent: undefined,
        position:
          node.type === 'renderFlow'
            ? { x: 48, y: 48 }
            : {
                x: node.position.x + (rootNode?.position.x ?? 0),
                y: node.position.y + (rootNode?.position.y ?? 0),
              },
      };
    });

  componentNodes = ensureRenderFlowEntry(componentNodes, componentId);
  const renderFlow = componentNodes.find((node) => node.type === 'renderFlow')!;
  let renderId =
    componentNodes.find((node) => node.type === 'componentRender')?.id ??
    `${componentId}-render`;
  while (
    !componentNodes.some((node) => node.type === 'componentRender') &&
    componentNodes.some((node) => node.id === renderId)
  ) {
    renderId = nextId('component-render');
  }

  const componentEdges = edges.flatMap((edge) => {
    if (rootNode && edge.target === rootNode.id) {
      if (edge.targetHandle === 'jsx-in') {
        return [{ ...edge, target: renderId, targetHandle: 'jsx-in' }];
      }
      return [];
    }
    if (rootNode && edge.source === rootNode.id) {
      if (edge.sourceHandle === 'flow-out') {
        return [{ ...edge, source: renderFlow.id }];
      }
      return [];
    }
    return [edge];
  });
  const migratedComponentEdges = migrateEventHandlerEdges(
    componentNodes,
    componentEdges,
  );

  const renderEntry = ensureComponentRenderEntry(
    componentNodes,
    migratedComponentEdges,
    componentId,
    renderId,
  );
  const component: ComponentDefinition = {
    id: componentId,
    name: componentData.name || 'App',
    props: componentData.props || [],
    exportDefault: componentData.exportDefault ?? true,
    nodes: renderEntry.nodes,
    edges: renderEntry.edges,
  };

  return normalizeStudioProject({
    version: 2,
    rootComponentId: componentId,
    components: [component],
  });
}

export function createEmptyComponent(
  id: string,
  name: string,
): ComponentDefinition {
  const renderFlowId = `${id}-render-flow`;
  const renderId = `${id}-render`;
  const rootMarkupId = `${id}-root-markup`;
  const rootMarkupNode: StudioNode = {
    id: rootMarkupId,
    type: 'markup',
    position: { x: 380, y: 180 },
    data: createDefaultNodeData('markup'),
  };
  return {
    id,
    name,
    props: [],
    exportDefault: true,
    nodes: [
      {
        id: renderFlowId,
        type: 'renderFlow',
        position: { x: 48, y: 48 },
        data: createDefaultNodeData('renderFlow'),
        draggable: true,
        deletable: false,
      },
      {
        id: renderId,
        type: 'componentRender',
        position: getRenderPosition([rootMarkupNode]),
        data: createDefaultNodeData('componentRender'),
        draggable: true,
        deletable: false,
      },
      rootMarkupNode,
    ],
    edges: [
      {
        id: `${rootMarkupId}-${renderId}-jsx`,
        source: rootMarkupId,
        sourceHandle: 'jsx-out',
        target: renderId,
        targetHandle: 'jsx-in',
        data: { portKind: 'jsx' },
      },
    ],
  };
}

export function normalizeStudioProject(project: StudioProject): StudioProject {
  return {
    ...project,
    version: 2,
    rootComponentId:
      project.components.some((component) => component.id === project.rootComponentId)
        ? project.rootComponentId
        : project.components[0]?.id ?? 'app',
    components: project.components.map((component) => {
      const nodes = ensureRenderFlowEntry(
        (component.nodes ?? []).map((node) => {
          if (node.type !== 'componentInstance') return node;
          const instance = node.data as ComponentInstanceNodeData;
          return {
            ...node,
            data: {
              ...instance,
              label: instance.label || 'Component',
              componentId: instance.componentId || '',
              props: instance.props ?? [],
            },
          };
        }),
        component.id,
      );
      const renderEntry = ensureComponentRenderEntry(
        nodes,
        migrateEventHandlerEdges(nodes, component.edges ?? []),
        component.id,
      );
      return {
        ...component,
        name: component.name || component.id,
        props: component.props ?? [],
        exportDefault: component.exportDefault ?? true,
        nodes: renderEntry.nodes,
        edges: renderEntry.edges,
      };
    }),
  };
}
