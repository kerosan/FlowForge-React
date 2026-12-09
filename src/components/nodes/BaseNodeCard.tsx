import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { PORT_COLORS } from '../../constants/nodeRegistry';
import type { PortKind } from '../../types/flow';

export interface HandleDef {
  id: string;
  label: string;
  kind: PortKind;
}

interface BaseNodeCardProps {
  selected?: boolean;
  title: string;
  badge: string;
  accentColor: string;
  icon: React.ReactNode;
  inputs?: HandleDef[];
  outputs?: HandleDef[];
  bottomOutput?: HandleDef;
  children?: React.ReactNode;
  scopeSize?: { width: number; height: number };
  resizeControl?: React.ReactNode;
}

export const BaseNodeCard: React.FC<BaseNodeCardProps> = ({
  selected,
  title,
  badge,
  accentColor,
  icon,
  inputs = [],
  outputs = [],
  bottomOutput,
  children,
  scopeSize,
  resizeControl,
}) => {
  const maxPorts = Math.max(inputs.length, outputs.length);

  return (
    <div
      className={`${scopeSize ? 'min-w-0 max-w-none' : 'min-w-[232px] max-w-[280px]'} rounded-xl border shadow-xl backdrop-blur transition-all ${
        selected
          ? 'border-indigo-400 ring-2 ring-indigo-500/35 shadow-indigo-950/60'
          : scopeSize
            ? 'border-indigo-400/40'
            : 'border-slate-700/80 hover:border-slate-500/80'
      }`}
      style={
        scopeSize
          ? {
              width: scopeSize.width,
              height: scopeSize.height,
              backgroundColor: 'rgba(15, 23, 42, 0.32)',
              borderStyle: 'dashed',
            }
          : { backgroundColor: 'rgba(15, 23, 42, 0.95)' }
      }
    >
      {/* Header */}
      <div
        className="flex items-center justify-between gap-2 rounded-t-xl border-b border-slate-800 px-3 py-2"
        style={{
          background: `linear-gradient(90deg, ${accentColor}22 0%, rgba(15,23,42,0.4) 100%)`,
        }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span style={{ color: accentColor }} className="shrink-0">
            {icon}
          </span>
          <span className="truncate text-xs font-semibold text-slate-100">
            {title}
          </span>
        </div>
        <span
          className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase"
          style={{
            backgroundColor: `${accentColor}22`,
            color: accentColor,
            border: `1px solid ${accentColor}44`,
          }}
        >
          {badge}
        </span>
      </div>

      {/* Body summary */}
      {children && (
        <div className="border-b border-slate-800/80 px-3 py-2 text-[11px] text-slate-300">
          {children}
        </div>
      )}

      {/* Port rows */}
      {maxPorts > 0 && (
        <div className="flex flex-col gap-1 py-2">
          {Array.from({ length: maxPorts }).map((_, idx) => {
            const inp = inputs[idx];
            const out = outputs[idx];
            return (
              <div
                key={idx}
                className="relative flex min-h-[22px] items-center justify-between px-3 text-[10px]"
              >
                {/* Left Input Handle */}
                {inp ? (
                  <div className="flex items-center gap-1.5">
                    <Handle
                      type="target"
                      position={Position.Left}
                      id={inp.id}
                      style={{
                        background: PORT_COLORS[inp.kind],
                        left: -6,
                      }}
                    />
                    <span
                      className="font-medium"
                      style={{ color: PORT_COLORS[inp.kind] }}
                    >
                      {inp.label}
                    </span>
                  </div>
                ) : (
                  <span />
                )}

                {/* Right Output Handle */}
                {out ? (
                  <div className="flex items-center gap-1.5 text-right">
                    <span
                      className="font-medium"
                      style={{ color: PORT_COLORS[out.kind] }}
                    >
                      {out.label}
                    </span>
                    <Handle
                      type="source"
                      position={Position.Right}
                      id={out.id}
                      style={{
                        background: PORT_COLORS[out.kind],
                        right: -6,
                      }}
                    />
                  </div>
                ) : (
                  <span />
                )}
              </div>
            );
          })}
        </div>
      )}
      {bottomOutput && (
        <div className="relative flex min-h-[22px] items-center justify-end px-3 pb-2 text-[10px]">
          <div className="flex items-center gap-1.5 text-right">
            <span
              className="font-medium"
              style={{ color: PORT_COLORS[bottomOutput.kind] }}
            >
              {bottomOutput.label}
            </span>
            <Handle
              type="source"
              position={Position.Right}
              id={bottomOutput.id}
              style={{
                background: PORT_COLORS[bottomOutput.kind],
                right: -6,
              }}
            />
          </div>
        </div>
      )}
      {resizeControl}
    </div>
  );
};
