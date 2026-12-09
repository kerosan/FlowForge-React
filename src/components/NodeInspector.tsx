import React from 'react';
import { Copy, ExternalLink, Plus, Sliders, Trash2, X } from 'lucide-react';
import { formatStyleAsText } from '../codegen/generator';
import { JS_PRIMITIVE_DEFAULTS, nextId } from '../constants/nodeRegistry';
import type {
  ActionNodeData,
  ComponentDefinition,
  ComponentInstanceNodeData,
  ComponentNodeData,
  ConditionNodeData,
  CustomHookNodeData,
  EventHandlerNodeData,
  HookNodeData,
  JsCodeNodeData,
  JsFunctionNodeData,
  JsPrimitiveType,
  JsPromiseNodeData,
  JsVarNodeData,
  MarkupElement,
  MarkupNodeData,
  JsxElementNodeData,
  ListMapNodeData,
  StoreNodeData,
  StudioEdge,
  StudioNode,
  StudioNodeData,
  StyleNodeData,
  SwitchNodeData,
  UseEffectNodeData,
  UseStateNodeData,
} from '../types/flow';
import { formatMarkupAsText } from '../utils/markupText';

interface NodeInspectorProps {
  node: StudioNode | null;
  nodes: StudioNode[];
  edges: StudioEdge[];
  activeComponent?: ComponentDefinition;
  onComponentMetaChange: (
    patch: Partial<Pick<ComponentDefinition, 'name' | 'props' | 'exportDefault'>>,
  ) => void;
  onAddComponentProp: () => void;
  onChange: (nodeId: string, patch: Partial<StudioNodeData>) => void;
  onDelete: (nodeId: string) => void;
  onDuplicate: (nodeId: string) => void;
  onOpenComponent: (componentId: string) => void;
  onClose: () => void;
}

const inputCls =
  'w-full rounded-md border border-slate-700/80 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none';
const labelCls = 'mb-1 block text-[11px] font-medium text-slate-400';

const QUICK_TAGS = ['div', 'section', 'button', 'input', 'h1', 'h2', 'p', 'span', 'ul', 'li', 'form'];

function updateMarkupElement(
  root: MarkupElement,
  path: number[],
  update: (element: MarkupElement) => MarkupElement,
): MarkupElement {
  if (path.length === 0) return update(root);
  const [index, ...rest] = path;
  return {
    ...root,
    children: root.children.map((child, childIndex) =>
      childIndex === index
        ? updateMarkupElement(child, rest, update)
        : child,
    ),
  };
}

function createMarkupElement(tag = 'div'): MarkupElement {
  return {
    id: nextId('markup'),
    tag,
    textContent: '',
    textIsExpression: false,
    props: [],
    children: [],
  };
}

