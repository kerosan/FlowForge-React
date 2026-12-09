import React, { useEffect } from 'react';
import {
  Handle,
  NodeResizeControl,
  Position,
  useReactFlow,
  useUpdateNodeInternals,
  type NodeProps,
} from '@xyflow/react';
import {
  Box,
  Braces,
  Clock,
  Code2,
  Cpu,
  Database,
  FileCode2,
  FunctionSquare,
  GitBranch,
  GitFork,
  Layers,
  Palette,
  Repeat,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { BaseNodeCard, type HandleDef } from './BaseNodeCard';
import { hasReturnStatement } from '../../utils/javascript';
import type {
  ActionNodeData,
  ComponentInstanceNodeData,
  ComponentNodeData,
  ConditionNodeData,
  CustomHookNodeData,
  EventHandlerNodeData,
  HookNodeData,
  JsCodeNodeData,
  JsFunctionNodeData,
  JsPromiseNodeData,
  JsVarNodeData,
  MarkupNodeData,
  JsxElementNodeData,
  ListMapNodeData,
  StoreNodeData,
  StyleNodeData,
  StudioEdge,
  StudioNode,
  SwitchNodeData,
  UseEffectNodeData,
  UseStateNodeData,
} from '../../types/flow';

export const ComponentNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as ComponentNodeData;
  const updateInternals = useUpdateNodeInternals();
  const { getNodes, updateNodeData } = useReactFlow<StudioNode, StudioEdge>();
  const scopeWidth = d.scopeWidth ?? 900;
  const scopeHeight = d.scopeHeight ?? 600;
  const children = getNodes().filter((node) => node.parentId === id);
  const minWidth = Math.max(
    720,
    ...children.map((node) => node.position.x + (node.width ?? 260) + 32),
  );
  const minHeight = Math.max(
    480,
    ...children.map((node) => node.position.y + (node.height ?? 180) + 32),
  );

  useEffect(() => {
    updateInternals(id);
  }, [id, scopeWidth, scopeHeight, updateInternals]);

  return (
    <BaseNodeCard
      selected={selected}
      scopeSize={{ width: scopeWidth, height: scopeHeight }}
      title={d.name || 'Component'}
      badge="COMP"
      accentColor="#34d399"
      icon={<Box className="h-3.5 w-3.5" />}
      inputs={[
        { id: 'hooks-in', label: 'hooks / store', kind: 'state' },
        { id: 'jsx-in', label: 'root JSX', kind: 'jsx' },
      ]}
      outputs={[]}
      resizeControl={
        selected ? (
          <NodeResizeControl
            position="bottom-right"
            minWidth={minWidth}
            minHeight={minHeight}
            color="#34d399"
            className="!flex !cursor-nwse-resize !items-center !justify-center !rounded-md !border !border-emerald-400/70 !bg-slate-950/90 !shadow-md"
            style={{ width: 22, height: 22 }}
            onResize={(_, size) =>
              updateNodeData(id, {
                scopeWidth: Math.round(size.width),
                scopeHeight: Math.round(size.height),
              })
            }
          >
            <svg
              aria-hidden="true"
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
            >
              <path
                d="M3 9 9 3M6 9h3V6"
                stroke="#a7f3d0"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </NodeResizeControl>
        ) : null
      }
    >
      <div className="flex flex-wrap items-center gap-1">
        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
          {d.exportDefault ? 'export default' : 'export'}
        </span>
        <span className="text-slate-400">
          {d.props.length} {d.props.length === 1 ? 'prop' : 'props'}
        </span>
      </div>
    </BaseNodeCard>
  );
};

