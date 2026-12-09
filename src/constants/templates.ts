import type { StudioEdge, StudioNode } from '../types/flow';
import { applyDagreLayout, decorateEdge } from '../utils/layout';

export interface StudioTemplate {
  id: string;
  name: string;
  description: string;
  nodes: StudioNode[];
  edges: StudioEdge[];
}

function makeEdge(
  id: string,
  source: string,
  sourceHandle: string,
  target: string,
  targetHandle: string,
): StudioEdge {
  return decorateEdge({
    id,
    source,
    sourceHandle,
    target,
    targetHandle,
  });
}

const counterNodesRaw: StudioNode[] = [
  {
    id: 'ev-inc',
    type: 'eventHandler',
    position: { x: 40, y: 60 },
    data: {
      label: 'handleIncrement',
      handlerName: 'handleIncrement',
      eventType: 'onClick',
      preventDefault: false,
      customBody: '',
    },
  },
  {
    id: 'cond-limit',
    type: 'condition',
    position: { x: 340, y: 40 },
    data: {
      label: 'count < 10',
      mode: 'flow',
      leftOperand: 'state.count',
      operator: '<',
      rightOperand: '10',
      customExpr: '',
    },
  },
  {
    id: 'act-inc',
    type: 'action',
    position: { x: 640, y: -20 },
    data: {
      label: 'INCREMENT',
      actionType: 'INCREMENT',
      payloadExpr: '',
      reducerEffect: 'return { ...state, count: state.count + 1 };',
    },
  },
  {
    id: 'act-reset',
    type: 'action',
    position: { x: 640, y: 140 },
    data: {
      label: 'RESET',
      actionType: 'RESET',
      payloadExpr: '',
      reducerEffect: 'return { ...state, count: 0 };',
    },
  },
  {
    id: 'ev-dec',
    type: 'eventHandler',
    position: { x: 340, y: 270 },
    data: {
      label: 'handleDecrement',
      handlerName: 'handleDecrement',
      eventType: 'onClick',
      preventDefault: false,
      customBody: '',
    },
  },
  {
    id: 'act-dec',
    type: 'action',
    position: { x: 640, y: 290 },
    data: {
      label: 'DECREMENT',
      actionType: 'DECREMENT',
      payloadExpr: '',
      reducerEffect: 'return { ...state, count: Math.max(0, state.count - 1) };',
    },
  },
  {
    id: 'store-main',
    type: 'store',
    position: { x: 960, y: 110 },
    data: {
      label: 'counterStore',
      storeName: 'counterStore',
      fields: [{ id: 'f1', key: 'count', type: 'number', initialValue: '0' }],
      cases: [
        {
          id: 'c1',
          actionType: 'INCREMENT',
          payloadType: '',
          updaterCode: 'return { ...state, count: state.count + 1 };',
        },
        {
          id: 'c2',
          actionType: 'DECREMENT',
          payloadType: '',
          updaterCode: 'return { ...state, count: Math.max(0, state.count - 1) };',
        },
        {
          id: 'c3',
          actionType: 'RESET',
          payloadType: '',
          updaterCode: 'return { ...state, count: 0 };',
        },
      ],
    },
  },
  {
    id: 'hook-double',
    type: 'hook',
    position: { x: 1260, y: 80 },
    data: {
      label: 'doubleCount',
      hookKind: 'useMemo',
      varName: 'doubleCount',
      expression: 'state.count * 2',
      deps: 'state.count',
      tsType: 'number',
    },
  },
  {
    id: 'style-card',
    type: 'style',
    position: { x: 1260, y: 660 },
    data: {
      label: 'Card Style',
      styleMode: 'inline',
      className: 'counterCard',
      display: 'flex',
      flexDirection: 'col',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '16px',
      padding: '24px',
      bgColor: '#0f172a',
      textColor: '#f8fafc',
      borderRadius: '16px',
      border: '1px solid #334155',
      fontSize: '15px',
      fontWeight: '500',
      customCss: '',
    },
  },
  {
    id: 'style-btn',
    type: 'style',
    position: { x: 640, y: 620 },
    data: {
      label: 'Primary Button',
      styleMode: 'inline',
      className: 'primaryBtn',
      display: 'inline-flex',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8px',
      padding: '10px 18px',
      bgColor: '#4f46e5',
      textColor: '#ffffff',
      borderRadius: '10px',
      border: 'none',
      fontSize: '14px',
      fontWeight: '600',
      customCss: '',
    },
  },
  {
    id: 'markup-counter',
    type: 'markup',
    position: { x: 1580, y: 430 },
    data: {
      label: 'Counter Card',
      root: {
        id: 'counter-card-root',
        tag: 'div',
        textContent: '',
        textIsExpression: false,
        props: [],
        children: [
          {
            id: 'counter-title',
            tag: 'h2',
            textContent: "'Count: ' + state.count + ' (x2: ' + doubleCount + ')'",
            textIsExpression: true,
            props: [
              {
                id: 'counter-title-style',
                key: 'style',
                value: '{ margin: 0, fontSize: 22 }',
                isExpression: true,
              },
            ],
            children: [],
          },
          {
            id: 'counter-badge-slot',
            tag: 'span',
            textContent: '',
            textIsExpression: false,
            props: [],
            children: [],
          },
          {
            id: 'counter-actions-row',
            tag: 'div',
            textContent: '',
            textIsExpression: false,
            props: [
              {
                id: 'counter-actions-style',
                key: 'style',
                value: "{ display: 'flex', gap: 10 }",
                isExpression: true,
              },
            ],
            children: [],
          },
        ],
      },
    },
  },
  {
    id: 'jsx-badge-true',
    type: 'jsxElement',
    position: { x: 960, y: 390 },
    data: {
      label: 'span (Milestone)',
      tag: 'span',
      textContent: 'Milestone reached (>= 5)!',
      props: [
        {
          id: 'p1',
          key: 'style',
          value: "{ color: '#34d399', fontSize: 13, fontWeight: 600 }",
          isExpression: true,
        },
      ],
    },
  },
  {
    id: 'jsx-badge-false',
    type: 'jsxElement',
    position: { x: 960, y: 520 },
    data: {
      label: 'span (Hint)',
      tag: 'span',
      textContent: 'Click +1 to reach 5 (resets at 10)',
      props: [
        {
          id: 'p1',
          key: 'style',
          value: "{ color: '#94a3b8', fontSize: 13 }",
          isExpression: true,
        },
      ],
    },
  },
  {
    id: 'cond-badge',
    type: 'condition',
    position: { x: 1260, y: 440 },
    data: {
      label: 'count >= 5',
      mode: 'jsx',
      leftOperand: 'state.count',
      operator: '>=',
      rightOperand: '5',
      customExpr: '',
    },
  },
  {
    id: 'jsx-btn-inc',
    type: 'jsxElement',
    position: { x: 960, y: 670 },
    data: {
      label: 'button (+1)',
      tag: 'button',
      textContent: '+1 / Reset',
      props: [
        { id: 'p1', key: 'type', value: 'button', isExpression: false },
      ],
    },
  },
  {
    id: 'jsx-btn-dec',
    type: 'jsxElement',
    position: { x: 960, y: 810 },
    data: {
      label: 'button (-1)',
      tag: 'button',
      textContent: '-1',
      props: [
        { id: 'p1', key: 'type', value: 'button', isExpression: false },
      ],
    },
  },
  {
    id: 'comp-app',
    type: 'component',
    position: { x: 1880, y: 430 },
    data: {
      label: 'App',
      name: 'App',
      props: [],
      exportDefault: true,
    },
  },
];