export const NodeInspector: React.FC<NodeInspectorProps> = ({
  node,
  nodes,
  edges,
  activeComponent,
  onComponentMetaChange,
  onAddComponentProp,
  onChange,
  onDelete,
  onDuplicate,
  onOpenComponent,
  onClose,
}) => {
  const [plainTextViews, setPlainTextViews] = React.useState<Record<string, boolean>>({});

  if (!node) {
    return (
      <div className="flex h-full flex-col bg-slate-900/90">
        <div className="border-b border-slate-800 px-3 py-3">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-300">
            <Sliders className="h-4 w-4 text-slate-500" />
            Component
          </div>
          <p className="text-xs text-slate-500">
            Select any block on the canvas to edit its properties, hooks, styles, or branching rules.
          </p>
        </div>
        {activeComponent && (
          <div className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
            <div>
              <label className={labelCls}>Component Name</label>
              <input
                aria-label="Component name"
                className={inputCls}
                value={activeComponent.name}
                onChange={(event) =>
                  onComponentMetaChange({ name: event.target.value })
                }
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={activeComponent.exportDefault}
                onChange={(event) =>
                  onComponentMetaChange({ exportDefault: event.target.checked })
                }
              />
              <span>Default export</span>
            </label>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className={labelCls}>
                  Component Props ({activeComponent.props.length})
                </span>
                <button
                  onClick={onAddComponentProp}
                  className="rounded bg-indigo-600 px-2 py-1 text-[10px] font-medium text-white hover:bg-indigo-500"
                >
                  Add prop
                </button>
              </div>
              <div className="space-y-1.5">
                {activeComponent.props.map((prop) => (
                  <div
                    key={prop.id}
                    className="grid grid-cols-[1fr_0.7fr_1fr_auto] gap-1"
                  >
                    <input
                      aria-label={`${prop.name} prop name`}
                      className={`${inputCls} min-w-0 px-1.5`}
                      value={prop.name}
                      onChange={(event) =>
                        onComponentMetaChange({
                          props: activeComponent.props.map((item) =>
                            item.id === prop.id
                              ? { ...item, name: event.target.value }
                              : item,
                          ),
                        })
                      }
                      placeholder="name"
                    />
                    <input
                      aria-label={`${prop.name} prop type`}
                      className={`${inputCls} min-w-0 px-1.5`}
                      value={prop.type}
                      onChange={(event) =>
                        onComponentMetaChange({
                          props: activeComponent.props.map((item) =>
                            item.id === prop.id
                              ? { ...item, type: event.target.value }
                              : item,
                          ),
                        })
                      }
                      placeholder="type"
                    />
                    <input
                      aria-label={`${prop.name} default value`}
                      className={`${inputCls} min-w-0 px-1.5`}
                      value={prop.defaultValue}
                      onChange={(event) =>
                        onComponentMetaChange({
                          props: activeComponent.props.map((item) =>
                            item.id === prop.id
                              ? { ...item, defaultValue: event.target.value }
                              : item,
                          ),
                        })
                      }
                      placeholder="default"
                    />
                    <button
                      aria-label={`Remove ${prop.name} prop`}
                      onClick={() =>
                        onComponentMetaChange({
                          props: activeComponent.props.filter(
                            (item) => item.id !== prop.id,
                          ),
                        })
                      }
                      className="rounded px-1 text-slate-400 hover:bg-slate-800 hover:text-red-400"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <p className="text-[10px] text-slate-500">
              Double-click a component block to open its canvas.
            </p>
          </div>
        )}
      </div>
    );
  }

  const update = (patch: Partial<StudioNodeData>) => onChange(node.id, patch);
  const isFixedNode = node.type === 'componentRender' || node.type === 'renderFlow';
  const isPlainTextView = Boolean(plainTextViews[node.id]);
  const togglePlainTextView = () =>
    setPlainTextViews((current) => ({
      ...current,
      [node.id]: !current[node.id],
    }));

  return (
    <div className="flex h-full flex-col bg-slate-900/90">
      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2.5">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold tracking-wider text-indigo-400 uppercase">
            {node.type}
          </div>
          <div className="truncate text-xs font-semibold text-slate-100">
            {(node.data as { label?: string }).label || node.id}
          </div>
        </div>
        <div className="flex items-center gap-1">
          {node.type === 'componentInstance' && (
            <button
              onClick={() =>
                onOpenComponent((node.data as ComponentInstanceNodeData).componentId)
              }
              title="Open component canvas"
              className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          )}
          {!isFixedNode && (
            <>
              <button
                onClick={() => onDuplicate(node.id)}
                title="Duplicate block"
                className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => onDelete(node.id)}
                title="Delete block"
                className="rounded p-1.5 text-slate-400 hover:bg-rose-950/60 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          <button
            onClick={onClose}
            title="Close inspector"
            className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
        {node.type === 'componentInstance' && (() => {
          const d = node.data as ComponentInstanceNodeData;
          return (
            <>
              <button
                onClick={() => onOpenComponent(d.componentId)}
                className="w-full rounded-md bg-emerald-700/80 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-600"
              >
                Open {d.label} canvas
              </button>
              <div className="space-y-2">
                {d.props
                  .filter((prop) => !['children', 'key', 'ref'].includes(prop.name))
                  .map((prop) => (
                  <div key={prop.id}>
                    <label className={labelCls}>
                      {prop.name} <span className="text-slate-600">({prop.type})</span>
                    </label>
                    <input
                      className={inputCls}
                      value={prop.expression}
                      onChange={(event) =>
                        update({
                          props: d.props.map((item) =>
                            item.id === prop.id
                              ? { ...item, expression: event.target.value }
                              : item,
                          ),
                        })
                      }
                      placeholder={prop.defaultValue}
                    />
                  </div>
                  ))}
              </div>
            </>
          );
        })()}

        {/* COMPONENT */}
        {node.type === 'component' && (() => {
          const d = node.data as ComponentNodeData;
          return (
            <>
              <div>
                <label className={labelCls}>Component Name</label>
                <input
                  className={inputCls}
                  value={d.name}
                  onChange={(e) => update({ name: e.target.value, label: e.target.value })}
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={d.exportDefault}
                  onChange={(e) => update({ exportDefault: e.target.checked })}
                  className="rounded border-slate-700 bg-slate-950"
                />
                <span>export default</span>
              </label>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className={labelCls}>Component Props</span>
                  <button
                    onClick={() =>
                      update({
                        props: [
                          ...d.props,
                          { id: nextId('prop'), name: 'title', type: 'string', defaultValue: '' },
                        ],
                      })
                    }
                    className="flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[10px] text-emerald-300 hover:bg-slate-700"
                  >
                    <Plus className="h-3 w-3" /> Add Prop
                  </button>
                </div>
                <div className="space-y-2">
                  {d.props.map((p, idx) => (
                    <div key={p.id} className="grid grid-cols-12 gap-1 rounded border border-slate-800 bg-slate-950/60 p-1.5">
                      <input
                        className="col-span-4 rounded border border-slate-800 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-200"
                        placeholder="name"
                        value={p.name}
                        onChange={(e) => {
                          const next = [...d.props];
                          next[idx] = { ...p, name: e.target.value };
                          update({ props: next });
                        }}
                      />
                      <input
                        className="col-span-4 rounded border border-slate-800 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-200"
                        placeholder="type"
                        value={p.type}
                        onChange={(e) => {
                          const next = [...d.props];
                          next[idx] = { ...p, type: e.target.value };
                          update({ props: next });
                        }}
                      />
                      <input
                        className="col-span-3 rounded border border-slate-800 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-200"
                        placeholder="default"
                        value={p.defaultValue}
                        onChange={(e) => {
                          const next = [...d.props];
                          next[idx] = { ...p, defaultValue: e.target.value };
                          update({ props: next });
                        }}
                      />
                      <button
                        onClick={() => update({ props: d.props.filter((x) => x.id !== p.id) })}
                        className="col-span-1 flex items-center justify-center text-slate-500 hover:text-rose-400"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          );
        })()}

        {/* STORE / REDUCER */}
        {node.type === 'store' && (() => {
          const d = node.data as StoreNodeData;
          return (
            <>
              <div>
                <label className={labelCls}>Store Name</label>
                <input
                  className={inputCls}
                  value={d.storeName}
                  onChange={(e) => update({ storeName: e.target.value, label: e.target.value })}
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className={labelCls}>Initial State Fields</span>
                  <button
                    onClick={() =>
                      update({
                        fields: [
                          ...d.fields,
                          { id: nextId('f'), key: 'field', type: 'string', initialValue: "''" },
                        ],
                      })
                    }
                    className="flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[10px] text-indigo-300 hover:bg-slate-700"
                  >
                    <Plus className="h-3 w-3" /> Field
                  </button>
                </div>
                <div className="space-y-1.5">
                  {d.fields.map((f, idx) => (
                    <div key={f.id} className="grid grid-cols-12 gap-1 rounded border border-slate-800 bg-slate-950/60 p-1.5">
                      <input
                        className="col-span-4 rounded border border-slate-800 bg-slate-900 px-1.5 py-1 text-[11px] font-mono text-slate-200"
                        placeholder="key"
                        value={f.key}
                        onChange={(e) => {
                          const next = [...d.fields];
                          next[idx] = { ...f, key: e.target.value };
                          update({ fields: next });
                        }}
                      />
                      <input
                        className="col-span-3 rounded border border-slate-800 bg-slate-900 px-1.5 py-1 text-[11px] font-mono text-slate-200"
                        placeholder="type"
                        value={f.type}
                        onChange={(e) => {
                          const next = [...d.fields];
                          next[idx] = { ...f, type: e.target.value };
                          update({ fields: next });
                        }}
                      />
                      <input
                        className="col-span-4 rounded border border-slate-800 bg-slate-900 px-1.5 py-1 text-[11px] font-mono text-slate-200"
                        placeholder="init"
                        value={f.initialValue}
                        onChange={(e) => {
                          const next = [...d.fields];
                          next[idx] = { ...f, initialValue: e.target.value };
                          update({ fields: next });
                        }}
                      />
                      <button
                        onClick={() => update({ fields: d.fields.filter((x) => x.id !== f.id) })}
                        className="col-span-1 flex items-center justify-center text-slate-500 hover:text-rose-400"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className={labelCls}>Reducer Cases</span>
                  <button
                    onClick={() =>
                      update({
                        cases: [
                          ...d.cases,
                          {
                            id: nextId('c'),
                            actionType: 'UPDATE',
                            payloadType: '',
                            updaterCode: 'return { ...state };',
                          },
                        ],
                      })
                    }
                    className="flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[10px] text-amber-300 hover:bg-slate-700"
                  >
                    <Plus className="h-3 w-3" /> Case
                  </button>
                </div>
                <div className="space-y-2">
                  {d.cases.map((c, idx) => (
                    <div key={c.id} className="space-y-1 rounded border border-slate-800 bg-slate-950/60 p-2">
                      <div className="flex gap-1">
                        <input
                          className="flex-1 rounded border border-slate-800 bg-slate-900 px-1.5 py-1 text-[11px] font-mono text-amber-300"
                          placeholder="ACTION_TYPE"
                          value={c.actionType}
                          onChange={(e) => {
                            const next = [...d.cases];
                            next[idx] = { ...c, actionType: e.target.value };
                            update({ cases: next });
                          }}
                        />
                        <input
                          className="w-20 rounded border border-slate-800 bg-slate-900 px-1.5 py-1 text-[11px] font-mono text-slate-300"
                          placeholder="payload T"
                          value={c.payloadType}
                          onChange={(e) => {
                            const next = [...d.cases];
                            next[idx] = { ...c, payloadType: e.target.value };
                            update({ cases: next });
                          }}
                        />
                        <button
                          onClick={() => update({ cases: d.cases.filter((x) => x.id !== c.id) })}
                          className="px-1 text-slate-500 hover:text-rose-400"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        className="w-full rounded border border-slate-800 bg-slate-900 px-1.5 py-1 font-mono text-[11px] text-slate-200"
                        value={c.updaterCode}
                        onChange={(e) => {
                          const next = [...d.cases];
                          next[idx] = { ...c, updaterCode: e.target.value };
                          update({ cases: next });
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </>
          );
        })()}

        {/* ACTION */}
        {node.type === 'action' && (() => {
          const d = node.data as ActionNodeData;
          return (
            <>
              <div>
                <label className={labelCls}>Action Type</label>
                <input
                  className={`${inputCls} font-mono`}
                  value={d.actionType}
                  onChange={(e) => update({ actionType: e.target.value, label: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Payload Expression (optional)</label>
                <input
                  className={`${inputCls} font-mono`}
                  placeholder="e.g. text or { id: 1 }"
                  value={d.payloadExpr}
                  onChange={(e) => update({ payloadExpr: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Auto-Reducer Case Effect</label>
                <textarea
                  rows={3}
                  className={`${inputCls} font-mono`}
                  value={d.reducerEffect}
                  onChange={(e) => update({ reducerEffect: e.target.value })}
                />
                <p className="mt-1 text-[10px] text-slate-500">
                  Used automatically if the connected Store doesn't define this case yet.
                </p>
              </div>
            </>
          );
        })()}

        {/* USE_STATE */}
        {node.type === 'useState' && (() => {
          const d = node.data as UseStateNodeData;
          return (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Variable Name</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={d.varName}
                    onChange={(e) => update({ varName: e.target.value, label: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Setter Name</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={d.setterName}
                    onChange={(e) => update({ setterName: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>TS Type</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={d.valueType}
                    onChange={(e) => update({ valueType: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Initial Value</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={d.initialValue}
                    onChange={(e) => update({ initialValue: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Setter Update Expression (when triggered)</label>
                <input
                  className={`${inputCls} font-mono`}
                  placeholder="prev => prev + 1"
                  value={d.setterExpression}
                  onChange={(e) => update({ setterExpression: e.target.value })}
                />
              </div>
            </>
          );
        })()}

        {/* USE_EFFECT */}
        {node.type === 'useEffect' && (() => {
          const d = node.data as UseEffectNodeData;
          return (
            <>
              <div>
                <label className={labelCls}>Label</label>
                <input
                  className={inputCls}
                  value={d.label}
                  onChange={(e) => update({ label: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Dependencies (comma-separated)</label>
                <input
                  className={`${inputCls} font-mono`}
                  placeholder="count, items"
                  value={d.deps}
                  onChange={(e) => update({ deps: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Effect Body</label>
                <textarea
                  rows={4}
                  className={`${inputCls} font-mono`}
                  value={d.bodyCode}
                  onChange={(e) => update({ bodyCode: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Cleanup Body (optional)</label>
                <textarea
                  rows={2}
                  className={`${inputCls} font-mono`}
                  placeholder="clearInterval(timer);"
                  value={d.cleanupCode}
                  onChange={(e) => update({ cleanupCode: e.target.value })}
                />
              </div>
            </>
          );
        })()}

        {/* HOOK (useMemo / useCallback / useRef) */}
        {node.type === 'hook' && (() => {
          const d = node.data as HookNodeData;
          return (
            <>
              <div>
                <label className={labelCls}>Hook Variant</label>
                <select
                  className={inputCls}
                  value={d.hookKind}
                  onChange={(e) =>
                    update({ hookKind: e.target.value as HookNodeData['hookKind'] })
                  }
                >
                  <option value="useMemo">useMemo</option>
                  <option value="useCallback">useCallback</option>
                  <option value="useRef">useRef</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Variable Name</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={d.varName}
                    onChange={(e) => update({ varName: e.target.value, label: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>TS Type (for useRef)</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={d.tsType}
                    onChange={(e) => update({ tsType: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>
                  {d.hookKind === 'useRef' ? 'Initial Ref Value' : 'Expression / Function'}
                </label>
                <textarea
                  rows={3}
                  className={`${inputCls} font-mono`}
                  value={d.expression}
                  onChange={(e) => update({ expression: e.target.value })}
                />
              </div>
              {d.hookKind !== 'useRef' && (
                <div>
                  <label className={labelCls}>Dependencies (merged with wired inputs)</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={d.deps}
                    onChange={(e) => update({ deps: e.target.value })}
                  />
                </div>
              )}
            </>
          );
        })()}

        {/* CUSTOM HOOK */}
        {node.type === 'customHook' && (() => {
          const d = node.data as CustomHookNodeData;
          return (
            <>
              <div>
                <label className={labelCls}>Hook Name</label>
                <input
                  className={`${inputCls} font-mono`}
                  value={d.hookName}
                  onChange={(e) => update({ hookName: e.target.value, label: e.target.value })}
                  placeholder="useToggle"
                />
              </div>
              <div>
                <label className={labelCls}>Parameters</label>
                <input
                  className={`${inputCls} font-mono`}
                  value={d.params}
                  onChange={(e) => update({ params: e.target.value })}
                  placeholder="initialValue = false"
                />
              </div>
              <div>
                <label className={labelCls}>Hook Body</label>
                <textarea
                  rows={6}
                  className={`${inputCls} font-mono`}
                  value={d.bodyCode}
                  onChange={(e) => update({ bodyCode: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Return Expression</label>
                <input
                  className={`${inputCls} font-mono`}
                  value={d.returnExpr}
                  onChange={(e) => update({ returnExpr: e.target.value })}
                  placeholder="[value, setValue]"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={d.exportHook}
                  onChange={(e) => update({ exportHook: e.target.checked })}
                />
                <span>Export hook definition</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={d.includeCallInComponent}
                  onChange={(e) => update({ includeCallInComponent: e.target.checked })}
                />
                <span>Call hook in component</span>
              </label>
              {d.includeCallInComponent && (
                <>
                  <div>
                    <label className={labelCls}>Call Arguments</label>
                    <input
                      className={`${inputCls} font-mono`}
                      value={d.callArgs}
                      onChange={(e) => update({ callArgs: e.target.value })}
                      placeholder="false"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Destructure Result</label>
                    <input
                      className={`${inputCls} font-mono`}
                      value={d.destructureReturn}
                      onChange={(e) => update({ destructureReturn: e.target.value })}
                      placeholder="[value, setValue]"
                    />
                  </div>
                </>
              )}
            </>
          );
        })()}

        {/* JAVASCRIPT VARIABLE */}
        {node.type === 'jsVar' && (() => {
          const d = node.data as JsVarNodeData;
          return (
            <>
              <div>
                <label className={labelCls}>Declaration</label>
                <select
                  className={inputCls}
                  value={d.declarationKind}
                  onChange={(e) =>
                    update({ declarationKind: e.target.value as JsVarNodeData['declarationKind'] })
                  }
                >
                  <option value="const">const</option>
                  <option value="let">let</option>
                  <option value="var">var</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Variable Name</label>
                <input
                  className={`${inputCls} font-mono`}
                  value={d.varName}
                  onChange={(e) => update({ varName: e.target.value, label: `${d.declarationKind} ${e.target.value}` })}
                />
              </div>
              <div>
                <label className={labelCls}>Value Type / Constructor</label>
                <select
                  className={inputCls}
                  value={d.valueType}
                  onChange={(e) => {
                    const valueType = e.target.value as JsPrimitiveType;
                    update({
                      valueType,
                      rawValue: JS_PRIMITIVE_DEFAULTS[valueType],
                      label: `${d.declarationKind} ${d.varName}`,
                    });
                  }}
                >
                  {(Object.keys(JS_PRIMITIVE_DEFAULTS) as JsPrimitiveType[]).map((valueType) => (
                    <option key={valueType} value={valueType}>{valueType}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Initializer Expression</label>
                <textarea
                  rows={3}
                  className={`${inputCls} font-mono`}
                  value={d.rawValue}
                  onChange={(e) => update({ rawValue: e.target.value })}
                  placeholder="Write a JavaScript expression"
                />
              </div>
              <div>
                <label className={labelCls}>Scope</label>
                <select
                  className={inputCls}
                  value={d.scope ?? 'component'}
                  onChange={(e) => update({ scope: e.target.value as JsVarNodeData['scope'] })}
                >
                  <option value="component">Component (per render)</option>
                  <option value="module">Module (outside component)</option>
                </select>
              </div>
            </>
          );
        })()}

        {/* JAVASCRIPT FUNCTION */}
        {(node.type === 'jsFunction' ||
          node.type === 'jsAsyncFunction' ||
          node.type === 'jsGenerator') && (() => {
          const d = node.data as JsFunctionNodeData;
          const isGenerator = node.type === 'jsGenerator';
          const isIife = node.type === 'jsFunction' && d.fnKind === 'iife';
          return (
            <>
              {node.type === 'jsFunction' && (
                <div>
                  <label className={labelCls}>Function Form</label>
                  <select
                    className={inputCls}
                    value={d.fnKind}
                    onChange={(e) => {
                      const fnKind = e.target.value as JsFunctionNodeData['fnKind'];
                      update({ fnKind, ...(fnKind === 'iife' ? { params: '' } : {}) });
                    }}
                  >
                    <option value="arrow">Arrow function</option>
                    <option value="function">Function declaration</option>
                    <option value="iife">IIFE (run immediately)</option>
                  </select>
                </div>
              )}
              {isGenerator && (
                <div>
                  <label className={labelCls}>Generator Form</label>
                  <select
                    className={inputCls}
                    value={d.fnKind}
                    onChange={(e) =>
                      update({ fnKind: e.target.value as JsFunctionNodeData['fnKind'] })
                    }
                  >
                    <option value="generator">Synchronous function*</option>
                    <option value="asyncGenerator">Async function*</option>
                  </select>
                </div>
              )}
              {!isIife && (
                <div>
                  <label className={labelCls}>Function Name</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={d.fnName}
                    onChange={(e) => update({ fnName: e.target.value, label: e.target.value })}
                  />
                </div>
              )}
              {isIife && (
                <div>
                  <label className={labelCls}>Store Result In (optional)</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={d.assignResultTo}
                    onChange={(e) => update({ assignResultTo: e.target.value })}
                    placeholder="result"
                  />
                </div>
              )}
              {!isIife && (
                <div>
                  <label className={labelCls}>Parameters</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={d.params}
                    onChange={(e) => update({ params: e.target.value })}
                    placeholder="value"
                  />
                </div>
              )}
              <div>
                <label className={labelCls}>Return Type (TypeScript)</label>
                <input
                  className={`${inputCls} font-mono`}
                  value={d.returnType}
                  onChange={(e) => update({ returnType: e.target.value })}
                  placeholder="string"
                />
              </div>
              <div>
                <label className={labelCls}>
                  {isGenerator ? 'Function Body (use yield)' : 'Function Body'}
                </label>
                <textarea
                  rows={7}
                  className={`${inputCls} font-mono`}
                  value={d.bodyCode}
                  onChange={(e) => update({ bodyCode: e.target.value })}
                  placeholder={isGenerator ? 'yield value;\nreturn;' : 'return value;'}
                />
              </div>
              {node.type === 'jsAsyncFunction' && (
                <p className="text-[10px] text-cyan-300">
                  Async functions return a Promise, so they expose a flow output instead of a return-value pin.
                </p>
              )}
            </>
          );
        })()}

        {/* JAVASCRIPT CODE */}
        {node.type === 'jsCode' && (() => {
          const d = node.data as JsCodeNodeData;
          return (
            <>
              <div>
                <label className={labelCls}>Block Label</label>
                <input
                  className={`${inputCls} font-mono`}
                  value={d.label}
                  onChange={(e) => update({ label: e.target.value })}
                  placeholder="Custom Code"
                />
              </div>
              <div>
                <label className={labelCls}>JavaScript Statements</label>
                <textarea
                  rows={10}
                  className={`${inputCls} font-mono`}
                  value={d.code}
                  onChange={(e) => update({ code: e.target.value })}
                  placeholder={'firstFunction();\nsecondFunction();'}
                  spellCheck={false}
                />
              </div>
              <div>
                <label className={labelCls}>Scope</label>
                <select
                  className={inputCls}
                  value={d.scope}
                  onChange={(e) =>
                    update({ scope: e.target.value as JsCodeNodeData['scope'] })
                  }
                >
                  <option value="component">Component (Flow-connected)</option>
                  <option value="global">Global (module scope)</option>
                </select>
              </div>
              <p className="text-[10px] text-blue-300">
                Component code runs when Flow reaches it; a return statement exposes its value on a data output. The App render output starts that flow on every render. Global code is emitted at module scope and runs when the module loads.
              </p>
            </>
          );
        })()}

        {/* PROMISE / ASYNC */}
        {node.type === 'jsPromise' && (() => {
          const d = node.data as JsPromiseNodeData;
          return (
            <>
              <div>
                <label className={labelCls}>Async Pattern</label>
                <select
                  className={inputCls}
                  value={d.mode}
                  onChange={(e) => update({ mode: e.target.value as JsPromiseNodeData['mode'] })}
                >
                  <option value="asyncAwait">async / await + try/catch</option>
                  <option value="promiseChain">Promise .then() / .catch()</option>
                  <option value="promiseAll">Promise.all()</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Result Variable</label>
                <input
                  className={`${inputCls} font-mono`}
                  value={d.varName}
                  onChange={(e) => update({ varName: e.target.value, label: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Promise Expression</label>
                <textarea
                  rows={3}
                  className={`${inputCls} font-mono`}
                  value={d.asyncExpr}
                  onChange={(e) => update({ asyncExpr: e.target.value })}
                  placeholder="fetch('/api/items')"
                />
              </div>
              <div>
                <label className={labelCls}>Resolve Body</label>
                <textarea
                  rows={3}
                  className={`${inputCls} font-mono`}
                  value={d.thenCode}
                  onChange={(e) => update({ thenCode: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Reject Body</label>
                <textarea
                  rows={2}
                  className={`${inputCls} font-mono`}
                  value={d.catchCode}
                  onChange={(e) => update({ catchCode: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Finally Body (optional)</label>
                <textarea
                  rows={2}
                  className={`${inputCls} font-mono`}
                  value={d.finallyCode}
                  onChange={(e) => update({ finallyCode: e.target.value })}
                />
              </div>
            </>
          );
        })()}

        {/* EVENT HANDLER */}
        {node.type === 'eventHandler' && (() => {
          const d = node.data as EventHandlerNodeData;
          return (
            <>
              <div>
                <label className={labelCls}>Handler Function Name</label>
                <input
                  className={`${inputCls} font-mono`}
                  value={d.handlerName}
                  onChange={(e) =>
                    update({ handlerName: e.target.value, label: e.target.value })
                  }
                />
              </div>
              <div>
                <label className={labelCls}>DOM Event</label>
                <select
                  className={inputCls}
                  value={d.eventType}
                  onChange={(e) =>
                    update({ eventType: e.target.value as EventHandlerNodeData['eventType'] })
                  }
                >
                  <option value="onClick">onClick</option>
                  <option value="onChange">onChange</option>
                  <option value="onSubmit">onSubmit</option>
                  <option value="onKeyDown">onKeyDown</option>
                  <option value="custom">custom</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={d.preventDefault}
                  onChange={(e) => update({ preventDefault: e.target.checked })}
                />
                <span>Call e.preventDefault()</span>
              </label>
              <div>
                <label className={labelCls}>Extra Statements (optional)</label>
                <textarea
                  rows={3}
                  className={`${inputCls} font-mono`}
                  placeholder="console.log('clicked');"
                  value={d.customBody}
                  onChange={(e) => update({ customBody: e.target.value })}
                />
              </div>
            </>
          );
        })()}

        {/* CONDITION / BRANCH */}
        {node.type === 'condition' && (() => {
          const d = node.data as ConditionNodeData;
          return (
            <>
              <div>
                <label className={labelCls}>Branch Mode</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => update({ mode: 'jsx' })}
                    className={`rounded-md border px-2 py-1.5 text-[11px] font-medium ${
                      d.mode === 'jsx'
                        ? 'border-emerald-500/60 bg-emerald-950/60 text-emerald-300'
                        : 'border-slate-700 bg-slate-950 text-slate-400'
                    }`}
                  >
                    JSX Ternary (? :)
                  </button>
                  <button
                    onClick={() => update({ mode: 'flow' })}
                    className={`rounded-md border px-2 py-1.5 text-[11px] font-medium ${
                      d.mode === 'flow'
                        ? 'border-amber-500/60 bg-amber-950/60 text-amber-300'
                        : 'border-slate-700 bg-slate-950 text-slate-400'
                    }`}
                  >
                    Flow (if / else)
                  </button>
                </div>
              </div>
              <div>
                <label className={labelCls}>Operator</label>
                <select
                  className={inputCls}
                  value={d.operator}
                  onChange={(e) =>
                    update({ operator: e.target.value as ConditionNodeData['operator'] })
                  }
                >
                  <option value="===">=== (equals)</option>
                  <option value="!==">!== (not equals)</option>
                  <option value=">">&gt; (greater)</option>
                  <option value=">=">&gt;= (greater or equal)</option>
                  <option value="<">&lt; (less)</option>
                  <option value="<=">&lt;= (less or equal)</option>
                  <option value="truthy">truthy (Boolean)</option>
                  <option value="falsy">falsy (!expr)</option>
                  <option value="custom">custom JS expression</option>
                </select>
              </div>
              {d.operator === 'custom' ? (
                <div>
                  <label className={labelCls}>Custom Condition Expression</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={d.customExpr}
                    onChange={(e) =>
                      update({ customExpr: e.target.value, label: e.target.value || 'Branch' })
                    }
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className={labelCls}>Left Operand</label>
                    <input
                      className={`${inputCls} font-mono`}
                      value={d.leftOperand}
                      onChange={(e) => {
                        const val = e.target.value;
                        update({
                          leftOperand: val,
                          label:
                            d.operator === 'truthy' || d.operator === 'falsy'
                              ? `${d.operator === 'falsy' ? '!' : ''}${val}`
                              : `${val} ${d.operator} ${d.rightOperand}`,
                        });
                      }}
                    />
                  </div>
                  {d.operator !== 'truthy' && d.operator !== 'falsy' && (
                    <div>
                      <label className={labelCls}>Right Operand</label>
                      <input
                        className={`${inputCls} font-mono`}
                        value={d.rightOperand}
                        onChange={(e) => {
                          const val = e.target.value;
                          update({
                            rightOperand: val,
                            label: `${d.leftOperand} ${d.operator} ${val}`,
                          });
                        }}
                      />
                    </div>
                  )}
                </>
              )}
            </>
          );
        })()}

        {/* SWITCH */}
        {node.type === 'switchBlock' && (() => {
          const d = node.data as SwitchNodeData;
          return (
            <>
              <div>
                <label className={labelCls}>Switch Mode</label>
                <select
                  className={inputCls}
                  value={d.mode}
                  onChange={(e) => update({ mode: e.target.value as SwitchNodeData['mode'] })}
                >
                  <option value="flow">Flow branches (switch statement)</option>
                  <option value="jsx">JSX branches (render case)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Discriminant Expression</label>
                <input
                  className={`${inputCls} font-mono`}
                  value={d.discriminant}
                  onChange={(e) => update({ discriminant: e.target.value, label: `switch (${e.target.value})` })}
                  placeholder="status"
                />
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className={labelCls}>Cases</span>
                  <button
                    onClick={() => update({
                      cases: [...d.cases, { id: nextId('sw'), matchValue: "'case'" }],
                    })}
                    className="flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[10px] text-orange-300 hover:bg-slate-700"
                  >
                    <Plus className="h-3 w-3" /> Case
                  </button>
                </div>
                <div className="space-y-1.5">
                  {d.cases.map((item, idx) => (
                    <div key={item.id} className="flex gap-1">
                      <input
                        className={`${inputCls} font-mono`}
                        aria-label={`Case ${idx + 1} match value`}
                        value={item.matchValue}
                        onChange={(e) => {
                          const cases = [...d.cases];
                          cases[idx] = { ...item, matchValue: e.target.value };
                          update({ cases });
                        }}
                        placeholder="'ready'"
                      />
                      <button
                        onClick={() => update({ cases: d.cases.filter((c) => c.id !== item.id) })}
                        title="Remove case"
                        className="rounded px-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={d.includeDefault}
                  onChange={(e) => update({ includeDefault: e.target.checked })}
                />
                <span>Include default branch</span>
              </label>
            </>
          );
        })()}

        {/* LIST MAP */}
        {node.type === 'listMap' && (() => {
          const d = node.data as ListMapNodeData;
          return (
            <>
              <div>
                <label className={labelCls}>Array Expression</label>
                <input
                  className={`${inputCls} font-mono`}
                  value={d.arrayExpr}
                  onChange={(e) =>
                    update({ arrayExpr: e.target.value, label: `${e.target.value}.map` })
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Item Var</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={d.itemVar}
                    onChange={(e) => update({ itemVar: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Index Var</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={d.indexVar}
                    onChange={(e) => update({ indexVar: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>React Key Expression</label>
                <input
                  className={`${inputCls} font-mono`}
                  value={d.keyExpr}
                  onChange={(e) => update({ keyExpr: e.target.value })}
                />
              </div>
            </>
          );
        })()}

        {/* STYLE */}
        {node.type === 'style' && (() => {
          const d = node.data as StyleNodeData;
          return (
            <>
              <div className="flex items-center justify-between">
                <span className={labelCls}>Style view</span>
                <button
                  onClick={togglePlainTextView}
                  className="rounded border border-slate-700 px-2 py-1 text-[10px] text-slate-300 hover:bg-slate-800"
                >
                  {isPlainTextView ? 'Form view' : 'Plain text'}
                </button>
              </div>
              {isPlainTextView ? (
                <pre className="select-text overflow-x-auto rounded-md border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed whitespace-pre text-slate-200">
                  {formatStyleAsText(d)}
                </pre>
              ) : (
                <div className="space-y-3">
                <div>
                  <label className={labelCls}>Style Label</label>
                  <input
                    className={inputCls}
                    value={d.label}
                    onChange={(e) => update({ label: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Output Mode</label>
                  <select
                    className={inputCls}
                    value={d.styleMode}
                    onChange={(e) =>
                      update({ styleMode: e.target.value as StyleNodeData['styleMode'] })
                    }
                  >
                    <option value="inline">Inline style=&#123;&#123; ... &#125;&#125;</option>
                    <option value="tailwind">Tailwind className</option>
                    <option value="cssModule">CSS Module (styles.module.css)</option>
                  </select>
                </div>
                {d.styleMode === 'cssModule' && (
                  <div>
                    <label className={labelCls}>CSS Module Class Name</label>
                    <input
                      className={`${inputCls} font-mono`}
                      value={d.className}
                      onChange={(e) => update({ className: e.target.value })}
                    />
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Display</label>
                  <select
                    className={inputCls}
                    value={d.display}
                    onChange={(e) =>
                      update({ display: e.target.value as StyleNodeData['display'] })
                    }
                  >
                    <option value="block">block</option>
                    <option value="flex">flex</option>
                    <option value="inline-flex">inline-flex</option>
                    <option value="grid">grid</option>
                  </select>
                  </div>
                  <div>
                  <label className={labelCls}>Direction</label>
                  <select
                    className={inputCls}
                    value={d.flexDirection}
                    onChange={(e) =>
                      update({
                        flexDirection: e.target.value as StyleNodeData['flexDirection'],
                      })
                    }
                  >
                    <option value="row">row</option>
                    <option value="col">column</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Align Items</label>
                  <select
                    className={inputCls}
                    value={d.alignItems}
                    onChange={(e) =>
                      update({ alignItems: e.target.value as StyleNodeData['alignItems'] })
                    }
                  >
                    <option value="stretch">stretch</option>
                    <option value="center">center</option>
                    <option value="start">start</option>
                    <option value="end">end</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Justify</label>
                  <select
                    className={inputCls}
                    value={d.justifyContent}
                    onChange={(e) =>
                      update({
                        justifyContent: e.target.value as StyleNodeData['justifyContent'],
                      })
                    }
                  >
                    <option value="start">start</option>
                    <option value="center">center</option>
                    <option value="between">between</option>
                    <option value="end">end</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Padding</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={d.padding}
                    onChange={(e) => update({ padding: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Gap</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={d.gap}
                    onChange={(e) => update({ gap: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Background</label>
                  <div className="flex gap-1">
                    <input
                      type="color"
                      value={d.bgColor.startsWith('#') ? d.bgColor : '#0f172a'}
                      onChange={(e) => update({ bgColor: e.target.value })}
                      className="h-7 w-8 cursor-pointer rounded border border-slate-700 bg-transparent"
                    />
                    <input
                      className={`${inputCls} font-mono`}
                      value={d.bgColor}
                      onChange={(e) => update({ bgColor: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Text Color</label>
                  <div className="flex gap-1">
                    <input
                      type="color"
                      value={d.textColor.startsWith('#') ? d.textColor : '#f8fafc'}
                      onChange={(e) => update({ textColor: e.target.value })}
                      className="h-7 w-8 cursor-pointer rounded border border-slate-700 bg-transparent"
                    />
                    <input
                      className={`${inputCls} font-mono`}
                      value={d.textColor}
                      onChange={(e) => update({ textColor: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Radius</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={d.borderRadius}
                    onChange={(e) => update({ borderRadius: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Border</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={d.border}
                    onChange={(e) => update({ border: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Custom Classes / CSS</label>
                <input
                  className={`${inputCls} font-mono`}
                  placeholder={
                    d.styleMode === 'tailwind' ? 'shadow-lg cursor-pointer' : 'box-shadow: ...'
                  }
                  value={d.customCss}
                  onChange={(e) => update({ customCss: e.target.value })}
                />
                </div>
                </div>
              )}
            </>
          );
        })()}

        {/* JSX ELEMENT */}
        {node.type === 'jsxElement' && (() => {
          const d = node.data as JsxElementNodeData;
          return (
            <>
              <div>
                <label className={labelCls}>Tag / Component</label>
                <input
                  className={`${inputCls} font-mono`}
                  value={d.tag}
                  onChange={(e) => {
                    const tag = e.target.value;
                    update({ tag, label: `<${tag || 'div'}>` });
                  }}
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {QUICK_TAGS.map((t) => (
                    <button
                      key={t}
                      onClick={() => update({ tag: t, label: `<${t}>` })}
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                        d.tag === t
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className={labelCls}>Text / Expression Content</label>
                <textarea
                  rows={2}
                  className={`${inputCls} font-mono`}
                  placeholder="Count: {state.count}"
                  value={d.textContent}
                  onChange={(e) => update({ textContent: e.target.value })}
                />
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className={labelCls}>JSX Attributes / Props</span>
                  <button
                    onClick={() =>
                      update({
                        props: [
                          ...d.props,
                          { id: nextId('jp'), key: 'type', value: 'button', isExpression: false },
                        ],
                      })
                    }
                    className="flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[10px] text-emerald-300 hover:bg-slate-700"
                  >
                    <Plus className="h-3 w-3" /> Attr
                  </button>
                </div>
                <div className="space-y-1.5">
                  {d.props.map((p, idx) => (
                    <div key={p.id} className="space-y-1 rounded border border-slate-800 bg-slate-950/60 p-1.5">
                      <div className="flex items-center gap-1">
                        <input
                          className="w-24 rounded border border-slate-800 bg-slate-900 px-1.5 py-1 font-mono text-[11px] text-emerald-300"
                          placeholder="attr"
                          value={p.key}
                          onChange={(e) => {
                            const next = [...d.props];
                            next[idx] = { ...p, key: e.target.value };
                            update({ props: next });
                          }}
                        />
                        <input
                          className="flex-1 rounded border border-slate-800 bg-slate-900 px-1.5 py-1 font-mono text-[11px] text-slate-200"
                          placeholder="value"
                          value={p.value}
                          onChange={(e) => {
                            const next = [...d.props];
                            next[idx] = { ...p, value: e.target.value };
                            update({ props: next });
                          }}
                        />
                        <button
                          onClick={() => update({ props: d.props.filter((x) => x.id !== p.id) })}
                          className="px-1 text-slate-500 hover:text-rose-400"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                      <label className="flex items-center gap-1.5 text-[10px] text-slate-400">
                        <input
                          type="checkbox"
                          checked={p.isExpression}
                          onChange={(e) => {
                            const next = [...d.props];
                            next[idx] = { ...p, isExpression: e.target.checked };
                            update({ props: next });
                          }}
                        />
                        <span>JS Expression &#123;...&#125;</span>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </>
          );
        })()}

        {node.type === 'markup' && (() => {
          const d = node.data as MarkupNodeData;
          const connectedChildren: Record<string, string[]> = {};
          for (const edge of edges) {
            if (edge.target !== node.id) continue;
            const elementId =
              edge.targetHandle === 'children-in'
                ? d.root.id
                : edge.targetHandle?.startsWith('children-in-')
                  ? edge.targetHandle.slice('children-in-'.length)
                  : undefined;
            if (!elementId) continue;
            const source = nodes.find((item) => item.id === edge.source);
            const label =
              (source?.data as { label?: string } | undefined)?.label ?? edge.source;
            connectedChildren[elementId] = [
              ...(connectedChildren[elementId] ?? []),
              label.replace(/\*\//g, '* /'),
            ];
          }
          const patchElement = (
            path: number[],
            patch: Partial<MarkupElement>,
          ) => {
            update({
              root: updateMarkupElement(d.root, path, (element) => ({
                ...element,
                ...patch,
              })),
            });
          };
          const renderElementEditor = (
            element: MarkupElement,
            path: number[],
            isRoot = false,
          ): React.ReactNode => (
            <div
              key={element.id}
              className={`space-y-2 rounded-md border p-2 ${
                isRoot
                  ? 'border-emerald-800/70 bg-emerald-950/20'
                  : 'border-slate-800 bg-slate-950/50'
              }`}
            >
              <div className="flex items-center gap-1">
                <input
                  className={inputCls}
                  value={element.tag}
                  onChange={(event) =>
                    patchElement(path, { tag: event.target.value })
                  }
                  placeholder="tag name"
                />
                {!isRoot && (
                  <button
                    onClick={() => {
                      const parentPath = path.slice(0, -1);
                      const childIndex = path[path.length - 1];
                      update({
                        root: updateMarkupElement(d.root, parentPath, (item) => ({
                          ...item,
                          children: item.children.filter(
                            (_, index) => index !== childIndex,
                          ),
                        })),
                      });
                    }}
                    title="Remove element"
                    className="rounded p-1.5 text-slate-500 hover:bg-rose-950/60 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <div>
                <label className={labelCls}>Text content</label>
                <input
                  className={inputCls}
                  value={element.textContent}
                  onChange={(event) =>
                    patchElement(path, { textContent: event.target.value })
                  }
                  placeholder={element.textIsExpression ? 'expression' : 'plain text'}
                />
                <label className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-400">
                  <input
                    type="checkbox"
                    checked={element.textIsExpression}
                    onChange={(event) =>
                      patchElement(path, { textIsExpression: event.target.checked })
                    }
                    className="rounded border-slate-700 bg-slate-950"
                  />
                  Treat text as a JavaScript expression
                </label>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className={labelCls}>Attributes</span>
                  <button
                    onClick={() =>
                      patchElement(path, {
                        props: [
                          ...element.props,
                          {
                            id: nextId('attr'),
                            key: 'className',
                            value: '',
                            isExpression: false,
                          },
                        ],
                      })
                    }
                    className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-emerald-300 hover:bg-slate-700"
                  >
                    <Plus className="inline h-3 w-3" /> Add
                  </button>
                </div>
                {element.props.map((prop) => (
                  <div key={prop.id} className="space-y-1 rounded border border-slate-800 p-1.5">
                    <div className="flex gap-1">
                      <input
                        className={inputCls}
                        value={prop.key}
                        onChange={(event) =>
                          patchElement(path, {
                            props: element.props.map((item) =>
                              item.id === prop.id
                                ? { ...item, key: event.target.value }
                                : item,
                            ),
                          })
                        }
                        placeholder="attribute"
                      />
                      <button
                        onClick={() =>
                          patchElement(path, {
                            props: element.props.filter((item) => item.id !== prop.id),
                          })
                        }
                        className="rounded p-1 text-slate-500 hover:text-rose-400"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                    <input
                      className={inputCls}
                      value={prop.value}
                      onChange={(event) =>
                        patchElement(path, {
                          props: element.props.map((item) =>
                            item.id === prop.id
                              ? { ...item, value: event.target.value }
                              : item,
                          ),
                        })
                      }
                      placeholder={prop.isExpression ? 'expression' : 'value'}
                    />
                    <label className="flex items-center gap-1.5 text-[10px] text-slate-400">
                      <input
                        type="checkbox"
                        checked={prop.isExpression}
                        onChange={(event) =>
                          patchElement(path, {
                            props: element.props.map((item) =>
                              item.id === prop.id
                                ? { ...item, isExpression: event.target.checked }
                                : item,
                            ),
                          })
                        }
                        className="rounded border-slate-700 bg-slate-950"
                      />
                      JavaScript expression
                    </label>
                  </div>
                ))}
              </div>
              <div className="space-y-2 border-l border-slate-700 pl-2">
                {element.children.map((child, index) =>
                  renderElementEditor(child, [...path, index]),
                )}
              </div>
              <button
                onClick={() =>
                  patchElement(path, {
                    children: [...element.children, createMarkupElement()],
                  })
                }
                className="rounded bg-slate-800 px-2 py-1 text-[10px] text-emerald-300 hover:bg-slate-700"
              >
                <Plus className="mr-1 inline h-3 w-3" /> Add child tag
              </button>
            </div>
          );
          return (
            <>
              <div>
                <div className="flex items-end justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <label className={labelCls}>Block label</label>
                    <input
                      className={inputCls}
                      value={d.label}
                      onChange={(event) => update({ label: event.target.value })}
                    />
                  </div>
                  <button
                    onClick={togglePlainTextView}
                    className="mb-0.5 shrink-0 rounded border border-slate-700 px-2 py-1.5 text-[10px] text-slate-300 hover:bg-slate-800"
                  >
                    {isPlainTextView ? 'Tree view' : 'Plain text'}
                  </button>
                </div>
              </div>
              {isPlainTextView ? (
                <pre className="select-text overflow-x-auto rounded-md border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed whitespace-pre text-slate-200">
                  {formatMarkupAsText(d.root, 0, connectedChildren)}
                </pre>
              ) : (
                <>
                  <div>
                    <label className={labelCls}>Markup tree</label>
                    {renderElementEditor(d.root, [], true)}
                  </div>
                  <p className="text-[10px] leading-relaxed text-slate-500">
                    Connect JSX children to the matching tag's child input. The root element
                    also accepts props, key, ref, and styles; connect its output to RENDER.
                  </p>
                </>
              )}
            </>
          );
        })()}
      </div>
    </div>
  );
};
