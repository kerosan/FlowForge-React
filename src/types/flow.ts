import type { Edge, Node } from '@xyflow/react';

export type PortKind = 'state' | 'flow' | 'jsx' | 'style';
export type EdgeLineStyle =
  | 'bezier'
  | 'straight'
  | 'step'
  | 'smoothstep'
  | 'simplebezier';
export type QueueKind = 'main' | 'microtask' | 'macrotask' | 'event';
export type QueueKindMode = 'auto' | 'manual';

export type StudioNodeType =
  | 'component'
  | 'componentInstance'
  | 'store'
  | 'action'
  | 'useState'
  | 'useEffect'
  | 'hook'
  | 'customHook'
  | 'jsVar'
  | 'jsFunction'
  | 'jsAsyncFunction'
  | 'jsGenerator'
  | 'jsCode'
  | 'renderFlow'
  | 'componentRender'
  | 'jsPromise'
  | 'eventHandler'
  | 'condition'
  | 'switchBlock'
  | 'listMap'
  | 'style'
  | 'jsxElement'
  | 'markup';

export interface PropField {
  id: string;
  name: string;
  type: string;
  defaultValue: string;
}

export interface StoreField {
  id: string;
  key: string;
  type: string;
  initialValue: string;
}

export interface ReducerCase {
  id: string;
  actionType: string;
  payloadType: string;
  updaterCode: string;
}

export interface JsxPropItem {
  id: string;
  key: string;
  value: string;
  isExpression: boolean;
}

export interface ComponentNodeData extends Record<string, unknown> {
  label: string;
  name: string;
  props: PropField[];
  exportDefault: boolean;
  scopeWidth?: number;
  scopeHeight?: number;
}

export interface ComponentInstanceProp extends PropField {
  expression: string;
}

export interface ComponentInstanceNodeData extends Record<string, unknown> {
  label: string;
  componentId: string;
  props: ComponentInstanceProp[];
  componentName?: string;
  componentExportDefault?: boolean;
}

export interface ComponentDefinition extends Record<string, unknown> {
  id: string;
  name: string;
  props: PropField[];
  exportDefault: boolean;
  nodes: StudioNode[];
  edges: StudioEdge[];
}

export interface StudioProject extends Record<string, unknown> {
  version: 2;
  rootComponentId: string;
  components: ComponentDefinition[];
}

export interface StoreNodeData extends Record<string, unknown> {
  label: string;
  storeName: string;
  fields: StoreField[];
  cases: ReducerCase[];
}

export interface ActionNodeData extends Record<string, unknown> {
  label: string;
  actionType: string;
  payloadExpr: string;
  reducerEffect: string;
}

export interface UseStateNodeData extends Record<string, unknown> {
  label: string;
  varName: string;
  setterName: string;
  valueType: string;
  initialValue: string;
  setterExpression: string;
}

export interface UseEffectNodeData extends Record<string, unknown> {
  label: string;
  deps: string;
  bodyCode: string;
  cleanupCode: string;
}

export interface HookNodeData extends Record<string, unknown> {
  label: string;
  hookKind: 'useMemo' | 'useCallback' | 'useRef';
  varName: string;
  expression: string;
  deps: string;
  tsType: string;
}

export interface CustomHookNodeData extends Record<string, unknown> {
  label: string;
  hookName: string;
  params: string;
  callArgs: string;
  destructureReturn: string;
  bodyCode: string;
  returnExpr: string;
  exportHook: boolean;
  includeCallInComponent: boolean;
}

export type JsPrimitiveType =
  | 'String'
  | 'Number'
  | 'Boolean'
  | 'Date'
  | 'Map'
  | 'Set'
  | 'Array'
  | 'Object'
  | 'RegExp'
  | 'Symbol'
  | 'BigInt'
  | 'null'
  | 'undefined'
  | 'custom';

export interface JsVarNodeData extends Record<string, unknown> {
  label: string;
  declarationKind: 'const' | 'let' | 'var';
  varName: string;
  valueType: JsPrimitiveType;
  rawValue: string;
  scope: 'component' | 'module';
}

export interface JsFunctionNodeData extends Record<string, unknown> {
  label: string;
  fnKind: 'arrow' | 'function' | 'iife' | 'async' | 'generator' | 'asyncGenerator';
  fnName: string;
  params: string;
  bodyCode: string;
  returnType: string;
  assignResultTo: string;
}

