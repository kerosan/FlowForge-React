import React, { useState } from 'react';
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
  Palette,
  Plus,
  Repeat,
  Search,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  PALETTE_ITEMS,
  PORT_COLORS,
  PORT_LABELS,
  QUEUE_COLORS,
  QUEUE_LABELS,
} from '../constants/nodeRegistry';
import type { PaletteItemMeta, PortKind, QueueKind, StudioNodeType } from '../types/flow';

interface NodePaletteProps {
  onAddNode: (type: StudioNodeType) => void;
}

const CATEGORY_TITLES: Record<PaletteItemMeta['category'], string> = {
  state: 'Store & Reducers',
  hooks: 'React Hooks & Custom Hooks',
  js: 'JavaScript (Values & Functions)',
  logic: 'Chains, Switch & Branching',
  ui: 'Component, JSX & Styles',
};

const NODE_ICONS: Record<StudioNodeType, React.ReactNode> = {
  store: <Database className="h-4 w-4 text-indigo-400" />,
  action: <Zap className="h-4 w-4 text-amber-400" />,
  useState: <Braces className="h-4 w-4 text-sky-400" />,
  useEffect: <Sparkles className="h-4 w-4 text-violet-400" />,
  hook: <Cpu className="h-4 w-4 text-purple-400" />,
  customHook: <Wrench className="h-4 w-4 text-cyan-400" />,
  jsVar: <FileCode2 className="h-4 w-4 text-yellow-400" />,
  jsFunction: <FunctionSquare className="h-4 w-4 text-lime-400" />,
  jsAsyncFunction: <Clock className="h-4 w-4 text-cyan-400" />,
  jsGenerator: <Repeat className="h-4 w-4 text-teal-400" />,
  jsPromise: <Clock className="h-4 w-4 text-cyan-400" />,
  jsCode: <Code2 className="h-4 w-4 text-blue-400" />,
  renderFlow: <Zap className="h-4 w-4 text-amber-400" />,
  eventHandler: <Zap className="h-4 w-4 text-amber-400" />,
  condition: <GitBranch className="h-4 w-4 text-orange-400" />,
  switchBlock: <GitFork className="h-4 w-4 text-orange-400" />,
  listMap: <Repeat className="h-4 w-4 text-teal-400" />,
  component: <Box className="h-4 w-4 text-emerald-400" />,
  componentInstance: <Box className="h-4 w-4 text-emerald-400" />,
  jsxElement: <Code2 className="h-4 w-4 text-emerald-400" />,
  markup: <Code2 className="h-4 w-4 text-emerald-400" />,
  componentRender: <Code2 className="h-4 w-4 text-emerald-400" />,
  style: <Palette className="h-4 w-4 text-rose-400" />,
};

export const NodePalette: React.FC<NodePaletteProps> = ({ onAddNode }) => {
  const [query, setQuery] = useState('');

  const filtered = PALETTE_ITEMS.filter(
    (item) =>
      item.title.toLowerCase().includes(query.toLowerCase()) ||
      item.subtitle.toLowerCase().includes(query.toLowerCase()) ||
      item.badge.toLowerCase().includes(query.toLowerCase()),
  );

  const categories: PaletteItemMeta['category'][] = ['state', 'hooks', 'js', 'logic', 'ui'];

  const handleDragStart = (event: React.DragEvent, nodeType: StudioNodeType) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-900/80 backdrop-blur">
      <div className="border-b border-slate-800 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
            Blocks Palette
          </span>
          <span className="text-[10px] text-slate-500">Drag or Click +</span>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search blocks..."
            className="w-full rounded-lg border border-slate-700/80 bg-slate-950 py-1.5 pr-2.5 pl-8 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-3">
        {categories.map((cat) => {
          const items = filtered.filter((i) => i.category === cat);
          if (items.length === 0) return null;
          return (
            <div key={cat}>
              <div className="mb-1.5 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                {CATEGORY_TITLES[cat]}
              </div>
              <div className="space-y-1.5">
                {items.map((item) => (
                  <div
                    key={item.type}
                    draggable
                    onDragStart={(e) => handleDragStart(e, item.type)}
                    onClick={() => onAddNode(item.type)}
                    className="group flex cursor-grab items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/70 p-2 transition hover:border-slate-600 hover:bg-slate-800/70 active:cursor-grabbing"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-900 border border-slate-800">
                        {NODE_ICONS[item.type]}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-slate-200">
                          {item.title}
                        </div>
                        <div className="truncate text-[10px] text-slate-400">
                          {item.subtitle}
                        </div>
                      </div>
                    </div>
                    <Plus className="h-3.5 w-3.5 shrink-0 text-slate-500 opacity-0 transition group-hover:opacity-100" />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Port Legend */}
      <div className="border-t border-slate-800 bg-slate-950/60 p-3">
        <div className="mb-1.5 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
          Wire Signal Types
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {(Object.keys(PORT_COLORS) as PortKind[]).map((kind) => (
            <div key={kind} className="flex items-center gap-1.5 text-[10px] text-slate-300">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: PORT_COLORS[kind] }}
              />
              <span>{PORT_LABELS[kind]}</span>
            </div>
          ))}
        </div>
        <div className="mb-1.5 mt-3 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
          Flow Queue Colors
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {(Object.keys(QUEUE_COLORS) as QueueKind[]).map((kind) => (
            <div key={kind} className="flex items-center gap-1.5 text-[10px] text-slate-300">
              <span
                className="h-0.5 w-3 rounded-full"
                style={{ backgroundColor: QUEUE_COLORS[kind] }}
              />
              <span>{QUEUE_LABELS[kind]}</span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
};