export const ComponentInstanceNode: React.FC<NodeProps> = ({ data, selected }) => {
  const d = data as ComponentInstanceNodeData;
  return (
    <BaseNodeCard
      selected={selected}
      title={d.label || 'Component'}
      badge="COMPONENT"
      accentColor="#34d399"
      icon={<Box className="h-3.5 w-3.5" />}
      inputs={[
        ...d.props
          .filter((prop) => !['children', 'key', 'ref'].includes(prop.name))
          .map((prop) => ({
            id: `prop-${prop.id}`,
            label: prop.name,
            kind: 'state' as const,
          })),
        { id: 'props-in', label: 'props object', kind: 'state' },
        { id: 'children-in', label: 'children', kind: 'jsx' },
        { id: 'key-in', label: 'key', kind: 'state' },
        { id: 'ref-in', label: 'ref', kind: 'state' },
      ]}
      outputs={[{ id: 'jsx-out', label: 'rendered JSX', kind: 'jsx' }]}
    />
  );
};

export const StoreNode: React.FC<NodeProps> = ({ data, selected }) => {
  const d = data as StoreNodeData;
  return (
    <BaseNodeCard
      selected={selected}
      title={d.storeName || 'store'}
      badge="STORE"
      accentColor="#818cf8"
      icon={<Database className="h-3.5 w-3.5" />}
      inputs={[{ id: 'action-in', label: 'actions', kind: 'flow' }]}
      outputs={[
        { id: 'state-out', label: 'state', kind: 'state' },
        { id: 'dispatch-out', label: 'dispatch', kind: 'flow' },
      ]}
    >
      <div className="space-y-1">
        <div className="flex flex-wrap gap-1">
          {d.fields.slice(0, 3).map((f) => (
            <span
              key={f.id}
              className="rounded bg-indigo-950/60 px-1.5 py-0.5 font-mono text-[10px] text-indigo-300 border border-indigo-500/20"
            >
              {f.key}: {f.initialValue}
            </span>
          ))}
          {d.fields.length > 3 && (
            <span className="text-[10px] text-slate-400">+{d.fields.length - 3}</span>
          )}
        </div>
        <div className="text-[10px] text-slate-400">
          {d.cases.length} reducer {d.cases.length === 1 ? 'case' : 'cases'}
        </div>
      </div>
    </BaseNodeCard>
  );
};

export const ActionNode: React.FC<NodeProps> = ({ data, selected }) => {
  const d = data as ActionNodeData;
  return (
    <BaseNodeCard
      selected={selected}
      title={d.actionType || 'ACTION'}
      badge="ACTION"
      accentColor="#fbbf24"
      icon={<Zap className="h-3.5 w-3.5" />}
      inputs={[{ id: 'trigger-in', label: 'trigger', kind: 'flow' }]}
      outputs={[
        { id: 'store-out', label: 'to store', kind: 'flow' },
        { id: 'next-out', label: 'then ->', kind: 'flow' },
      ]}
    >
      <div className="truncate font-mono text-[10px] text-amber-200/90">
        {d.payloadExpr ? `payload: ${d.payloadExpr}` : d.reducerEffect || 'dispatch action'}
      </div>
    </BaseNodeCard>
  );
};

export const UseStateNode: React.FC<NodeProps> = ({ data, selected }) => {
  const d = data as UseStateNodeData;
  return (
    <BaseNodeCard
      selected={selected}
      title={`useState(${d.varName || 'state'})`}
      badge="HOOK"
      accentColor="#38bdf8"
      icon={<Braces className="h-3.5 w-3.5" />}
      inputs={[
        { id: 'value-in', label: 'value', kind: 'state' },
        { id: 'set-in', label: 'trigger set', kind: 'flow' },
      ]}
      outputs={[{ id: 'value-out', label: d.varName || 'value', kind: 'state' }]}
    >
      <div className="space-y-0.5 font-mono text-[10px]">
        <div className="truncate text-sky-300">
          [{d.varName}, {d.setterName}]
        </div>
        <div className="truncate text-slate-400">
          init: {d.initialValue}
        </div>
      </div>
    </BaseNodeCard>
  );
};

export const UseEffectNode: React.FC<NodeProps> = ({ data, selected }) => {
  const d = data as UseEffectNodeData;
  return (
    <BaseNodeCard
      selected={selected}
      title={d.label || 'useEffect'}
      badge="EFFECT"
      accentColor="#a78bfa"
      icon={<Sparkles className="h-3.5 w-3.5" />}
      inputs={[{ id: 'deps-in', label: 'deps []', kind: 'state' }]}
      outputs={[{ id: 'flow-out', label: 'run flow', kind: 'flow' }]}
    >
      <div className="truncate font-mono text-[10px] text-violet-300">
        {d.bodyCode || '// effect body'}
      </div>
    </BaseNodeCard>
  );
};

