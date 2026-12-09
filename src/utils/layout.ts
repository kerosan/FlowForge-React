import dagre from '@dagrejs/dagre';
import type {
  ComponentNodeData,
  EdgeLineStyle,
  JsCodeNodeData,
  JsFunctionNodeData,
  JsPromiseNodeData,
  JsVarNodeData,
  QueueKind,
  StudioEdge,
  StudioNode,
} from '../types/flow';
import {
  createDefaultNodeData,
  nextId,
  PORT_COLORS,
  QUEUE_COLORS,
  inferPortKindFromHandle,
} from '../constants/nodeRegistry';

const DEFAULT_COMPONENT_SCOPE_WIDTH = 1000;
const DEFAULT_COMPONENT_SCOPE_HEIGHT = 700;
const COMPONENT_SCOPE_PADDING_X = 48;
const COMPONENT_SCOPE_PADDING_TOP = 150;
const COMPONENT_SCOPE_PADDING_BOTTOM = 48;

export function isComponentScopedNode(node: StudioNode): boolean {
  if (node.type === 'component' || node.type === 'store') return false;
  if (node.type === 'jsVar') {
    return (node.data as JsVarNodeData).scope !== 'module';
  }
  if (node.type === 'jsCode') {
    return (node.data as JsCodeNodeData).scope !== 'global';
  }
  return true;
}

export function removeGlobalCodeEdges(
  nodes: StudioNode[],
  edges: StudioEdge[],
): StudioEdge[] {
  const globalCodeIds = new Set(
    nodes
      .filter(
        (node) =>
          node.type === 'jsCode' &&
          (node.data as JsCodeNodeData).scope === 'global',
      )
      .map((node) => node.id),
  );
  return edges.filter(
    (edge) => !globalCodeIds.has(edge.source) && !globalCodeIds.has(edge.target),
  );
}

export function ensureRenderFlowNodes(nodes: StudioNode[]): StudioNode[] {
  const result = [...nodes];
  const existingIds = new Set(nodes.map((node) => node.id));

  for (const component of nodes.filter((node) => node.type === 'component')) {
    const hasRenderFlow = nodes.some(
      (node) => node.type === 'renderFlow' && node.parentId === component.id,
    );
    if (hasRenderFlow) continue;

    let id = `${component.id}-render-flow`;
    while (existingIds.has(id)) id = nextId('render-flow');
    existingIds.add(id);
    result.push({
      id,
      type: 'renderFlow',
      position: { x: 24, y: 58 },
      data: createDefaultNodeData('renderFlow'),
      parentId: component.id,
      extent: 'parent',
      draggable: true,
      deletable: false,
    });
  }

  return result;
}

export function migrateComponentFlowEdges(
  nodes: StudioNode[],
  edges: StudioEdge[],
): StudioEdge[] {
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));
  const renderFlowByComponent = new Map(
    nodes
      .filter((node) => node.type === 'renderFlow' && node.parentId)
      .map((node) => [node.parentId!, node]),
  );

  return edges.flatMap((edge) => {
    const source = nodeMap.get(edge.source);
    if (source?.type !== 'component') return [edge];
    if (edge.sourceHandle === 'props-out') return [];
    if (edge.sourceHandle === 'flow-out') {
      const renderFlow = renderFlowByComponent.get(source.id);
      return renderFlow ? [{ ...edge, source: renderFlow.id }] : [];
    }
    return [edge];
  });
}