export interface JsCodeNodeData extends Record<string, unknown> {
  label: string;
  code: string;
  scope: 'component' | 'global';
}

export interface RenderFlowNodeData extends Record<string, unknown> {
  label: string;
}

export interface ComponentRenderNodeData extends Record<string, unknown> {
  label: string;
  positionMode?: 'auto' | 'manual';
}

export interface MarkupElement {
  id: string;
  tag: string;
  textContent: string;
  textIsExpression: boolean;
  props: JsxPropItem[];
  children: MarkupElement[];
}

export interface MarkupNodeData extends Record<string, unknown> {
  label: string;
  root: MarkupElement;
}

export interface JsPromiseNodeData extends Record<string, unknown> {
  label: string;
  mode: 'asyncAwait' | 'promiseChain' | 'promiseAll';
  varName: string;
  asyncExpr: string;
  thenCode: string;
  catchCode: string;
  finallyCode: string;
}

export interface SwitchCaseItem {
  id: string;
  matchValue: string;
}

export interface SwitchNodeData extends Record<string, unknown> {
  label: string;
  mode: 'flow' | 'jsx';
  discriminant: string;
  cases: SwitchCaseItem[];
  includeDefault: boolean;
}

export interface EventHandlerNodeData extends Record<string, unknown> {
  label: string;
  handlerName: string;
  eventType: 'onClick' | 'onChange' | 'onSubmit' | 'onKeyDown' | 'custom';
  preventDefault: boolean;
  customBody: string;
}

export interface ConditionNodeData extends Record<string, unknown> {
  label: string;
  mode: 'jsx' | 'flow';
  leftOperand: string;
  operator: '===' | '!==' | '>' | '>=' | '<' | '<=' | 'truthy' | 'falsy' | 'custom';
  rightOperand: string;
  customExpr: string;
}

export interface ListMapNodeData extends Record<string, unknown> {
  label: string;
  arrayExpr: string;
  itemVar: string;
  indexVar: string;
  keyExpr: string;
}

export interface StyleNodeData extends Record<string, unknown> {
  label: string;
  styleMode: 'tailwind' | 'inline' | 'cssModule';
  className: string;
  display: 'block' | 'flex' | 'grid' | 'inline-flex';
  flexDirection: 'row' | 'col';
  alignItems: 'stretch' | 'center' | 'start' | 'end';
  justifyContent: 'start' | 'center' | 'between' | 'end';
  gap: string;
  padding: string;
  bgColor: string;
  textColor: string;
  borderRadius: string;
  border: string;
  fontSize: string;
  fontWeight: '400' | '500' | '600' | '700';
  customCss: string;
}

export interface JsxElementNodeData extends Record<string, unknown> {
  label: string;
  tag: string;
  textContent: string;
  props: JsxPropItem[];
}

export type StudioNodeData =
  | ComponentNodeData
  | ComponentInstanceNodeData
  | StoreNodeData
  | ActionNodeData
  | UseStateNodeData
  | UseEffectNodeData
  | HookNodeData
  | CustomHookNodeData
  | JsVarNodeData
  | JsFunctionNodeData
  | JsCodeNodeData
  | RenderFlowNodeData
  | ComponentRenderNodeData
  | MarkupNodeData
  | JsPromiseNodeData
  | EventHandlerNodeData
  | ConditionNodeData
  | SwitchNodeData
  | ListMapNodeData
  | StyleNodeData
  | JsxElementNodeData;

export type StudioNode = Node<StudioNodeData, StudioNodeType>;
export type StudioEdge = Edge<{
  portKind?: PortKind;
  label?: string;
  queueKind?: QueueKind;
  queueKindMode?: QueueKindMode;
}>;

export interface CodegenOptions {
  language: 'typescript' | 'javascript';
  modularStore: boolean;
}

export interface GeneratedFile {
  filename: string;
  language: 'tsx' | 'ts' | 'css' | 'jsx' | 'js';
  content: string;
}

export interface CodegenResult {
  files: GeneratedFile[];
  warnings: string[];
}

export interface PaletteItemMeta {
  type: StudioNodeType;
  category: 'state' | 'hooks' | 'js' | 'logic' | 'ui';
  title: string;
  subtitle: string;
  accent: string;
  badge: string;
}