export const HookNode: React.FC<NodeProps> = ({ data, selected }) => {
  const d = data as HookNodeData;
  return (
    <BaseNodeCard
      selected={selected}
      title={`${d.hookKind}(${d.varName})`}
      badge={d.hookKind.replace('use', '').toUpperCase()}
      accentColor="#c084fc"
      icon={<Cpu className="h-3.5 w-3.5" />}
      inputs={[{ id: 'deps-in', label: 'deps []', kind: 'state' }]}
      outputs={[{ id: 'value-out', label: d.varName || 'ref/val', kind: 'state' }]}
    >
      <div className="truncate font-mono text-[10px] text-purple-200">
        {d.expression}
      </div>
    </BaseNodeCard>
  );
};

export const EventHandlerNode: React.FC<NodeProps> = ({ data, selected }) => {
  const d = data as EventHandlerNodeData;
  return (
    <BaseNodeCard
      selected={selected}
      title={d.handlerName || 'handleEvent'}
      badge={d.eventType}
      accentColor="#f59e0b"
      icon={<Zap className="h-3.5 w-3.5" />}
      inputs={[{ id: 'handler-in', label: 'handler', kind: 'flow' }]}
      outputs={[
        { id: 'flow-out', label: 'execute ->', kind: 'flow' },
      ]}
    >
      <div className="flex items-center gap-1.5 text-[10px] text-amber-200/80">
        <span>{d.eventType}</span>
        {d.preventDefault && (
          <span className="rounded bg-amber-950/80 px-1 py-0.5 font-mono text-[9px] text-amber-300">
            preventDefault
          </span>
        )}
      </div>
    </BaseNodeCard>
  );
};

export const ConditionNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as ConditionNodeData;
  const updateInternals = useUpdateNodeInternals();

  useEffect(() => {
    updateInternals(id);
  }, [id, d.mode, updateInternals]);

  const exprPreview =
    d.operator === 'custom'
      ? d.customExpr || 'custom'
      : d.operator === 'truthy'
        ? `Boolean(${d.leftOperand || '?'})`
        : d.operator === 'falsy'
          ? `!${d.leftOperand || '?'}`
          : `${d.leftOperand || '?'} ${d.operator} ${d.rightOperand}`;

  const inputs: HandleDef[] =
    d.mode === 'jsx'
      ? [
          { id: 'state-in', label: 'cond data', kind: 'state' },
          { id: 'true-jsx-in', label: 'if true JSX', kind: 'jsx' },
          { id: 'false-jsx-in', label: 'if false JSX', kind: 'jsx' },
        ]
      : [
          { id: 'state-in', label: 'cond data', kind: 'state' },
          { id: 'flow-in', label: 'trigger', kind: 'flow' },
        ];

  const outputs: HandleDef[] =
    d.mode === 'jsx'
      ? [{ id: 'jsx-out', label: 'branch JSX', kind: 'jsx' }]
      : [
          { id: 'true-flow', label: 'true ->', kind: 'flow' },
          { id: 'false-flow', label: 'false ->', kind: 'flow' },
        ];

  return (
    <BaseNodeCard
      selected={selected}
      title={d.label || 'Branch'}
      badge={d.mode === 'jsx' ? 'TERNARY' : 'IF / ELSE'}
      accentColor="#fb923c"
      icon={<GitBranch className="h-3.5 w-3.5" />}
      inputs={inputs}
      outputs={outputs}
    >
      <div className="truncate font-mono text-[10px] text-orange-200">
        {exprPreview}
      </div>
    </BaseNodeCard>
  );
};

