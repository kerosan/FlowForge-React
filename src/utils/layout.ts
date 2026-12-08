import dagre from '@dagrejs/dagre';
import type { StudioEdge, StudioNode } from '../types/flow';
import { PORT_COLORS, inferPortKindFromHandle } from '../constants/nodeRegistry';

export function applyDagreLayout(
  nodes: StudioNode[],
  edges: StudioEdge[],
  direction: 'LR' | 'TB' = 'LR',
): StudioNode[] {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({
    rankdir: direction,
    nodesep: 48,
    ranksep: 90,
    marginx: 30,
    marginy: 30,
  });

  nodes.forEach((node) => {
    g.setNode(node.id, { width: 250, height: 140 });
  });

  edges.forEach((edge) => {
    g.setEdge(edge.source, edge.target);
  });

  dagre.layout(g);

  return nodes.map((node) => {
    const pos = g.node(node.id);
    if (!pos) return node;
    return {
      ...node,
      position: {
        x: Math.round(pos.x - 125),
        y: Math.round(pos.y - 70),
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
