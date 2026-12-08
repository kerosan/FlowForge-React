import type {
  PaletteItemMeta,
  PortKind,
  StudioNodeData,
  StudioNodeType,
} from '../types/flow';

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
    type: 'listMap',
    category: 'logic',
    title: 'List .map()',
    subtitle: 'Iterate array to JSX items',
    accent: 'teal',
    badge: 'LOOP',
  },
  // UI, Styles & Component
  {
    type: 'component',
    category: 'ui',
    title: 'React Component',
    subtitle: 'Root component + props',
    accent: 'emerald',
    badge: 'COMP',
  },
  {
    type: 'jsxElement',
    category: 'ui',
    title: 'JSX Element',
    subtitle: 'div, button, input, h1, etc.',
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
  }
}