export const ListMapNode: React.FC<NodeProps> = ({ data, selected }) => {
  const d = data as ListMapNodeData;
  return (
    <BaseNodeCard
      selected={selected}
      title={`${d.arrayExpr || 'items'}.map()`}
      badge="MAP"
      accentColor="#2dd4bf"
      icon={<Repeat className="h-3.5 w-3.5" />}
      inputs={[
        { id: 'array-in', label: 'array', kind: 'state' },
        { id: 'item-jsx-in', label: 'item JSX', kind: 'jsx' },
      ]}
      outputs={[
        { id: 'item-out', label: d.itemVar || 'item', kind: 'state' },
        { id: 'jsx-out', label: 'mapped JSX', kind: 'jsx' },
      ]}
    >
      <div className="font-mono text-[10px] text-teal-200">
        ({d.itemVar}, {d.indexVar || '_'}) =&gt; key={'{' + d.keyExpr + '}'}
      </div>
    </BaseNodeCard>
  );
};

export const StyleNode: React.FC<NodeProps> = ({ data, selected }) => {
  const d = data as StyleNodeData;
  return (
    <BaseNodeCard
      selected={selected}
      title={d.label || 'Styles'}
      badge={d.styleMode.toUpperCase()}
      accentColor="#fb7185"
      icon={<Palette className="h-3.5 w-3.5" />}
      outputs={[{ id: 'style-out', label: 'apply style', kind: 'style' }]}
    >
      <div className="flex items-center gap-2">
        <span
          className="inline-block h-4 w-4 shrink-0 rounded border border-slate-600"
          style={{ backgroundColor: d.bgColor || 'transparent' }}
        />
        <span className="truncate text-[10px] text-rose-200">
          {d.display} • p:{d.padding || '0'} • r:{d.borderRadius || '0'}
        </span>
      </div>
    </BaseNodeCard>
  );
};

export const JsxElementNode: React.FC<NodeProps> = ({ data, selected }) => {
  const d = data as JsxElementNodeData;
  return (
    <BaseNodeCard
      selected={selected}
      title={d.label || `<${d.tag}>`}
      badge={`<${d.tag}>`}
      accentColor="#10b981"
      icon={<Code2 className="h-3.5 w-3.5" />}
      inputs={[
        { id: 'props-in', label: 'props object', kind: 'state' },
        { id: 'style-in', label: 'style', kind: 'style' },
        { id: 'children-in', label: 'children', kind: 'jsx' },
        { id: 'key-in', label: 'key', kind: 'state' },
        { id: 'ref-in', label: 'ref', kind: 'state' },
      ]}
      outputs={[
        { id: 'event-out', label: 'event', kind: 'flow' },
        { id: 'jsx-out', label: 'JSX out', kind: 'jsx' },
      ]}
    >
      <div className="space-y-0.5">
        {d.textContent && (
          <div className="truncate font-mono text-[10px] text-emerald-200">
            "{d.textContent}"
          </div>
        )}
        {d.props.length > 0 && (
          <div className="flex items-center gap-1 text-[10px] text-slate-400">
            <Layers className="h-3 w-3" />
            <span>
              {d.props.length} {d.props.length === 1 ? 'attr' : 'attrs'}
            </span>
          </div>
        )}
        {!d.textContent && d.props.length === 0 && (
          <div className="text-[10px] text-slate-500">Container / Element</div>
        )}
      </div>
    </BaseNodeCard>
  );
};

export const CustomHookNode: React.FC<NodeProps> = ({ data, selected }) => {
  const d = data as CustomHookNodeData;
  return (
    <BaseNodeCard
      selected={selected}
      title={`${d.hookName || 'useCustom'}(${d.params ? '...' : ''})`}
      badge="CUSTOM HOOK"
      accentColor="#22d3ee"
      icon={<Wrench className="h-3.5 w-3.5" />}
      inputs={[{ id: 'deps-in', label: 'inputs', kind: 'state' }]}
      outputs={[
        { id: 'return-out', label: d.destructureReturn || 'result', kind: 'state' },
        { id: 'action-out', label: 'callback ->', kind: 'flow' },
      ]}
    >
      <div className="space-y-0.5 font-mono text-[10px]">
        <div className="truncate text-cyan-300">
          {d.includeCallInComponent ? `const ${d.destructureReturn} = ${d.hookName}(${d.callArgs})` : 'definition only'}
        </div>
        <div className="truncate text-slate-400">return {d.returnExpr}</div>
      </div>
    </BaseNodeCard>
  );
};

