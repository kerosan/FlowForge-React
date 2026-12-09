import { describe, expect, test } from 'bun:test';
import { PORT_COLORS, QUEUE_COLORS, createDefaultNodeData } from '../constants/nodeRegistry';
import type {
  EdgeLineStyle,
  JsCodeNodeData,
  JsPromiseNodeData,
  JsVarNodeData,
  StudioEdge,
  StudioNode,
  StudioNodeType,
} from '../types/flow';
import {
  applyDagreLayout,
  decorateEdge,
  ensureRenderFlowNodes,
  groupComponentScopeNodes,
  inferQueueKind,
  migrateComponentFlowEdges,
  removeGlobalCodeEdges,
} from './layout';

function makeNode(
  id: string,
  type: StudioNodeType,
  x: number,
  y: number,
): StudioNode {
  return {
    id,
    type,
    position: { x, y },
    data: createDefaultNodeData(type),
  };
}

describe('component scope layout', () => {
  test('groups component-scoped blocks and leaves module-level blocks outside', () => {
    const app = makeNode('app', 'component', 0, 0);
    const state = makeNode('state', 'useState', 100, 160);
    const componentVar = makeNode('component-var', 'jsVar', 240, 200);
    const store = makeNode('store', 'store', 180, 160);
    const moduleVar = makeNode('module-var', 'jsVar', 300, 180);
    moduleVar.data = {
      ...(moduleVar.data as JsVarNodeData),
      scope: 'module',
    };

    const grouped = groupComponentScopeNodes([state, componentVar, store, moduleVar, app]);
    const appIndex = grouped.findIndex((node) => node.id === app.id);
    const groupedApp = grouped[appIndex];
    const scope = groupedApp.data as { scopeWidth: number };
    const groupedState = grouped.find((node) => node.id === state.id)!;
    const externalStore = grouped.find((node) => node.id === store.id)!;
    const externalVar = grouped.find((node) => node.id === moduleVar.id)!;

    expect(appIndex).toBe(0);
    expect(groupedState.parentId).toBe(app.id);
    expect(groupedState.extent).toBe('parent');
    expect(externalStore.parentId).toBeUndefined();
    expect(externalVar.parentId).toBeUndefined();
    expect(externalStore.position.x).toBeGreaterThanOrEqual(
      groupedApp.position.x + scope.scopeWidth,
    );
    expect(externalVar.position.x).toBeGreaterThanOrEqual(
      groupedApp.position.x + scope.scopeWidth,
    );

    const groupedComponentVar = grouped.find((node) => node.id === componentVar.id)!;
    const changedComponentVar = {
      ...groupedComponentVar,
      data: {
        ...(groupedComponentVar.data as JsVarNodeData),
        scope: 'module' as const,
      },
    };
    const movedOutside = groupComponentScopeNodes(
      grouped.map((node) =>
        node.id === componentVar.id ? changedComponentVar : node,
      ),
    );
    const movedVar = movedOutside.find((node) => node.id === componentVar.id)!;
    expect(movedVar.parentId).toBeUndefined();
    expect(movedVar.position.x).toBeGreaterThanOrEqual(
      groupedApp.position.x + scope.scopeWidth,
    );
  });

  test('keeps children in place while laying out the parent container', () => {
    const grouped = groupComponentScopeNodes([
      makeNode('app', 'component', 0, 0),
      makeNode('state', 'useState', 100, 160),
      makeNode('button', 'jsxElement', 420, 160),
    ]);
    const childPosition = grouped.find((node) => node.id === 'state')!.position;

    const laidOut = applyDagreLayout(grouped, []);

    expect(laidOut.find((node) => node.id === 'state')!.position).toEqual(childPosition);
  });

  test('auto-layout avoids overlapping content and RENDER nodes', () => {
    const render = makeNode('render', 'componentRender', 940, 48);
    render.draggable = true;
    const markup = makeNode('markup', 'markup', 380, 180);
    const action = makeNode('action', 'action', 380, 180);
    const laidOut = applyDagreLayout(
      [render, markup, action],
      [
        {
          id: 'markup-to-render',
          source: markup.id,
          sourceHandle: 'jsx-out',
          target: render.id,
          targetHandle: 'jsx-in',
        },
      ],
    );

    const positioned = laidOut.filter((node) => !node.parentId);
    for (let first = 0; first < positioned.length; first += 1) {
      for (let second = first + 1; second < positioned.length; second += 1) {
        const a = positioned[first];
        const b = positioned[second];
        const aWidth = a.width ?? 280;
        const bWidth = b.width ?? 280;
        const aHeight = a.type === 'componentRender' ? 48 : a.height ?? 230;
        const bHeight = b.type === 'componentRender' ? 48 : b.height ?? 230;
        const overlaps =
          a.position.x < b.position.x + bWidth &&
          a.position.x + aWidth > b.position.x &&
          a.position.y < b.position.y + bHeight &&
          a.position.y + aHeight > b.position.y;
        expect(overlaps).toBe(false);
      }
    }
    expect(laidOut.find((node) => node.id === render.id)!.draggable).toBe(true);
  });

  test('keeps global custom code outside App scope and removes incompatible flow edges', () => {
    const app = makeNode('app', 'component', 0, 0);
    const code = makeNode('code', 'jsCode', 100, 160);
    code.data = {
      ...(code.data as JsCodeNodeData),
      scope: 'global',
    };
    const grouped = groupComponentScopeNodes([app, code]);
    const edge: StudioEdge = {
      id: 'edge',
      source: app.id,
      sourceHandle: 'flow-out',
      target: code.id,
      targetHandle: 'trigger-in',
    };

    expect(grouped.find((node) => node.id === code.id)?.parentId).toBeUndefined();
    expect(removeGlobalCodeEdges(grouped, [edge])).toEqual([]);
  });

  test('adds a draggable internal Render Flow block and migrates legacy App flow wires', () => {
    const app = makeNode('app', 'component', 0, 0);
    const code = makeNode('code', 'jsCode', 320, 180);
    const nodes = ensureRenderFlowNodes(groupComponentScopeNodes([app, code]));
    const renderFlow = nodes.find(
      (node) => node.type === 'renderFlow' && node.parentId === app.id,
    )!;
    const legacyEdge: StudioEdge = {
      id: 'legacy-flow',
      source: app.id,
      sourceHandle: 'flow-out',
      target: code.id,
      targetHandle: 'trigger-in',
    };
    const migratedEdges = migrateComponentFlowEdges(nodes, [legacyEdge]);

    expect(renderFlow.position).toEqual({ x: 24, y: 58 });
    expect(renderFlow.draggable).toBe(true);
    expect(migratedEdges[0].source).toBe(renderFlow.id);
  });
});