const counterEdgesRaw: StudioEdge[] = [
  makeEdge('e1', 'ev-inc', 'flow-out', 'cond-limit', 'flow-in'),
  makeEdge('e2', 'cond-limit', 'true-flow', 'act-inc', 'trigger-in'),
  makeEdge('e3', 'cond-limit', 'false-flow', 'act-reset', 'trigger-in'),
  makeEdge('e4', 'act-inc', 'store-out', 'store-main', 'action-in'),
  makeEdge('e5', 'act-reset', 'store-out', 'store-main', 'action-in'),
  makeEdge('e6', 'ev-dec', 'flow-out', 'act-dec', 'trigger-in'),
  makeEdge('e7', 'act-dec', 'store-out', 'store-main', 'action-in'),
  makeEdge('e8', 'store-main', 'state-out', 'hook-double', 'deps-in'),
  makeEdge('e9', 'store-main', 'state-out', 'cond-badge', 'state-in'),
  makeEdge('e10', 'jsx-badge-true', 'jsx-out', 'cond-badge', 'true-jsx-in'),
  makeEdge('e11', 'jsx-badge-false', 'jsx-out', 'cond-badge', 'false-jsx-in'),
  makeEdge('e12', 'jsx-btn-inc', 'event-out', 'ev-inc', 'handler-in'),
  makeEdge('e13', 'jsx-btn-dec', 'event-out', 'ev-dec', 'handler-in'),
  makeEdge('e14', 'style-btn', 'style-out', 'jsx-btn-inc', 'style-in'),
  makeEdge('e15', 'style-btn', 'style-out', 'jsx-btn-dec', 'style-in'),
  makeEdge('e16', 'jsx-btn-inc', 'jsx-out', 'markup-counter', 'children-in-counter-actions-row'),
  makeEdge('e17', 'jsx-btn-dec', 'jsx-out', 'markup-counter', 'children-in-counter-actions-row'),
  makeEdge('e18', 'style-card', 'style-out', 'markup-counter', 'style-in'),
  makeEdge('e20', 'cond-badge', 'jsx-out', 'markup-counter', 'children-in-counter-badge-slot'),
  makeEdge('e22', 'markup-counter', 'jsx-out', 'comp-app', 'jsx-in'),
];

