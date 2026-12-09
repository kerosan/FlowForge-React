import { describe, expect, test } from 'bun:test';
import { transform } from 'sucrase';
import { createDefaultNodeData, PALETTE_ITEMS } from '../constants/nodeRegistry';
import { STUDIO_TEMPLATES } from '../constants/templates';
import type {
  EventHandlerNodeData,
  HookNodeData,
  JsCodeNodeData,
  JsFunctionNodeData,
  JsVarNodeData,
  JsxElementNodeData,
  StyleNodeData,
  StudioEdge,
  StudioNode,
  StudioNodeType,
  UseStateNodeData,
  StudioProject,
} from '../types/flow';
import {
  createEmptyComponent,
  createStudioProjectFromGraph,
  normalizeStudioProject,
} from '../utils/project';
import {
  formatStyleAsText,
  generateCodeFromGraph,
  generateCodeFromProject,
} from './generator';

function makeNode(id: string, type: StudioNodeType): StudioNode {
  return {
    id,
    type,
    position: { x: 0, y: 0 },
    data: createDefaultNodeData(type),
  };
}

describe('generateCodeFromGraph', () => {
  test('keeps both JSX Element and Markup Tree available in the palette', () => {
    expect(PALETTE_ITEMS.some((item) => item.type === 'jsxElement')).toBe(true);
    expect(PALETTE_ITEMS.some((item) => item.type === 'markup')).toBe(true);
  });

  test('formats Styles blocks as readable output for each mode', () => {
    const style = {
      ...(makeNode('style-text', 'style').data as StyleNodeData),
      className: 'counterCard',
    };

    expect(formatStyleAsText({ ...style, styleMode: 'inline' })).toContain(
      'style={{',
    );
    expect(formatStyleAsText({ ...style, styleMode: 'tailwind' })).toContain(
      'className=',
    );
    expect(
      formatStyleAsText({ ...style, styleMode: 'cssModule' }),
    ).toContain('.counterCard {');
  });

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

  test('generates reusable child components as separate importable files', () => {
    const app = createEmptyComponent('app', 'App');
    const child = createEmptyComponent('profile-card', 'ProfileCard');
    const titleProp = {
      id: 'title-prop',
      name: 'title',
      type: 'string',
      defaultValue: "''",
    };
    child.props = [titleProp];
    const childInstance: StudioNode = {
      id: 'profile-card-instance',
      type: 'componentInstance',
      position: { x: 600, y: 180 },
      data: {
        label: 'ProfileCard',
        componentId: child.id,
        props: [{ ...titleProp, expression: 'titleValue' }],
      },
    };
    const childContent = makeNode('child-content', 'jsxElement');
    childContent.data = {
      ...(childContent.data as JsxElementNodeData),
      tag: 'strong',
      textContent: 'Nested',
    };
    const titleValue = makeNode('title-value', 'jsVar');
    titleValue.data = {
      ...(titleValue.data as JsVarNodeData),
      varName: 'titleValue',
      rawValue: "'Profile'",
    };
    const extraProps = makeNode('extra-props', 'jsVar');
    extraProps.data = {
      ...(extraProps.data as JsVarNodeData),
      varName: 'extraProps',
      rawValue: '({ compact: true })',
    };
    const componentKey = makeNode('component-key', 'jsVar');
    componentKey.data = {
      ...(componentKey.data as JsVarNodeData),
      varName: 'componentKey',
      rawValue: "'profile-1'",
    };
    const componentRef = makeNode('component-ref', 'hook');
    componentRef.data = {
      ...(componentRef.data as HookNodeData),
      hookKind: 'useRef',
      varName: 'componentRef',
      expression: 'null',
      tsType: 'HTMLDivElement',
    };
    app.nodes.push(childInstance, childContent, titleValue, extraProps, componentKey, componentRef);
    app.edges.push({
      id: 'render-profile-card',
      source: childInstance.id,
      sourceHandle: 'jsx-out',
      target: 'app-root-markup',
      targetHandle: 'children-in',
    }, {
      id: 'child-content',
      source: childContent.id,
      sourceHandle: 'jsx-out',
      target: childInstance.id,
      targetHandle: 'children-in',
    }, {
      id: 'title-value',
      source: titleValue.id,
      sourceHandle: 'value-out',
      target: childInstance.id,
      targetHandle: 'prop-title-prop',
    }, {
      id: 'extra-props',
      source: extraProps.id,
      sourceHandle: 'value-out',
      target: childInstance.id,
      targetHandle: 'props-in',
    }, {
      id: 'component-key',
      source: componentKey.id,
      sourceHandle: 'value-out',
      target: childInstance.id,
      targetHandle: 'key-in',
    }, {
      id: 'component-ref',
      source: componentRef.id,
      sourceHandle: 'value-out',
      target: childInstance.id,
      targetHandle: 'ref-in',
    });

    const project: StudioProject = {
      version: 2,
      rootComponentId: app.id,
      components: [app, child],
    };
    const result = generateCodeFromProject(project, {
      language: 'typescript',
      modularStore: true,
    });
    const appFile = result.files.find((file) => file.filename === 'App.tsx');
    const childFile = result.files.find((file) => file.filename === 'ProfileCard.tsx');

    expect(appFile).toBeDefined();
    expect(childFile).toBeDefined();
    expect(appFile!.content).toContain("import ProfileCard from './ProfileCard';");
    expect(appFile!.content).toContain(
      '<ProfileCard {...extraProps} title={titleValue} key={componentKey} ref={componentRef}>',
    );
    expect(appFile!.content).toContain('<strong>Nested</strong>');
    expect(childFile!.content).toContain('children?: React.ReactNode;');
    expect(childFile!.content).toContain('ref?: React.Ref<any>;');
    for (const file of [appFile!, childFile!]) {
      expect(
        transform(file.content, { transforms: ['typescript', 'jsx', 'imports'] }).code.length,
      ).toBeGreaterThan(0);
    }
  });

  test('connects props objects, key, ref, and nested children to JSX elements', () => {
    const app = makeNode('app', 'component');
    const container = makeNode('container', 'jsxElement');
    const child = makeNode('child', 'jsxElement');
    const props = makeNode('props', 'jsVar');
    const key = makeNode('key', 'jsVar');
    const ref = makeNode('ref', 'hook');
    container.data = {
      ...(container.data as JsxElementNodeData),
      tag: 'section',
      textContent: '',
    };
    child.data = {
      ...(child.data as JsxElementNodeData),
      tag: 'span',
      textContent: 'Nested',
    };
    props.data = {
      ...(props.data as JsVarNodeData),
      varName: 'containerProps',
      rawValue: '({ title: "Panel" })',
    };
    key.data = {
      ...(key.data as JsVarNodeData),
      varName: 'itemKey',
      rawValue: "'item-1'",
    };
    ref.data = {
      ...(ref.data as HookNodeData),
      hookKind: 'useRef',
      varName: 'containerRef',
      expression: 'null',
      tsType: 'HTMLElement',
    };

    const edges: StudioEdge[] = [
      {
        id: 'props-object',
        source: props.id,
        sourceHandle: 'value-out',
        target: container.id,
        targetHandle: 'props-in',
      },
      {
        id: 'key-value',
        source: key.id,
        sourceHandle: 'value-out',
        target: container.id,
        targetHandle: 'key-in',
      },
      {
        id: 'ref-value',
        source: ref.id,
        sourceHandle: 'value-out',
        target: container.id,
        targetHandle: 'ref-in',
      },
      {
        id: 'nested-child',
        source: child.id,
        sourceHandle: 'jsx-out',
        target: container.id,
        targetHandle: 'children-in',
      },
    ];
    const result = generateCodeFromGraph(
      [app, container, child, props, key, ref],
      edges,
      { language: 'typescript', modularStore: false },
    );
    const appFile = result.files.find((file) => file.filename === 'App.tsx')!;

    expect(appFile.content).toContain(
      '<section {...containerProps} key={itemKey} ref={containerRef}>',
    );
    expect(appFile.content).toContain('<span>Nested</span>');
    expect(
      transform(appFile.content, { transforms: ['typescript', 'jsx', 'imports'] }).code.length,
    ).toBeGreaterThan(0);
  });

  test('binds JSX event outputs to Event Handler inputs', () => {
    const app = makeNode('app', 'component');
    const button = makeNode('button', 'jsxElement');
    button.data = {
      ...(button.data as JsxElementNodeData),
      tag: 'button',
      textContent: 'Click',
    };
    const handler = makeNode('handler', 'eventHandler');
    handler.data = {
      ...(handler.data as EventHandlerNodeData),
      handlerName: 'handleClick',
      eventType: 'onClick',
    };

    const result = generateCodeFromGraph(
      [app, button, handler],
      [
        {
          id: 'bind-jsx-event',
          source: button.id,
          sourceHandle: 'event-out',
          target: handler.id,
          targetHandle: 'handler-in',
          data: { portKind: 'flow' },
        },
        {
          id: 'render-button',
          source: button.id,
          sourceHandle: 'jsx-out',
          target: app.id,
          targetHandle: 'jsx-in',
          data: { portKind: 'jsx' },
        },
      ],
      { language: 'typescript', modularStore: false },
    );
    const appFile = result.files.find((file) => file.filename === 'App.tsx')!;

    expect(appFile.content).toContain('onClick={handleClick}');
    expect(
      transform(appFile.content, { transforms: ['typescript', 'jsx', 'imports'] }).code.length,
    ).toBeGreaterThan(0);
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
    expect(counter.nodes.some((node) => node.type === 'markup')).toBe(true);
    expect(
      counter.nodes.some((node) =>
        ['jsx-title', 'jsx-row', 'jsx-card'].includes(node.id),
      ),
    ).toBe(false);
    expect(appFile!.content).toContain("'Count: ' + state.count");
    expect(appFile!.content).toContain('onClick={handleIncrement}');
    expect(appFile!.content).toContain('onClick={handleDecrement}');
  });

  test('counter template loads Markup Tree and nested logic through RENDER', () => {
    const counter = STUDIO_TEMPLATES.find((template) => template.id === 'counter-store')!;
    const project = createStudioProjectFromGraph(counter.nodes, counter.edges);
    const result = generateCodeFromProject(project, {
      language: 'typescript',
      modularStore: true,
    });
    const appFile = result.files.find((file) => file.filename === 'App.tsx')!;
    const renderEntry = project.components[0].nodes.find(
      (node) => node.type === 'componentRender',
    );

    expect(renderEntry).toBeDefined();
    expect(appFile.content).toContain("state.count >= 5 ? (");
    expect(appFile.content).toContain("'Count: ' + state.count");
    expect(appFile.content.match(/<button/g)?.length).toBe(2);
    expect(
      transform(appFile.content, { transforms: ['typescript', 'jsx', 'imports'] }).code.length,
    ).toBeGreaterThan(0);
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
    expect(appFile!.content).toContain("text: text.trim(), done: false");
    expect(appFile!.content).toContain("done: !todo.done");
    expect(appFile!.content).toContain("prev.filter((_, i) => i !== idx)");
    expect(appFile!.content).toContain("{item.done ? 'Undo' : 'Done'}");
  });

  test('todo-hooks project keeps map item JSX inside the map callback', () => {
    const todo = STUDIO_TEMPLATES.find((t) => t.id === 'todo-hooks')!;
    const project = createStudioProjectFromGraph(todo.nodes, todo.edges);
    const result = generateCodeFromProject(project, {
      language: 'javascript',
      modularStore: false,
    });

    const appFile = result.files.find((file) => file.filename === 'TodoApp.jsx');
    expect(appFile).toBeDefined();
    expect(appFile!.content).toContain(
      'items.map((item, idx) => (\n            <li',
    );
    expect(appFile!.content.match(/<li\b/g)?.length).toBe(1);
    expect(appFile!.content).toContain('done: !todo.done');
    expect(appFile!.content).toContain('prev.filter((_, i) => i !== idx)');
    expect(
      transform(appFile!.content, { transforms: ['jsx', 'imports'] }).code.length,
    ).toBeGreaterThan(0);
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

  test('returns an IIFE result connected to the component RENDER entry', () => {
    const app = makeNode('app', 'component');
    const renderEntry = makeNode('render-entry', 'componentRender');
    const iife = makeNode('calculate', 'jsFunction');
    iife.data = {
      ...(iife.data as JsFunctionNodeData),
      fnKind: 'iife',
      fnName: 'calculate',
      assignResultTo: 'calculateResult',
      bodyCode: 'return 42;',
    };

    const result = generateCodeFromGraph(
      [app, renderEntry, iife],
      [
        {
          id: 'iife-return-to-render',
          source: iife.id,
          sourceHandle: 'result-out',
          target: renderEntry.id,
          targetHandle: 'jsx-in',
        },
      ],
      { language: 'typescript', modularStore: false },
    );
    const generated = result.files.find((file) => file.filename === 'App.tsx')!.content;

    expect(generated).toContain('const calculateResult = (() => {');
    expect(generated).toContain('return calculateResult;');
    expect(generated).not.toContain('return null;');
    expect(
      transform(generated, { transforms: ['typescript', 'jsx', 'imports'] }).code.length,
    ).toBeGreaterThan(0);
  });

  test('returns a synchronous function result connected to the component RENDER entry', () => {
    const app = makeNode('app', 'component');
    const renderFlow = makeNode('render-flow', 'renderFlow');
    renderFlow.parentId = app.id;
    const renderEntry = makeNode('render-entry', 'componentRender');
    const fn = makeNode('calculate', 'jsFunction');
    fn.data = {
      ...(fn.data as JsFunctionNodeData),
      fnKind: 'function',
      fnName: 'calculate',
      assignResultTo: 'calculateResult',
      returnType: 'number',
      bodyCode: 'return 42;',
    };

    const result = generateCodeFromGraph(
      [app, renderFlow, renderEntry, fn],
      [
        {
          id: 'start-to-function',
          source: renderFlow.id,
          sourceHandle: 'flow-out',
          target: fn.id,
          targetHandle: 'trigger-in',
        },
        {
          id: 'function-return-to-render',
          source: fn.id,
          sourceHandle: 'result-out',
          target: renderEntry.id,
          targetHandle: 'jsx-in',
        },
      ],
      { language: 'typescript', modularStore: false },
    );
    const generated = result.files.find((file) => file.filename === 'App.tsx')!.content;

    expect(generated).toContain('function calculate(): number {');
    expect(generated).toContain('const calculateResult = calculate();');
    expect(generated).toContain('return calculateResult;');
    expect(generated).not.toContain('return null;');
    expect(
      transform(generated, { transforms: ['typescript', 'jsx', 'imports'] }).code.length,
    ).toBeGreaterThan(0);
  });

  test('runs multiple JavaScript statements and continues through the Flow output', () => {
    const handler = makeNode('handler', 'eventHandler');
    const firstCode = makeNode('first-code', 'jsCode');
    const secondCode = makeNode('second-code', 'jsCode');
    handler.data = {
      ...(handler.data as EventHandlerNodeData),
      handlerName: 'handleClick',
    };
    firstCode.data = {
      ...(firstCode.data as JsCodeNodeData),
      code: 'firstCall();\nsecondCall();',
    };
    secondCode.data = {
      ...(secondCode.data as JsCodeNodeData),
      code: 'thirdCall();',
    };

    const edges: StudioEdge[] = [
      {
        id: 'handler-to-code',
        source: handler.id,
        sourceHandle: 'flow-out',
        target: firstCode.id,
        targetHandle: 'trigger-in',
      },
      {
        id: 'code-to-code',
        source: firstCode.id,
        sourceHandle: 'flow-out',
        target: secondCode.id,
        targetHandle: 'trigger-in',
      },
    ];
    const result = generateCodeFromGraph(
      [makeNode('app', 'component'), handler, firstCode, secondCode],
      edges,
      { language: 'typescript', modularStore: false },
    );
    const appFile = result.files.find((file) => file.filename === 'App.tsx');
    const generated = appFile!.content;

    expect(generated.indexOf('firstCall();')).toBeLessThan(generated.indexOf('secondCall();'));
    expect(generated.indexOf('secondCall();')).toBeLessThan(generated.indexOf('thirdCall();'));
    expect(
      transform(generated, { transforms: ['typescript', 'jsx', 'imports'] }).code.length,
    ).toBeGreaterThan(0);
  });

  test('exposes custom code returns as data without returning from the component', () => {
    const app = makeNode('app', 'component');
    const renderFlow = makeNode('render-flow', 'renderFlow');
    renderFlow.parentId = app.id;
    const renderEntry = makeNode('render-entry', 'componentRender');
    const code = makeNode('returningCode', 'jsCode');
    code.data = {
      ...(code.data as JsCodeNodeData),
      code: 'alert(11);\nreturn "aaa";',
      scope: 'component',
    };
    const resultVar = makeNode('returned-value', 'jsVar');
    resultVar.data = {
      ...(resultVar.data as JsVarNodeData),
      varName: 'customReturnValue',
      valueType: 'String',
      rawValue: '',
      scope: 'component',
    };

    const result = generateCodeFromGraph(
      [app, renderFlow, renderEntry, code, resultVar],
      [
        {
          id: 'start-to-code',
          source: renderFlow.id,
          sourceHandle: 'flow-out',
          target: code.id,
          targetHandle: 'trigger-in',
        },
        {
          id: 'code-return-to-value',
          source: code.id,
          sourceHandle: 'result-out',
          target: resultVar.id,
          targetHandle: 'init-in',
        },
      ],
      { language: 'typescript', modularStore: false },
    );
    const generated = result.files.find((file) => file.filename === 'App.tsx')!.content;

    expect(generated).toContain(
      'const customReturnValue = "aaa";',
    );
    expect(generated).toContain('alert(11);\n  return "aaa";');
    expect(generated).toContain('return "aaa";');
    expect(generated).not.toContain('return null;');
    expect(
      transform(generated, { transforms: ['typescript', 'jsx', 'imports'] }).code.length,
    ).toBeGreaterThan(0);
  });

  test('runs component-scope code from the internal Render Flow entry', () => {
    const app = makeNode('app', 'component');
    const renderFlow = makeNode('render-flow', 'renderFlow');
    renderFlow.parentId = app.id;
    const code = makeNode('code', 'jsCode');
    code.data = {
      ...(code.data as JsCodeNodeData),
      code: 'prepareView();\nrenderSideEffect();',
    };

    const result = generateCodeFromGraph(
      [app, renderFlow, code],
      [
        {
          id: 'render-flow-to-code',
          source: renderFlow.id,
          sourceHandle: 'flow-out',
          target: code.id,
          targetHandle: 'trigger-in',
        },
      ],
      { language: 'typescript', modularStore: false },
    );
    const appFile = result.files.find((file) => file.filename === 'App.tsx')!;
    const bodyStart = appFile.content.indexOf('export default function App');

    expect(appFile.content.indexOf('prepareView();')).toBeGreaterThan(bodyStart);
    expect(appFile.content.indexOf('renderSideEffect();')).toBeGreaterThan(
      appFile.content.indexOf('prepareView();'),
    );
    expect(
      transform(appFile.content, { transforms: ['typescript', 'jsx', 'imports'] }).code.length,
    ).toBeGreaterThan(0);
  });

  test('runs component-scope code from START in a component project canvas', () => {
    const app = createEmptyComponent('start-project-app', 'StartProjectApp');
    const start = app.nodes.find((node) => node.type === 'renderFlow')!;
    const code = makeNode('project-custom-code', 'jsCode');
    code.data = {
      ...(code.data as JsCodeNodeData),
      label: 'Custom Code',
      code: 'alert(111);',
      scope: 'component',
    };
    app.nodes.push(code);
    app.edges.push({
      id: 'start-to-custom-code',
      source: start.id,
      sourceHandle: 'flow-out',
      target: code.id,
      targetHandle: 'trigger-in',
      data: { portKind: 'flow' },
    });

    const result = generateCodeFromProject(
      { version: 2, rootComponentId: app.id, components: [app] },
      { language: 'typescript', modularStore: false },
    );
    const appFile = result.files.find(
      (file) => file.filename === 'StartProjectApp.tsx',
    )!;

    expect(appFile.content).toContain('alert(111);');
    expect(
      transform(appFile.content, { transforms: ['typescript', 'jsx', 'imports'] }).code.length,
    ).toBeGreaterThan(0);
  });

  test('generates nested Markup trees through the movable RENDER entry', () => {
    const app = createEmptyComponent('markup-app', 'MarkupApp');
    const markup = app.nodes.find((node) => node.type === 'markup')!;
    const renderEntry = app.nodes.find((node) => node.type === 'componentRender')!;
    expect(renderEntry.position.x).toBeGreaterThan(
      markup.position.x + (markup.width ?? 260),
    );
    markup.data = {
      label: 'Markup',
      root: {
        id: 'root',
        tag: 'section',
        textContent: '',
        textIsExpression: false,
        props: [
          { id: 'class', key: 'className', value: 'panel', isExpression: false },
        ],
        children: [
          {
            id: 'title',
            tag: 'h1',
            textContent: 'title',
            textIsExpression: true,
            props: [],
            children: [],
          },
        ],
      },
    };

    const result = generateCodeFromProject(
      { version: 2, rootComponentId: app.id, components: [app] },
      { language: 'typescript', modularStore: false },
    );
    const output = result.files.find((file) => file.filename === 'MarkupApp.tsx')!;

    expect(output.content).toContain('<section className="panel">');
    expect(output.content).toMatch(/<h1>\s*\{title\}\s*<\/h1>/);
    expect(renderEntry.draggable).toBe(true);
    expect(renderEntry.deletable).toBe(false);
    expect(
      transform(output.content, { transforms: ['typescript', 'jsx', 'imports'] }).code.length,
    ).toBeGreaterThan(0);
  });

  test('returns null when the component RENDER entry has no JSX input', () => {
    const app = createEmptyComponent('empty-app', 'EmptyApp');
    app.edges = [];

    const result = generateCodeFromProject(
      { version: 2, rootComponentId: app.id, components: [app] },
      { language: 'typescript', modularStore: false },
    );
    const output = result.files.find((file) => file.filename === 'EmptyApp.tsx')!;

    expect(output.content).toContain('return null;');
  });

  test('migrates a legacy component JSX input to the fixed RENDER entry', () => {
    const app = makeNode('legacy-app', 'component');
    const root = makeNode('legacy-root', 'jsxElement');
    root.data = {
      ...(root.data as JsxElementNodeData),
      tag: 'main',
      textContent: 'Legacy content',
    };
    const project = createStudioProjectFromGraph(
      [app, root],
      [
        {
          id: 'legacy-root-output',
          source: root.id,
          sourceHandle: 'jsx-out',
          target: app.id,
          targetHandle: 'jsx-in',
        },
      ],
      app.id,
    );
    const component = project.components[0];
    const renderEntry = component.nodes.find(
      (node) => node.type === 'componentRender',
    );
    const result = generateCodeFromProject(project, {
      language: 'typescript',
      modularStore: false,
    });
    const output = result.files.find((file) => file.filename === 'App.tsx')!;

    expect(renderEntry).toBeDefined();
    expect(
      component.edges.some(
        (edge) =>
          edge.source === root.id &&
          edge.target === renderEntry?.id &&
          edge.targetHandle === 'jsx-in',
      ),
    ).toBe(true);
    expect(output.content).toContain('<main>Legacy content</main>');
  });

  test('migrates legacy Event Handler-to-JSX bindings to JSX event outputs', () => {
    const app = makeNode('legacy-event-app', 'component');
    const button = makeNode('legacy-event-button', 'jsxElement');
    button.data = {
      ...(button.data as JsxElementNodeData),
      tag: 'button',
      textContent: 'Click',
    };
    const handler = makeNode('legacy-event-handler', 'eventHandler');
    handler.data = {
      ...(handler.data as EventHandlerNodeData),
      handlerName: 'handleClick',
    };
    const project = createStudioProjectFromGraph(
      [app, button, handler],
      [
        {
          id: 'legacy-event-binding',
          source: handler.id,
          sourceHandle: 'bind-out',
          target: button.id,
          targetHandle: 'event-in',
          data: { portKind: 'flow' },
        },
        {
          id: 'legacy-event-render',
          source: button.id,
          sourceHandle: 'jsx-out',
          target: app.id,
          targetHandle: 'jsx-in',
          data: { portKind: 'jsx' },
        },
      ],
      app.id,
    );
    const component = project.components[0];
    const binding = component.edges.find(
      (edge) => edge.id === 'legacy-event-binding',
    );
    const result = generateCodeFromProject(project, {
      language: 'typescript',
      modularStore: false,
    });
    const output = result.files.find((file) => file.filename === 'App.tsx')!;

    expect(binding?.source).toBe(button.id);
    expect(binding?.sourceHandle).toBe('event-out');
    expect(binding?.target).toBe(handler.id);
    expect(binding?.targetHandle).toBe('handler-in');
    expect(output.content).toContain('onClick={handleClick}');
  });

  test('moves legacy RENDER entries right while preserving manually moved ones', () => {
    const app = createEmptyComponent('render-position-app', 'RenderPositionApp');
    const renderEntry = app.nodes.find((node) => node.type === 'componentRender')!;
    const rootMarkup = app.nodes.find((node) => node.type === 'markup')!;
    const legacyRender = {
      ...renderEntry,
      position: { x: 220, y: 48 },
      data: { label: 'Render' },
    };
    const migrated = normalizeStudioProject({
      version: 2,
      rootComponentId: app.id,
      components: [
        { ...app, nodes: app.nodes.map((node) => node.id === renderEntry.id ? legacyRender : node) },
      ],
    });
    const migratedRender = migrated.components[0].nodes.find(
      (node) => node.type === 'componentRender',
    )!;

    expect(migratedRender.position.x).toBeGreaterThan(
      rootMarkup.position.x + (rootMarkup.width ?? 260),
    );

    const manuallyPlaced = {
      ...migratedRender,
      position: { x: 520, y: 180 },
      data: { ...(migratedRender.data as Record<string, unknown>), positionMode: 'manual' },
    };
    const normalizedAgain = normalizeStudioProject({
      ...migrated,
      components: [
        {
          ...migrated.components[0],
          nodes: migrated.components[0].nodes.map((node) =>
            node.id === manuallyPlaced.id ? manuallyPlaced : node,
          ),
        },
      ],
    });
    expect(
      normalizedAgain.components[0].nodes.find(
        (node) => node.type === 'componentRender',
      )!.position,
    ).toEqual({ x: 520, y: 180 });
  });

  test('emits global-scope custom code at module scope without a Flow connection', () => {
    const app = makeNode('app', 'component');
    const code = makeNode('global-code', 'jsCode');
    code.data = {
      ...(code.data as JsCodeNodeData),
      code: 'initializeGlobalService();',
      scope: 'global',
    };

    const result = generateCodeFromGraph([app, code], [], {
      language: 'typescript',
      modularStore: false,
    });
    const appFile = result.files.find((file) => file.filename === 'App.tsx')!;

    expect(appFile.content.indexOf('initializeGlobalService();')).toBeLessThan(
      appFile.content.indexOf('export default function App'),
    );
    expect(
      transform(appFile.content, { transforms: ['typescript', 'jsx', 'imports'] }).code.length,
    ).toBeGreaterThan(0);
  });
});
