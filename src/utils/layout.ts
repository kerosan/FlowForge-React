import dagre from '@dagrejs/dagre';
import type { ComponentNodeData, JsVarNodeData, StudioEdge, StudioNode } from '../types/flow';
import { PORT_COLORS, inferPortKindFromHandle } from '../constants/nodeRegistry';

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
  return true;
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

export function decorateEdge(edge: StudioEdge): StudioEdge {
  const portKind =
    edge.data?.portKind ||
    inferPortKindFromHandle(edge.sourceHandle || edge.targetHandle);
  const color = PORT_COLORS[portKind];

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
    type: 'smoothstep',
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
    },
  };
}