export const JsVarNode: React.FC<NodeProps> = ({ data, selected }) => {
  const d = data as JsVarNodeData;
  return (
    <BaseNodeCard
      selected={selected}
      title={`${d.declarationKind} ${d.varName || 'val'}`}
      badge={d.valueType.toUpperCase()}
      accentColor="#facc15"
      icon={<FileCode2 className="h-3.5 w-3.5" />}
      inputs={[{ id: 'init-in', label: 'init expr', kind: 'state' }]}
      outputs={[{ id: 'value-out', label: d.varName || 'value', kind: 'state' }]}
    >
      <div className="space-y-0.5 font-mono text-[10px]">
        <div className="truncate text-yellow-200">= {d.rawValue}</div>
        <div className="text-[9px] text-slate-400">scope: {d.scope}</div>
      </div>
    </BaseNodeCard>
  );
};

export const JsFunctionNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as JsFunctionNodeData;
  const updateInternals = useUpdateNodeInternals();
  const hasThenableReturn =
    d.fnKind === 'async' || /\b(?:Promise|PromiseLike|Thenable)\b/.test(d.returnType);
  useEffect(() => {
    updateInternals(id);
  }, [d.fnKind, d.returnType, id, updateInternals]);

  const badgeMap: Record<JsFunctionNodeData['fnKind'], string> = {
    arrow: 'ARROW =>',
    function: 'FN',
    iife: 'IIFE ()',
    async: 'ASYNC',
    generator: 'GEN *',
    asyncGenerator: 'ASYNC *',
  };
  return (
    <BaseNodeCard
      selected={selected}
      title={
        d.fnKind === 'iife'
          ? d.assignResultTo
            ? `${d.assignResultTo} = (() => ...)()`
            : '(() => ...)()'
          : `${d.fnKind.includes('generator') || d.fnKind === 'generator' ? 'function* ' : ''}${d.fnName || 'fn'}(${d.params})`
      }
      badge={badgeMap[d.fnKind]}
      accentColor="#a3e635"
      icon={<FunctionSquare className="h-3.5 w-3.5" />}
      inputs={[
        { id: 'arg-in', label: 'arg', kind: 'state' },
        { id: 'trigger-in', label: 'call', kind: 'flow' },
      ]}
      outputs={[
        ...(!hasThenableReturn
          ? [{ id: 'result-out', label: 'return', kind: 'state' as const }]
          : []),
        { id: 'flow-out', label: 'then ->', kind: 'flow' },
      ]}
    >
      <div className="truncate font-mono text-[10px] text-lime-200">
        {d.bodyCode.split('\n')[0] || '// function body'}
      </div>
    </BaseNodeCard>
  );
};

export const JsCodeNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as JsCodeNodeData;
  const updateInternals = useUpdateNodeInternals();
  const statements = d.code.split('\n').filter((line) => line.trim());
  const hasReturn = d.scope !== 'global' && hasReturnStatement(d.code);
  useEffect(() => {
    updateInternals(id);
  }, [d.code, d.scope, id, updateInternals]);

  return (
    <BaseNodeCard
      selected={selected}
      title={d.label || 'Custom Code'}
      badge="CODE"
      accentColor="#60a5fa"
      icon={<Code2 className="h-3.5 w-3.5" />}
      inputs={
        d.scope !== 'global' ? [{ id: 'trigger-in', label: 'run', kind: 'flow' }] : []
      }
      outputs={
        d.scope !== 'global'
          ? [
              ...(hasReturn
                ? [{ id: 'result-out', label: 'return', kind: 'state' as const }]
                : []),
              { id: 'flow-out', label: 'next ->', kind: 'flow' as const },
            ]
          : []
      }
    >
      <div className="truncate font-mono text-[10px] text-blue-200">
        {statements[0] || '// add JavaScript statements'}
      </div>
      {statements.length > 1 && (
        <div className="text-[9px] text-slate-400">+{statements.length - 1} more lines</div>
      )}
      <div className="text-[9px] text-slate-400">scope: {d.scope ?? 'component'}</div>
    </BaseNodeCard>
  );
};