export function groupComponentScopeNodes(nodes: StudioNode[]): StudioNode[] {
  const component = nodes.find((node) => node.type === 'component');
  if (!component) return nodes;

  const componentData = component.data as ComponentNodeData;
  const alreadyGrouped = nodes.some((node) => node.parentId === component.id);

  if (alreadyGrouped) {
    const scopeWidth = componentData.scopeWidth ?? DEFAULT_COMPONENT_SCOPE_WIDTH;
    const scopeHeight = componentData.scopeHeight ?? DEFAULT_COMPONENT_SCOPE_HEIGHT;
    let outsideIndex = 0;
    const positionedNodes = nodes.map((node) => {
      if (node.id === component.id) {
        return {
          ...node,
          data: { ...componentData, scopeWidth, scopeHeight },
          style: { ...node.style, width: scopeWidth, height: scopeHeight },
        };
      }

      const shouldBeChild = isComponentScopedNode(node);
      if (shouldBeChild && node.parentId !== component.id) {
        return {
          ...node,
          parentId: component.id,
          extent: 'parent' as const,
          position: {
            x: Math.max(16, Math.min(node.position.x - component.position.x, scopeWidth - 280)),
            y: Math.max(
              COMPONENT_SCOPE_PADDING_TOP,
              Math.min(node.position.y - component.position.y, scopeHeight - 180),
            ),
          },
        };
      }

      if (!shouldBeChild && node.parentId === component.id) {
        const outsidePosition = {
          x: component.position.x + scopeWidth + COMPONENT_SCOPE_PADDING_X,
          y: component.position.y + COMPONENT_SCOPE_PADDING_TOP + outsideIndex * 220,
        };
        outsideIndex += 1;
        return {
          ...node,
          parentId: undefined,
          extent: undefined,
          position: outsidePosition,
        };
      }

      if (!shouldBeChild && !node.parentId) {
        const overlapsContainer =
          node.position.x < component.position.x + scopeWidth &&
          node.position.x + (node.width ?? 260) > component.position.x &&
          node.position.y < component.position.y + scopeHeight &&
          node.position.y + (node.height ?? 180) > component.position.y;
        if (overlapsContainer) {
          const outsidePosition = {
            x: component.position.x + scopeWidth + COMPONENT_SCOPE_PADDING_X,
            y: component.position.y + COMPONENT_SCOPE_PADDING_TOP + outsideIndex * 220,
          };
          outsideIndex += 1;
          return {
            ...node,
            position: outsidePosition,
          };
        }
      }
      return node;
    });

    return [
      positionedNodes.find((node) => node.id === component.id)!,
      ...positionedNodes.filter((node) => node.id !== component.id),
    ];
  }

  const componentNodes = nodes.filter(
    (node) => node.id !== component.id && isComponentScopedNode(node),
  );
  const scopeWidth =
    componentNodes.length > 0
      ? Math.max(
          DEFAULT_COMPONENT_SCOPE_WIDTH,
          Math.max(...componentNodes.map((node) => node.position.x + (node.width ?? 260))) -
            Math.min(...componentNodes.map((node) => node.position.x)) +
            COMPONENT_SCOPE_PADDING_X * 2,
        )
      : DEFAULT_COMPONENT_SCOPE_WIDTH;
  const scopeHeight =
    componentNodes.length > 0
      ? Math.max(
          DEFAULT_COMPONENT_SCOPE_HEIGHT,
          Math.max(...componentNodes.map((node) => node.position.y + (node.height ?? 180))) -
            Math.min(...componentNodes.map((node) => node.position.y)) +
            COMPONENT_SCOPE_PADDING_TOP +
            COMPONENT_SCOPE_PADDING_BOTTOM,
        )
      : DEFAULT_COMPONENT_SCOPE_HEIGHT;
  const containerPosition =
    componentNodes.length > 0
      ? {
          x: Math.min(...componentNodes.map((node) => node.position.x)) - COMPONENT_SCOPE_PADDING_X,
          y: Math.min(...componentNodes.map((node) => node.position.y)) - COMPONENT_SCOPE_PADDING_TOP,
        }
      : component.position;

  let outsideIndex = 0;
  const positionedNodes = nodes.map((node) => {
    if (node.id === component.id) {
      return {
        ...node,
        position: containerPosition,
        data: { ...componentData, scopeWidth, scopeHeight },
        style: { ...node.style, width: scopeWidth, height: scopeHeight },
      };
    }

    if (isComponentScopedNode(node)) {
      return {
        ...node,
        parentId: component.id,
        extent: 'parent' as const,
        position: {
          x: node.position.x - containerPosition.x,
          y: node.position.y - containerPosition.y,
        },
      };
    }

    const overlapsContainer =
      node.position.x < containerPosition.x + scopeWidth &&
      node.position.x + (node.width ?? 260) > containerPosition.x &&
      node.position.y < containerPosition.y + scopeHeight &&
      node.position.y + (node.height ?? 180) > containerPosition.y;
    if (overlapsContainer) {
      const outsidePosition = {
        x: containerPosition.x + scopeWidth + COMPONENT_SCOPE_PADDING_X,
        y: containerPosition.y + COMPONENT_SCOPE_PADDING_TOP + outsideIndex * 220,
      };
      outsideIndex += 1;
      return { ...node, position: outsidePosition };
    }

    return node;
  });

  return [
    positionedNodes.find((node) => node.id === component.id)!,
    ...positionedNodes.filter((node) => node.id !== component.id),
  ];
}

