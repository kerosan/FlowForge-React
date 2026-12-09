import type {
  JsPrimitiveType,
  EdgeLineStyle,
  PaletteItemMeta,
  PortKind,
  QueueKind,
  StudioNodeData,
  StudioNodeType,
} from '../types/flow';

export const EDGE_LINE_STYLES: EdgeLineStyle[] = [
  'straight',
  'bezier',
  'step',
  'smoothstep',
  'simplebezier',
];

export function isEdgeLineStyle(value: string): value is EdgeLineStyle {
  return EDGE_LINE_STYLES.includes(value as EdgeLineStyle);
}

export const JS_PRIMITIVE_DEFAULTS: Record<JsPrimitiveType, string> = {
  String: "'Hello'",
  Number: '42',
  Boolean: 'true',
  Date: 'new Date()',
  Map: "new Map([['key', 'value']])",
  Set: 'new Set([1, 2, 3])',
  Array: "['a', 'b', 'c']",
  Object: "{ id: 1, name: 'Item' }",
  RegExp: '/^[a-z]+$/i',
  Symbol: "Symbol('id')",
  BigInt: '9007199254740991n',
  null: 'null',
  undefined: 'undefined',
  custom: 'null',
};

export const PORT_COLORS: Record<PortKind, string> = {
  state: '#818cf8', // indigo-400
  flow: '#fbbf24',  // amber-400
  jsx: '#34d399',   // emerald-400
  style: '#fb7185', // rose-400
};

export const PORT_LABELS: Record<PortKind, string> = {
  state: 'Data / State',
  flow: 'Event / Flow',
  jsx: 'JSX Tree',
  style: 'Styles',
};

export const QUEUE_COLORS: Record<QueueKind, string> = {
  main: '#fbbf24',
  microtask: '#22d3ee',
  macrotask: '#a78bfa',
  event: '#fb7185',
};

export const QUEUE_LABELS: Record<QueueKind, string> = {
  main: 'Main queue',
  microtask: 'Microtasks',
  macrotask: 'Macrotasks',
  event: 'Events',
};