export const RenderFlowNode: React.FC<NodeProps> = ({ selected }) => {
  return (
    <div
      aria-label="Component render start"
      className={`relative min-w-[120px] rounded-xl border shadow-xl backdrop-blur transition-all ${
        selected
          ? 'border-indigo-400 ring-2 ring-indigo-500/35 shadow-indigo-950/60'
          : 'border-slate-700/80 hover:border-slate-500/80'
      }`}
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.95)' }}
    >
      <div
        className="relative flex items-center justify-between gap-2 rounded-xl px-3 py-2"
        style={{
          background: 'linear-gradient(90deg, #fbbf2422 0%, rgba(15,23,42,0.4) 100%)',
        }}
      >
        <Zap className="h-3.5 w-3.5 shrink-0 text-amber-400" />
        <span className="shrink-0 rounded border border-amber-400/25 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-amber-400 uppercase">
          START
        </span>
        <Handle
          type="source"
          position={Position.Right}
          id="flow-out"
          style={{ background: '#fbbf24', right: -6, top: '50%' }}
        />
      </div>
    </div>
  );
};

export const ComponentRenderNode: React.FC<NodeProps> = ({ selected }) => (
  <div
    aria-label="Component render output"
    className={`relative min-w-[112px] rounded-xl border shadow-xl backdrop-blur transition-all ${
      selected
        ? 'border-emerald-400 ring-2 ring-emerald-500/35 shadow-emerald-950/60'
        : 'border-slate-700/80 hover:border-slate-500/80'
    }`}
    style={{ backgroundColor: 'rgba(15, 23, 42, 0.95)' }}
  >
    <Handle
      type="target"
      position={Position.Left}
      id="jsx-in"
      style={{ background: '#34d399', left: -6, top: '50%' }}
    />
    <div
      className="flex items-center justify-between gap-2 rounded-xl px-3 py-2"
      style={{
        background: 'linear-gradient(90deg, #34d39922 0%, rgba(15,23,42,0.4) 100%)',
      }}
    >
      <Code2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
      <span className="shrink-0 rounded border border-emerald-400/25 bg-emerald-400/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-emerald-400 uppercase">
        RENDER
      </span>
    </div>
  </div>
);

export const MarkupNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as MarkupNodeData;
  const updateInternals = useUpdateNodeInternals();
  const elements: MarkupNodeData['root'][] = [];
  const collectElements = (element: MarkupNodeData['root']) => {
    elements.push(element);
    element.children.forEach(collectElements);
  };
  collectElements(d.root);
  const handleSignature = elements.map((element) => `${element.id}:${element.tag}`).join('|');
  useEffect(() => {
    updateInternals(id);
  }, [handleSignature, id, updateInternals]);
  const root = d.root;

  return (
    <BaseNodeCard
      selected={selected}
      title={d.label || 'Markup'}
      badge="MARKUP"
      accentColor="#34d399"
      icon={<Code2 className="h-3.5 w-3.5" />}
      inputs={[
        { id: 'props-in', label: 'props', kind: 'state' },
        { id: 'key-in', label: 'key', kind: 'state' },
        { id: 'ref-in', label: 'ref', kind: 'state' },
        { id: 'style-in', label: 'style', kind: 'style' },
        { id: 'children-in', label: 'children', kind: 'jsx' },
        ...elements.map((element) => ({
          id: `children-in-${element.id}`,
          label: `<${element.tag || 'div'}> children`,
          kind: 'jsx' as const,
        })),
      ]}
      outputs={[{ id: 'jsx-out', label: 'JSX', kind: 'jsx' }]}
    >
      <div className="truncate font-mono text-[10px] text-emerald-200">
        &lt;{root.tag || 'div'}&gt;
      </div>
      <div className="text-[9px] text-slate-400">
        {elements.length} {elements.length === 1 ? 'element' : 'elements'}
      </div>
    </BaseNodeCard>
  );
};