// --- Template 2: Todo List (Hooks + Map + Effect + Branching) ---
const todoNodesRaw: StudioNode[] = [
  {
    id: 't-state-items',
    type: 'useState',
    position: { x: 0, y: 0 },
    data: {
      label: 'items',
      varName: 'items',
      setterName: 'setItems',
      valueType: '{ text: string; done: boolean }[]',
      initialValue:
        "[{ text: 'Design visual flow', done: false }, { text: 'Generate React code', done: false }]",
      setterExpression:
        'prev => [...prev, { text: text.trim(), done: false }]',
    },
  },
  {
    id: 't-state-text',
    type: 'useState',
    position: { x: 0, y: 180 },
    data: {
      label: 'text',
      varName: 'text',
      setterName: 'setText',
      valueType: 'string',
      initialValue: "''",
      setterExpression: 'e.target.value',
    },
  },
  {
    id: 't-effect',
    type: 'useEffect',
    position: { x: 320, y: 0 },
    data: {
      label: 'Log Count',
      deps: 'items',
      bodyCode: "console.log('Todo items count:', items.length);",
      cleanupCode: '',
    },
  },
  {
    id: 't-ev-change',
    type: 'eventHandler',
    position: { x: 320, y: 180 },
    data: {
      label: 'handleChange',
      handlerName: 'handleChange',
      eventType: 'onChange',
      preventDefault: false,
      customBody: '',
    },
  },
  {
    id: 't-ev-add',
    type: 'eventHandler',
    position: { x: 320, y: 340 },
    data: {
      label: 'handleAdd',
      handlerName: 'handleAdd',
      eventType: 'onSubmit',
      preventDefault: true,
      customBody: '',
    },
  },
  {
    id: 't-cond-empty',
    type: 'condition',
    position: { x: 620, y: 340 },
    data: {
      label: 'text.trim() !== ""',
      mode: 'flow',
      leftOperand: 'text.trim()',
      operator: '!==',
      rightOperand: "''",
      customExpr: '',
    },
  },
  {
    id: 't-state-clear',
    type: 'useState',
    position: { x: 920, y: 340 },
    data: {
      label: 'clearInput (setText)',
      varName: 'text',
      setterName: 'setText',
      valueType: 'string',
      initialValue: "''",
      setterExpression: "''",
    },
  },
  {
    id: 't-jsx-input',
    type: 'jsxElement',
    position: { x: 620, y: 140 },
    data: {
      label: 'input',
      tag: 'input',
      textContent: '',
      props: [
        { id: 'p1', key: 'value', value: 'text', isExpression: true },
        { id: 'p2', key: 'placeholder', value: 'New task...', isExpression: false },
        {
          id: 'p3',
          key: 'style',
          value: "{ padding: '8px 12px', borderRadius: 8, border: '1px solid #475569', background: '#1e293b', color: '#f8fafc' }",
          isExpression: true,
        },
      ],
    },
  },
  {
    id: 't-jsx-btn',
    type: 'jsxElement',
    position: { x: 620, y: 240 },
    data: {
      label: 'button (Add)',
      tag: 'button',
      textContent: 'Add Task',
      props: [
        { id: 'p1', key: 'type', value: 'submit', isExpression: false },
        {
          id: 'p2',
          key: 'style',
          value: "{ padding: '8px 14px', borderRadius: 8, background: '#6366f1', color: '#fff', border: 'none', fontWeight: 600 }",
          isExpression: true,
        },
      ],
    },
  },
  {
    id: 't-jsx-form',
    type: 'jsxElement',
    position: { x: 920, y: 180 },
    data: {
      label: 'form',
      tag: 'form',
      textContent: '',
      props: [
        {
          id: 'p1',
          key: 'style',
          value: "{ display: 'flex', gap: 8 }",
          isExpression: true,
        },
      ],
    },
  },
  {
    id: 't-jsx-li',
    type: 'jsxElement',
    position: { x: 320, y: 520 },
    data: {
      label: 'li ({item})',
      tag: 'li',
      textContent: '{item.text}',
      props: [
        {
          id: 'p1',
          key: 'style',
          value: "{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', background: '#1e293b', borderRadius: 6, textDecoration: item.done ? 'line-through' : 'none', opacity: item.done ? 0.6 : 1 }",
          isExpression: true,
        },
      ],
    },
  },
  {
    id: 't-jsx-toggle-done',
    type: 'jsxElement',
    position: { x: 320, y: 620 },
    data: {
      label: 'button (Toggle done)',
      tag: 'button',
      textContent: "{item.done ? 'Undo' : 'Done'}",
      props: [
        {
          id: 'p1',
          key: 'type',
          value: 'button',
          isExpression: false,
        },
        {
          id: 'p2',
          key: 'onClick',
          value:
            '() => setItems(prev => prev.map((todo, i) => i === idx ? { ...todo, done: !todo.done } : todo))',
          isExpression: true,
        },
        {
          id: 'p3',
          key: 'style',
          value:
            "{ marginLeft: 'auto', padding: '4px 8px', borderRadius: 6, background: '#334155', color: '#e2e8f0', border: 'none', cursor: 'pointer' }",
          isExpression: true,
        },
      ],
    },
  },
  {
    id: 't-jsx-delete',
    type: 'jsxElement',
    position: { x: 320, y: 720 },
    data: {
      label: 'button (Delete)',
      tag: 'button',
      textContent: 'Delete',
      props: [
        {
          id: 'p1',
          key: 'type',
          value: 'button',
          isExpression: false,
        },
        {
          id: 'p2',
          key: 'onClick',
          value: '() => setItems(prev => prev.filter((_, i) => i !== idx))',
          isExpression: true,
        },
        {
          id: 'p3',
          key: 'style',
          value:
            "{ padding: '4px 8px', borderRadius: 6, background: '#7f1d1d', color: '#fee2e2', border: 'none', cursor: 'pointer' }",
          isExpression: true,
        },
      ],
    },
  },
  {
    id: 't-map',
    type: 'listMap',
    position: { x: 620, y: 520 },
    data: {
      label: 'items.map',
      arrayExpr: 'items',
      itemVar: 'item',
      indexVar: 'idx',
      keyExpr: 'idx',
    },
  },
  {
    id: 't-jsx-ul',
    type: 'jsxElement',
    position: { x: 920, y: 520 },
    data: {
      label: 'ul',
      tag: 'ul',
      textContent: '',
      props: [
        {
          id: 'p1',
          key: 'style',
          value: "{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6, width: '100%' }",
          isExpression: true,
        },
      ],
    },
  },
  {
    id: 't-jsx-empty',
    type: 'jsxElement',
    position: { x: 920, y: 660 },
    data: {
      label: 'p (Empty)',
      tag: 'p',
      textContent: 'No tasks yet.',
      props: [],
    },
  },
  {
    id: 't-cond-list',
    type: 'condition',
    position: { x: 1220, y: 560 },
    data: {
      label: 'items.length > 0',
      mode: 'jsx',
      leftOperand: 'items.length',
      operator: '>',
      rightOperand: '0',
      customExpr: '',
    },
  },
  {
    id: 't-style-wrap',
    type: 'style',
    position: { x: 1220, y: 320 },
    data: {
      label: 'Container Style',
      styleMode: 'inline',
      className: 'todoWrap',
      display: 'flex',
      flexDirection: 'col',
      alignItems: 'stretch',
      justifyContent: 'start',
      gap: '14px',
      padding: '20px',
      bgColor: '#0f172a',
      textColor: '#f8fafc',
      borderRadius: '14px',
      border: '1px solid #334155',
      fontSize: '14px',
      fontWeight: '400',
      customCss: '',
    },
  },
  {
    id: 't-jsx-root',
    type: 'jsxElement',
    position: { x: 1520, y: 360 },
    data: {
      label: 'div (TodoApp)',
      tag: 'div',
      textContent: '',
      props: [],
    },
  },
  {
    id: 't-comp',
    type: 'component',
    position: { x: 1820, y: 360 },
    data: {
      label: 'TodoApp',
      name: 'TodoApp',
      props: [],
      exportDefault: true,
    },
  },
];

