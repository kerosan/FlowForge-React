import { describe, expect, test } from 'bun:test';
import { createDefaultNodeData } from '../constants/nodeRegistry';
import type { JsVarNodeData, StudioNode, StudioNodeType } from '../types/flow';
import { applyDagreLayout, groupComponentScopeNodes } from './layout';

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
});
