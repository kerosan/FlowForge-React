import React from 'react';
import { ArrowRight, X } from 'lucide-react';
import {
  PORT_LABELS,
  QUEUE_COLORS,
  QUEUE_LABELS,
  inferPortKindFromHandle,
} from '../constants/nodeRegistry';
import type { QueueKind, StudioEdge, StudioNode } from '../types/flow';

interface EdgeInspectorProps {
  edge: StudioEdge;
  nodes: StudioNode[];
  onQueueKindChange: (queueKind: QueueKind | 'auto') => void;
  onClose: () => void;
}

const QUEUE_KINDS: QueueKind[] = ['main', 'microtask', 'macrotask', 'event'];

export const EdgeInspector: React.FC<EdgeInspectorProps> = ({
  edge,
  nodes,
  onQueueKindChange,
  onClose,
}) => {
  const portKind =
    edge.data?.portKind ||
    inferPortKindFromHandle(edge.sourceHandle || edge.targetHandle);
  const source = nodes.find((node) => node.id === edge.source);
  const target = nodes.find((node) => node.id === edge.target);
  const nodeLabel = (node: StudioNode | undefined) =>
    node ? (node.data as { label?: string }).label || node.type : 'Unknown block';
  const isFlow = portKind === 'flow';
  const queueKind = edge.data?.queueKind ?? 'main';

  return (
    <div className="flex h-full flex-col bg-slate-900/90">
      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2.5">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold tracking-wider text-amber-400 uppercase">
            Connection
          </div>
          <div className="flex items-center gap-1 truncate text-xs font-semibold text-slate-100">
            <span className="truncate">{nodeLabel(source)}</span>
            <ArrowRight className="h-3 w-3 shrink-0 text-slate-500" />
            <span className="truncate">{nodeLabel(target)}</span>
          </div>
        </div>
        <button
          onClick={onClose}
          title="Close inspector"
          className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
        <div className="rounded-md border border-slate-800 bg-slate-950/70 p-2.5">
          <div className="mb-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
            Wire signal
          </div>
          <div className="text-slate-200">{PORT_LABELS[portKind]}</div>
        </div>

        {isFlow ? (
          <>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-400">
                Event loop queue
              </label>
              <select
                className="w-full rounded-md border border-slate-700/80 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                value={edge.data?.queueKindMode === 'manual' ? queueKind : 'auto'}
                onChange={(event) =>
                  onQueueKindChange(event.target.value as QueueKind | 'auto')
                }
              >
                <option value="auto">Auto ({QUEUE_LABELS[queueKind]})</option>
                {QUEUE_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {QUEUE_LABELS[kind]}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 rounded-md border border-slate-800 bg-slate-950/70 p-2.5 text-[11px] text-slate-400">
              <span
                className="h-0.5 w-5 shrink-0 rounded-full"
                style={{ backgroundColor: QUEUE_COLORS[queueKind] }}
              />
              Auto detects handlers, async continuations and common timers. Choose a queue to override it.
            </div>
          </>
        ) : (
          <p className="text-[11px] text-slate-500">
            Queue colors apply only to Flow connections.
          </p>
        )}
      </div>
    </div>
  );
};