export const JsPromiseNode: React.FC<NodeProps> = ({ data, selected }) => {
  const d = data as JsPromiseNodeData;
  return (
    <BaseNodeCard
      selected={selected}
      title={d.label || 'Promise / Async'}
      badge={
        d.mode === 'asyncAwait'
          ? 'ASYNC/AWAIT'
          : d.mode === 'promiseAll'
            ? 'PROMISE.ALL'
            : '.THEN()'
      }
      accentColor="#22d3ee"
      icon={<Clock className="h-3.5 w-3.5" />}
      inputs={[
        { id: 'input-in', label: 'input', kind: 'state' },
        { id: 'trigger-in', label: 'run', kind: 'flow' },
      ]}
      outputs={[
        { id: 'resolved-out', label: d.varName || 'result', kind: 'state' },
        { id: 'then-flow', label: 'on resolve ->', kind: 'flow' },
        { id: 'catch-flow', label: 'on reject ->', kind: 'flow' },
      ]}
    >
      <div className="truncate font-mono text-[10px] text-cyan-200">
        {d.asyncExpr}
      </div>
    </BaseNodeCard>
  );
};

export const SwitchBlockNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as SwitchNodeData;
  const updateInternals = useUpdateNodeInternals();
  const caseSig = d.cases.map((c) => `${c.id}:${c.matchValue}`).join('|');

  useEffect(() => {
    updateInternals(id);
  }, [id, d.mode, d.includeDefault, caseSig, updateInternals]);

  const inputs: HandleDef[] =
    d.mode === 'jsx'
      ? [
          { id: 'value-in', label: `switch (${d.discriminant || '?'})`, kind: 'state' },
          ...d.cases.map((c) => ({
            id: `case-jsx-${c.id}`,
            label: `case ${c.matchValue}`,
            kind: 'jsx' as const,
          })),
          ...(d.includeDefault ? [{ id: 'default-jsx', label: 'default', kind: 'jsx' as const }] : []),
        ]
      : [
          { id: 'value-in', label: `switch (${d.discriminant || '?'})`, kind: 'state' },
          { id: 'flow-in', label: 'trigger', kind: 'flow' },
        ];

  const outputs: HandleDef[] =
    d.mode === 'jsx'
      ? [{ id: 'jsx-out', label: 'switch JSX', kind: 'jsx' }]
      : [
          ...d.cases.map((c) => ({
            id: `case-${c.id}`,
            label: `case ${c.matchValue}`,
            kind: 'flow' as const,
          })),
          ...(d.includeDefault ? [{ id: 'default-flow', label: 'default ->', kind: 'flow' as const }] : []),
        ];

  return (
    <BaseNodeCard
      selected={selected}
      title={`switch (${d.discriminant || 'expr'})`}
      badge={d.mode === 'jsx' ? 'SWITCH JSX' : 'SWITCH FLOW'}
      accentColor="#fb923c"
      icon={<GitFork className="h-3.5 w-3.5" />}
      inputs={inputs}
      outputs={outputs}
    >
      <div className="text-[10px] text-orange-200">
        {d.cases.length} {d.cases.length === 1 ? 'case' : 'cases'}
        {d.includeDefault ? ' + default' : ''}
      </div>
    </BaseNodeCard>
  );
};

export const STUDIO_NODE_TYPES = {
  component: ComponentNode,
  componentInstance: ComponentInstanceNode,
  store: StoreNode,
  action: ActionNode,
  useState: UseStateNode,
  useEffect: UseEffectNode,
  hook: HookNode,
  customHook: CustomHookNode,
  jsVar: JsVarNode,
  jsFunction: JsFunctionNode,
  jsAsyncFunction: JsFunctionNode,
  jsGenerator: JsFunctionNode,
  jsCode: JsCodeNode,
  renderFlow: RenderFlowNode,
  componentRender: ComponentRenderNode,
  jsPromise: JsPromiseNode,
  eventHandler: EventHandlerNode,
  condition: ConditionNode,
  switchBlock: SwitchBlockNode,
  listMap: ListMapNode,
  style: StyleNode,
  jsxElement: JsxElementNode,
  markup: MarkupNode,
};