export const PALETTE_ITEMS: PaletteItemMeta[] = [
  // Store & State
  {
    type: 'store',
    category: 'state',
    title: 'Store / Reducer',
    subtitle: 'State schema + reducer cases',
    accent: 'indigo',
    badge: 'STORE',
  },
  {
    type: 'action',
    category: 'state',
    title: 'Action / Dispatch',
    subtitle: 'Trigger reducer mutation',
    accent: 'amber',
    badge: 'ACTION',
  },
  // Low-level Hooks
  {
    type: 'useState',
    category: 'hooks',
    title: 'useState',
    subtitle: 'Local reactive state + setter',
    accent: 'sky',
    badge: 'HOOK',
  },
  {
    type: 'useEffect',
    category: 'hooks',
    title: 'useEffect',
    subtitle: 'Side effects & dependencies',
    accent: 'violet',
    badge: 'HOOK',
  },
  {
    type: 'hook',
    category: 'hooks',
    title: 'useMemo / Callback / Ref',
    subtitle: 'Memoized value, fn or ref',
    accent: 'purple',
    badge: 'HOOK',
  },
  {
    type: 'customHook',
    category: 'hooks',
    title: 'Custom Hook (useXxx)',
    subtitle: 'Reusable custom hook + call',
    accent: 'cyan',
    badge: 'CUSTOM',
  },
  // JavaScript values and functions
  {
    type: 'jsVar',
    category: 'js',
    title: 'JS Variable / Primitive',
    subtitle: 'const/let/var, Date, Map, Set...',
    accent: 'yellow',
    badge: 'JS VAR',
  },
  {
    type: 'jsFunction',
    category: 'js',
    title: 'Sync Function / IIFE',
    subtitle: 'Function, arrow function or IIFE with a return value',
    accent: 'lime',
    badge: 'FN',
  },
  {
    type: 'jsAsyncFunction',
    category: 'js',
    title: 'Async Function',
    subtitle: 'async/await; continues through the then flow',
    accent: 'cyan',
    badge: 'ASYNC',
  },
  {
    type: 'jsGenerator',
    category: 'js',
    title: 'Generator / yield',
    subtitle: 'function* or async function*',
    accent: 'teal',
    badge: 'GEN*',
  },
  {
    type: 'jsPromise',
    category: 'js',
    title: 'Promise / async-await',
    subtitle: 'Async chain, try/catch, Promise.all',
    accent: 'cyan',
    badge: 'ASYNC',
  },
  {
    type: 'jsCode',
    category: 'js',
    title: 'JavaScript Code',
    subtitle: 'Run statements; return values flow to a data output',
    accent: 'blue',
    badge: 'CODE',
  },
  // Logic & Branching
  {
    type: 'eventHandler',
    category: 'logic',
    title: 'Event Handler',
    subtitle: 'onClick / onChange / onSubmit',
    accent: 'amber',
    badge: 'EVENT',
  },
  {
    type: 'condition',
    category: 'logic',
    title: 'Branch (If / Ternary)',
    subtitle: 'True / False branching logic',
    accent: 'orange',
    badge: 'BRANCH',
  },
  {
    type: 'switchBlock',
    category: 'logic',
    title: 'Switch / Case',
    subtitle: 'Multi-branch switch (Flow / JSX)',
    accent: 'orange',
    badge: 'SWITCH',
  },
  {
    type: 'listMap',
    category: 'logic',
    title: 'List .map()',
    subtitle: 'Iterate array to JSX items',
    accent: 'teal',
    badge: 'LOOP',
  },
  // UI, Styles & Component
  {
    type: 'componentInstance',
    category: 'ui',
    title: 'New Component',
    subtitle: 'Reusable child component with its own canvas',
    accent: 'emerald',
    badge: 'NEW',
  },
  {
    type: 'markup',
    category: 'ui',
    title: 'Markup Tree',
    subtitle: 'Edit a nested tag tree in one block',
    accent: 'emerald',
    badge: 'MARKUP',
  },
  {
    type: 'jsxElement',
    category: 'ui',
    title: 'JSX Element',
    subtitle: 'Build JSX one tag at a time with connected blocks',
    accent: 'emerald',
    badge: 'JSX',
  },
  {
    type: 'style',
    category: 'ui',
    title: 'Styles Block',
    subtitle: 'Tailwind / Inline / CSS Module',
    accent: 'rose',
    badge: 'STYLE',
  },
];