// Notice in Todo we shouldn't duplicate useState `text`, so let's connect `t-cond-empty` -> `t-state-items` directly and keep `text` single!
// Wait: let's refine todoNodesRaw so there is only ONE `useState` for `text` and ONE for `items`:
const todoNodesClean = todoNodesRaw.filter((n) => n.id !== 't-state-clear');

const todoEdgesRaw: StudioEdge[] = [
  makeEdge('te1', 't-state-items', 'value-out', 't-effect', 'deps-in'),
  makeEdge('te2', 't-ev-change', 'flow-out', 't-state-text', 'set-in'),
  makeEdge('te3', 't-jsx-input', 'event-out', 't-ev-change', 'handler-in'),
  makeEdge('te4', 't-ev-add', 'flow-out', 't-cond-empty', 'flow-in'),
  makeEdge('te5', 't-cond-empty', 'true-flow', 't-state-items', 'set-in'),
  makeEdge('te6', 't-jsx-form', 'event-out', 't-ev-add', 'handler-in'),
  makeEdge('te7', 't-jsx-input', 'jsx-out', 't-jsx-form', 'children-in'),
  makeEdge('te8', 't-jsx-btn', 'jsx-out', 't-jsx-form', 'children-in'),
  makeEdge('te9', 't-state-items', 'value-out', 't-map', 'array-in'),
  makeEdge('te10', 't-jsx-li', 'jsx-out', 't-map', 'item-jsx-in'),
  makeEdge('te18', 't-jsx-toggle-done', 'jsx-out', 't-jsx-li', 'children-in'),
  makeEdge('te19', 't-jsx-delete', 'jsx-out', 't-jsx-li', 'children-in'),
  makeEdge('te11', 't-map', 'jsx-out', 't-jsx-ul', 'children-in'),
  makeEdge('te12', 't-jsx-ul', 'jsx-out', 't-cond-list', 'true-jsx-in'),
  makeEdge('te13', 't-jsx-empty', 'jsx-out', 't-cond-list', 'false-jsx-in'),
  makeEdge('te14', 't-style-wrap', 'style-out', 't-jsx-root', 'style-in'),
  makeEdge('te15', 't-jsx-form', 'jsx-out', 't-jsx-root', 'children-in'),
  makeEdge('te16', 't-cond-list', 'jsx-out', 't-jsx-root', 'children-in'),
  makeEdge('te17', 't-jsx-root', 'jsx-out', 't-comp', 'jsx-in'),
];