export function applyDagreLayout(
  nodes: StudioNode[],
  edges: StudioEdge[],
  direction: 'LR' | 'TB' = 'LR',
): StudioNode[] {
  const g = new dagre.graphlib.Graph();
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));
  const rootId = (nodeId: string): string => nodeMap.get(nodeId)?.parentId || nodeId;
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({
    rankdir: direction,
    nodesep: 48,
    ranksep: 90,
    marginx: 30,
    marginy: 30,
  });

  nodes.filter((node) => !node.parentId).forEach((node) => {
    const data =
      node.type === 'component' ? (node.data as ComponentNodeData) : undefined;
    g.setNode(node.id, {
      width: data?.scopeWidth ?? node.width ?? 250,
      height: data?.scopeHeight ?? node.height ?? 140,
    });
  });

  edges.forEach((edge) => {
    const source = rootId(edge.source);
    const target = rootId(edge.target);
    if (source !== target && g.hasNode(source) && g.hasNode(target)) {
      g.setEdge(source, target);
    }
  });

  dagre.layout(g);

  return nodes.map((node) => {
    if (node.parentId) return node;
    if (node.type === 'componentRender') return node;
    const pos = g.node(node.id);
    if (!pos) return node;
    const data =
      node.type === 'component' ? (node.data as ComponentNodeData) : undefined;
    const width = data?.scopeWidth ?? node.width ?? 250;
    const height = data?.scopeHeight ?? node.height ?? 140;
    return {
      ...node,
      position: {
        x: Math.round(pos.x - width / 2),
        y: Math.round(pos.y - height / 2),
      },
    };
  });
}

export function inferQueueKind(edge: StudioEdge, nodes: StudioNode[]): QueueKind {
  const portKind =
    edge.data?.portKind ||
    inferPortKindFromHandle(edge.sourceHandle || edge.targetHandle);
  if (portKind !== 'flow') return 'main';

  const source = nodes.find((node) => node.id === edge.source);
  if (edge.sourceHandle === 'event-out') return 'event';
  if (source?.type === 'eventHandler') return 'event';
  if (source?.type === 'jsPromise') {
    const { asyncExpr } = source.data as JsPromiseNodeData;
    return /\b(?:setTimeout|setInterval|requestAnimationFrame)\s*\(/.test(asyncExpr)
      ? 'macrotask'
      : 'microtask';
  }
  if (source?.type === 'jsAsyncFunction') return 'microtask';
  if (source?.type === 'jsGenerator') {
    const { fnKind } = source.data as JsFunctionNodeData;
    if (fnKind === 'asyncGenerator') return 'microtask';
  }
  return 'main';
}

export function decorateEdge(
  edge: StudioEdge,
  nodes: StudioNode[] = [],
  lineStyle: EdgeLineStyle = 'bezier',
): StudioEdge {
  const portKind =
    edge.data?.portKind ||
    inferPortKindFromHandle(edge.sourceHandle || edge.targetHandle);
  const queueKind =
    portKind === 'flow'
      ? edge.data?.queueKindMode === 'manual'
        ? edge.data.queueKind ?? 'main'
        : inferQueueKind(edge, nodes)
      : undefined;
  const color = queueKind ? QUEUE_COLORS[queueKind] : PORT_COLORS[portKind];

  let label = edge.data?.label ?? (typeof edge.label === 'string' ? edge.label : undefined);
  if (!label) {
    if (edge.sourceHandle === 'true-flow' || edge.targetHandle === 'true-jsx-in') {
      label = 'true';
    } else if (edge.sourceHandle === 'false-flow' || edge.targetHandle === 'false-jsx-in') {
      label = 'false';
    } else if (portKind === 'style') {
      label = 'style';
    }
  }

  return {
    ...edge,
    type: lineStyle === 'bezier' ? 'default' : lineStyle,
    animated: portKind === 'flow',
    label,
    labelStyle: label
      ? {
          fill: '#e2e8f0',
          fontSize: 10,
          fontWeight: 600,
        }
      : undefined,
    labelBgStyle: label
      ? {
          fill: '#0f172a',
          fillOpacity: 0.9,
        }
      : undefined,
    labelBgPadding: [5, 2],
    labelBgBorderRadius: 4,
    style: {
      stroke: color,
      strokeWidth: 2,
    },
    data: {
      ...edge.data,
      portKind,
      label,
      queueKind,
      queueKindMode: portKind === 'flow' ? edge.data?.queueKindMode ?? 'auto' : undefined,
    },
  };
}