describe('edge queue decoration', () => {
  const flowEdge: StudioEdge = {
    id: 'edge',
    source: 'source',
    sourceHandle: 'flow-out',
    target: 'target',
    targetHandle: 'flow-in',
  };

  test('uses Bezier edges and infers timer continuations as macrotasks', () => {
    const promise = makeNode('source', 'jsPromise', 0, 0);
    promise.data = {
      ...(promise.data as JsPromiseNodeData),
      asyncExpr: 'new Promise((resolve) => setTimeout(resolve, 1000))',
    };

    const decorated = decorateEdge(flowEdge, [promise]);

    expect(decorated.type).toBe('default');
    expect(decorated.data?.queueKind).toBe('macrotask');
    expect(decorated.style?.stroke).toBe(QUEUE_COLORS.macrotask);
  });

  test('infers event and async queues, and preserves manual overrides', () => {
    const handler = makeNode('source', 'eventHandler', 0, 0);
    const asyncFunction = makeNode('source', 'jsAsyncFunction', 0, 0);

    expect(inferQueueKind(flowEdge, [handler])).toBe('event');
    expect(inferQueueKind(flowEdge, [asyncFunction])).toBe('microtask');
    expect(
      inferQueueKind(
        { ...flowEdge, sourceHandle: 'event-out' },
        [makeNode('source', 'jsxElement', 0, 0)],
      ),
    ).toBe('event');

    const overridden = decorateEdge(
      {
        ...flowEdge,
        data: { queueKind: 'event', queueKindMode: 'manual' },
      },
      [asyncFunction],
    );
    expect(overridden.data?.queueKind).toBe('event');
    expect(overridden.style?.stroke).toBe(QUEUE_COLORS.event);
  });

  test('keeps existing port colors for non-flow connections', () => {
    const decorated = decorateEdge({
      ...flowEdge,
      sourceHandle: 'state-out',
      targetHandle: 'state-in',
    });

    expect(decorated.data?.portKind).toBe('state');
    expect(decorated.style?.stroke).toBe(PORT_COLORS.state);
  });

  test('supports every built-in connection rendering style', () => {
    const edgeTypes: Array<[EdgeLineStyle, string]> = [
      ['straight', 'straight'],
      ['bezier', 'default'],
      ['step', 'step'],
      ['smoothstep', 'smoothstep'],
      ['simplebezier', 'simplebezier'],
    ];

    for (const [style, expectedType] of edgeTypes) {
      expect(decorateEdge(flowEdge, [], style).type).toBe(expectedType);
    }
  });
});