// --- Template 3: Auth Branching Flow ---
const authNodesRaw: StudioNode[] = [
  {
    id: 'a-state-auth',
    type: 'useState',
    position: { x: 0, y: 0 },
    data: {
      label: 'isLoggedIn',
      varName: 'isLoggedIn',
      setterName: 'setIsLoggedIn',
      valueType: 'boolean',
      initialValue: 'false',
      setterExpression: 'prev => !prev',
    },
  },
  {
    id: 'a-state-user',
    type: 'useState',
    position: { x: 0, y: 180 },
    data: {
      label: 'username',
      varName: 'username',
      setterName: 'setUsername',
      valueType: 'string',
      initialValue: "'Alex'",
      setterExpression: 'e.target.value',
    },
  },
  {
    id: 'a-ev-toggle',
    type: 'eventHandler',
    position: { x: 300, y: 0 },
    data: {
      label: 'toggleAuth',
      handlerName: 'toggleAuth',
      eventType: 'onClick',
      preventDefault: false,
      customBody: '',
    },
  },
  {
    id: 'a-jsx-dash',
    type: 'jsxElement',
    position: { x: 600, y: 120 },
    data: {
      label: 'div (Dashboard)',
      tag: 'div',
      textContent: 'Welcome back, {username}!',
      props: [
        {
          id: 'p1',
          key: 'style',
          value: "{ color: '#34d399', fontWeight: 600, fontSize: 16 }",
          isExpression: true,
        },
      ],
    },
  },
  {
    id: 'a-jsx-guest',
    type: 'jsxElement',
    position: { x: 600, y: 260 },
    data: {
      label: 'div (Guest)',
      tag: 'div',
      textContent: 'Please sign in to continue.',
      props: [
        {
          id: 'p1',
          key: 'style',
          value: "{ color: '#fbbf24', fontSize: 15 }",
          isExpression: true,
        },
      ],
    },
  },
  {
    id: 'a-cond-ui',
    type: 'condition',
    position: { x: 900, y: 180 },
    data: {
      label: 'isLoggedIn ?',
      mode: 'jsx',
      leftOperand: 'isLoggedIn',
      operator: 'truthy',
      rightOperand: '',
      customExpr: '',
    },
  },
  {
    id: 'a-jsx-btn',
    type: 'jsxElement',
    position: { x: 900, y: 360 },
    data: {
      label: 'button (Auth)',
      tag: 'button',
      textContent: "{isLoggedIn ? 'Sign Out' : 'Sign In'}",
      props: [
        {
          id: 'p1',
          key: 'style',
          value: "{ padding: '10px 18px', borderRadius: 8, background: '#6366f1', color: '#fff', border: 'none', fontWeight: 600 }",
          isExpression: true,
        },
      ],
    },
  },
  {
    id: 'a-style-box',
    type: 'style',
    position: { x: 900, y: 500 },
    data: {
      label: 'Panel Style',
      styleMode: 'inline',
      className: 'authBox',
      display: 'flex',
      flexDirection: 'col',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '14px',
      padding: '24px',
      bgColor: '#0f172a',
      textColor: '#f8fafc',
      borderRadius: '14px',
      border: '1px solid #334155',
      fontSize: '14px',
      fontWeight: '500',
      customCss: '',
    },
  },
  {
    id: 'a-jsx-root',
    type: 'jsxElement',
    position: { x: 1200, y: 260 },
    data: {
      label: 'section (AuthCard)',
      tag: 'section',
      textContent: '',
      props: [],
    },
  },
  {
    id: 'a-comp',
    type: 'component',
    position: { x: 1500, y: 260 },
    data: {
      label: 'AuthGate',
      name: 'AuthGate',
      props: [],
      exportDefault: true,
    },
  },
];

