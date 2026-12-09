import { describe, expect, test } from 'bun:test';
import { transform } from 'sucrase';
import { createDefaultNodeData } from '../constants/nodeRegistry';
import { STUDIO_TEMPLATES } from '../constants/templates';
import type {
  EventHandlerNodeData,
  JsFunctionNodeData,
  StudioEdge,
  StudioNode,
  StudioNodeType,
  UseStateNodeData,
} from '../types/flow';
import { generateCodeFromGraph } from './generator';

function makeNode(id: string, type: StudioNodeType): StudioNode {
  return {
    id,
    type,
    position: { x: 0, y: 0 },
    data: createDefaultNodeData(type),
  };
}

describe('generateCodeFromGraph', () => {
  test('generates valid modular TypeScript & compiles with Sucrase for all templates', () => {
    for (const tpl of STUDIO_TEMPLATES) {
      const result = generateCodeFromGraph(tpl.nodes, tpl.edges, {
        language: 'typescript',
        modularStore: true,
      });

      expect(result.files.length).toBeGreaterThan(0);

      for (const file of result.files) {
        if (file.filename.endsWith('.tsx') || file.filename.endsWith('.ts')) {
          const compiled = transform(file.content, {
            transforms: ['typescript', 'jsx', 'imports'],
          });
          expect(compiled.code.length).toBeGreaterThan(0);
        }
      }
    }
  });

  test('counter-store template emits store.ts, if/else branching, ternary JSX, and useMemo', () => {
    const counter = STUDIO_TEMPLATES.find((t) => t.id === 'counter-store')!;
    const result = generateCodeFromGraph(counter.nodes, counter.edges, {
      language: 'typescript',
      modularStore: true,
    });

    const appFile = result.files.find((f) => f.filename === 'App.tsx');
    const storeFile = result.files.find((f) => f.filename === 'store.ts');

    expect(appFile).toBeDefined();
    expect(storeFile).toBeDefined();

    expect(storeFile!.content).toContain("case 'INCREMENT'");
    expect(storeFile!.content).toContain("case 'DECREMENT'");
    expect(storeFile!.content).toContain("case 'RESET'");

    expect(appFile!.content).toContain('useReducer(reducer, initialState)');
    expect(appFile!.content).toContain('useMemo(() => state.count * 2, [state.count])');
    expect(appFile!.content).toContain('if (state.count < 10)');
    expect(appFile!.content).toContain("dispatch({ type: 'INCREMENT' })");
    expect(appFile!.content).toContain("dispatch({ type: 'RESET' })");
    expect(appFile!.content).toContain('{state.count >= 5 ? (');
  });

  test('todo-hooks template emits useState, useEffect, List.map, and conditional rendering', () => {
    const todo = STUDIO_TEMPLATES.find((t) => t.id === 'todo-hooks')!;
    const result = generateCodeFromGraph(todo.nodes, todo.edges, {
      language: 'javascript',
      modularStore: false,
    });

    const appFile = result.files.find((f) => f.filename === 'TodoApp.jsx');
    expect(appFile).toBeDefined();
    expect(appFile!.content).toContain('useState(');
    expect(appFile!.content).toContain('useEffect(');
    expect(appFile!.content).toContain('items.map((item, idx) => (');
    expect(appFile!.content).toContain('{items.length > 0 ? (');
  });

  test('generates JavaScript primitives, generators, async helpers, custom hooks, and switch JSX', () => {
    const iifeNode = makeNode('iife', 'jsFunction');
    iifeNode.data = {
      ...(iifeNode.data as JsFunctionNodeData),
      fnKind: 'iife',
      params: '',
      assignResultTo: 'immediateValue',
      bodyCode: 'return 7;',
    };
    const nodes = [
      makeNode('app', 'component'),
      makeNode('custom-hook', 'customHook'),
      makeNode('js-var', 'jsVar'),
      makeNode('js-function', 'jsGenerator'),
      makeNode('async-function', 'jsAsyncFunction'),
      iifeNode,
      makeNode('js-promise', 'jsPromise'),
      makeNode('switch', 'switchBlock'),
    ];
    const result = generateCodeFromGraph(nodes, [], {
      language: 'typescript',
      modularStore: false,
    });
    const appFile = result.files.find((f) => f.filename === 'App.tsx');

    expect(appFile).toBeDefined();
    expect(appFile!.content).toContain('const dataMap = new Map');
    expect(appFile!.content).toContain('function* idGenerator');
    expect(appFile!.content).toContain('yield id++');
    expect(appFile!.content).toContain('const runResult = async () =>');
    expect(appFile!.content).toContain('const loadData = async (): Promise<unknown> =>');
    expect(appFile!.content).toContain('const immediateValue = (() => {');
    expect(appFile!.content).toContain('})();');
    expect(appFile!.content).toContain('function useToggle(initialValue = false)');
    expect(appFile!.content).toContain('switch (status)');

    const compiled = transform(appFile!.content, {
      transforms: ['typescript', 'jsx', 'imports'],
    });
    expect(compiled.code.length).toBeGreaterThan(0);
  });

  test('passes a synchronous function return to useState', () => {
    const handler = makeNode('handler', 'eventHandler');
    const fn = makeNode('fn', 'jsFunction');
    const state = makeNode('state', 'useState');
    handler.data = {
      ...(handler.data as EventHandlerNodeData),
      handlerName: 'handleClick',
    };
    fn.data = {
      ...(fn.data as JsFunctionNodeData),
      fnKind: 'arrow',
      fnName: 'calculate',
      bodyCode: 'return 42;',
    };
    state.data = {
      ...(state.data as UseStateNodeData),
      varName: 'value',
      setterName: 'setValue',
    };

    const edges: StudioEdge[] = [
      {
        id: 'call-function',
        source: handler.id,
        sourceHandle: 'flow-out',
        target: fn.id,
        targetHandle: 'trigger-in',
      },
      {
        id: 'return-to-state',
        source: fn.id,
        sourceHandle: 'result-out',
        target: state.id,
        targetHandle: 'value-in',
      },
    ];
    const result = generateCodeFromGraph(
      [makeNode('app', 'component'), handler, fn, state],
      edges,
      { language: 'typescript', modularStore: false },
    );
    const appFile = result.files.find((f) => f.filename === 'App.tsx');

    expect(appFile).toBeDefined();
    expect(appFile!.content).toContain('const calculateResult = calculate();');
    expect(appFile!.content).toContain('setValue(calculateResult);');
    expect(appFile!.content).not.toContain('setValue(e.target.value)');
    expect(
      transform(appFile!.content, { transforms: ['typescript', 'jsx', 'imports'] }).code.length,
    ).toBeGreaterThan(0);
  });
});