let uidCounter = 1;
export function nextId(prefix = 'id'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

export function inferPortKindFromHandle(handleId?: string | null): PortKind {
  if (!handleId) return 'state';
  if (handleId.includes('jsx')) return 'jsx';
  if (handleId.includes('style')) return 'style';
  if (
    handleId.includes('flow') ||
    handleId.includes('event') ||
    handleId.includes('action') ||
    handleId.includes('trigger') ||
    handleId.includes('dispatch') ||
    handleId.includes('set-in') ||
    handleId.includes('bind') ||
    handleId.includes('handler') ||
    handleId.includes('case-') ||
    handleId.includes('true-flow') ||
    handleId.includes('false-flow')
  ) {
    return 'flow';
  }
  return 'state';
}

export function createDefaultNodeData(type: StudioNodeType): StudioNodeData {
  switch (type) {
    case 'component':
      return {
        label: 'App',
        name: 'App',
        props: [],
        exportDefault: true,
      };
    case 'componentInstance':
      return {
        label: 'ChildComponent',
        componentId: '',
        props: [],
      };
    case 'store':
      return {
        label: 'appStore',
        storeName: 'appStore',
        fields: [
          { id: nextId('f'), key: 'count', type: 'number', initialValue: '0' },
        ],
        cases: [
          {
            id: nextId('c'),
            actionType: 'INCREMENT',
            payloadType: '',
            updaterCode: 'return { ...state, count: state.count + 1 };',
          },
        ],
      };
    case 'action':
      return {
        label: 'INCREMENT',
        actionType: 'INCREMENT',
        payloadExpr: '',
        reducerEffect: 'return { ...state, count: state.count + 1 };',
      };
    case 'useState':
      return {
        label: 'value',
        varName: 'value',
        setterName: 'setValue',
        valueType: 'string',
        initialValue: "''",
        setterExpression: 'e.target.value',
      };
    case 'useEffect':
      return {
        label: 'Sync Effect',
        deps: '',
        bodyCode: "console.log('Effect triggered');",
        cleanupCode: '',
      };
    case 'hook':
      return {
        label: 'memoizedValue',
        hookKind: 'useMemo',
        varName: 'memoizedValue',
        expression: 'count * 2',
        deps: 'count',
        tsType: 'number',
      };
    case 'customHook':
      return {
        label: 'useToggle',
        hookName: 'useToggle',
        params: 'initialValue = false',
        callArgs: 'false',
        destructureReturn: '[isOpen, toggleOpen]',
        bodyCode:
          'const [value, setValue] = useState(initialValue);\nconst toggle = useCallback(() => setValue((v) => !v), []);',
        returnExpr: '[value, toggle] as const',
        exportHook: true,
        includeCallInComponent: true,
      };
    case 'jsVar':
      return {
        label: 'const dataMap',
        declarationKind: 'const',
        varName: 'dataMap',
        valueType: 'Map',
        rawValue: JS_PRIMITIVE_DEFAULTS.Map,
        scope: 'component',
      };
    case 'jsFunction':
      return {
        label: 'calculate',
        fnKind: 'arrow',
        fnName: 'calculate',
        params: '',
        bodyCode: 'return 42;',
        returnType: '',
        assignResultTo: '',
      };
    case 'jsAsyncFunction':
      return {
        label: 'loadData',
        fnKind: 'async',
        fnName: 'loadData',
        params: '',
        bodyCode: "const response = await fetch('/api/data');\nreturn response.json();",
        returnType: 'Promise<unknown>',
        assignResultTo: '',
      };
    case 'jsGenerator':
      return {
        label: 'idGenerator',
        fnKind: 'generator',
        fnName: 'idGenerator',
        params: 'start = 1',
        bodyCode: 'let id = start;\nwhile (true) {\n  yield id++;\n}',
        returnType: 'Generator<number>',
        assignResultTo: '',
      };
    case 'jsPromise':
      return {
        label: 'fetchItems',
        mode: 'asyncAwait',
        varName: 'result',
        asyncExpr:
          "new Promise((resolve) => setTimeout(() => resolve('Loaded!'), 400))",
        thenCode: 'console.log(result);',
        catchCode: 'console.error(err);',
        finallyCode: '',
      };
    case 'jsCode':
      return {
        label: 'Custom Code',
        code: '',
        scope: 'component',
      };
    case 'renderFlow':
      return {
        label: 'Render Flow',
      };
    case 'componentRender':
      return {
        label: 'Render',
        positionMode: 'auto',
      };
    case 'switchBlock':
      return {
        label: 'switch (status)',
        mode: 'jsx',
        discriminant: 'status',
        cases: [
          { id: nextId('sw'), matchValue: "'loading'" },
          { id: nextId('sw'), matchValue: "'ready'" },
        ],
        includeDefault: true,
      };
    case 'eventHandler':
      return {
        label: 'handleClick',
        handlerName: 'handleClick',
        eventType: 'onClick',
        preventDefault: false,
        customBody: '',
      };
    case 'condition':
      return {
        label: 'Condition',
        mode: 'jsx',
        leftOperand: 'count',
        operator: '>',
        rightOperand: '0',
        customExpr: '',
      };
    case 'listMap':
      return {
        label: 'Map Items',
        arrayExpr: 'items',
        itemVar: 'item',
        indexVar: 'idx',
        keyExpr: 'idx',
      };
    case 'style':
      return {
        label: 'Card Style',
        styleMode: 'tailwind',
        className: 'panelCard',
        display: 'flex',
        flexDirection: 'col',
        alignItems: 'stretch',
        justifyContent: 'start',
        gap: '12px',
        padding: '16px',
        bgColor: '#1e293b',
        textColor: '#f8fafc',
        borderRadius: '12px',
        border: '1px solid #334155',
        fontSize: '14px',
        fontWeight: '500',
        customCss: '',
      };
    case 'jsxElement':
      return {
        label: 'div',
        tag: 'div',
        textContent: '',
        props: [],
      };
    case 'markup':
      return {
        label: 'Markup',
        root: {
          id: nextId('markup'),
          tag: 'div',
          textContent: '',
          textIsExpression: false,
          props: [],
          children: [],
        },
      };
  }
}