const authEdgesRaw: StudioEdge[] = [
  makeEdge('ae1', 'a-ev-toggle', 'flow-out', 'a-state-auth', 'set-in'),
  makeEdge('ae2', 'a-jsx-btn', 'event-out', 'a-ev-toggle', 'handler-in'),
  makeEdge('ae3', 'a-state-auth', 'value-out', 'a-cond-ui', 'state-in'),
  makeEdge('ae4', 'a-jsx-dash', 'jsx-out', 'a-cond-ui', 'true-jsx-in'),
  makeEdge('ae5', 'a-jsx-guest', 'jsx-out', 'a-cond-ui', 'false-jsx-in'),
  makeEdge('ae6', 'a-cond-ui', 'jsx-out', 'a-jsx-root', 'children-in'),
  makeEdge('ae7', 'a-jsx-btn', 'jsx-out', 'a-jsx-root', 'children-in'),
  makeEdge('ae8', 'a-style-box', 'style-out', 'a-jsx-root', 'style-in'),
  makeEdge('ae9', 'a-jsx-root', 'jsx-out', 'a-comp', 'jsx-in'),
];

export const STUDIO_TEMPLATES: StudioTemplate[] = [
  {
    id: 'counter-store',
    name: 'Store + Branching Counter',
    description: 'Store/Reducer, Actions, if/else flow branch, ternary JSX branch, useMemo & Styles',
    nodes: applyDagreLayout(counterNodesRaw, counterEdgesRaw, 'LR'),
    edges: counterEdgesRaw.map((edge) => decorateEdge(edge, counterNodesRaw)),
  },
  {
    id: 'todo-hooks',
    name: 'Todo List (Hooks + Map)',
    description: 'useState, useEffect, List .map(), add, toggle done, delete & conditional rendering',
    nodes: applyDagreLayout(todoNodesClean, todoEdgesRaw, 'LR'),
    edges: todoEdgesRaw.map((edge) => decorateEdge(edge, todoNodesClean)),
  },
  {
    id: 'auth-branch',
    name: 'Auth Toggle (Branching)',
    description: 'useState boolean toggle with conditional Dashboard / Guest UI branches',
    nodes: applyDagreLayout(authNodesRaw, authEdgesRaw, 'LR'),
    edges: authEdgesRaw.map((edge) => decorateEdge(edge, authNodesRaw)),
  },
  {
    id: 'blank',
    name: 'Blank Canvas',
    description: 'Start from an empty React Component node',
    nodes: [
      {
        id: 'blank-comp',
        type: 'component',
        position: { x: 420, y: 200 },
        data: {
          label: 'App',
          name: 'App',
          props: [],
          exportDefault: true,
        },
      },
    ],
    edges: [],
  },
];
