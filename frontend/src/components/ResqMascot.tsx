import React from 'react';
import type { PriorityLevel } from '../types/api';

export type MascotState = 'standby' | 'busy' | 'critical' | 'locked' | 'fault';

interface ResqMascotProps {
  state: MascotState;
  priority?: PriorityLevel;
  label?: string | null;
  onPing: () => void;
}

const STATUS_META: Record<MascotState, { code: string; caption: string; visorColor: string }> = {
  standby: {
    code: 'UNIT-08 // READY',
    caption: 'Click unit to run gateway ping',
    visorColor: 'var(--muted)',
  },
  busy: {
    code: 'UNIT-08 // INFER',
    caption: 'Executing tensor forward pass...',
    visorColor: 'var(--warn)',
  },
  critical: {
    code: 'UNIT-08 // PRIO_CRIT',
    caption: 'Hard real-time target locked',
    visorColor: 'var(--accent)',
  },
  locked: {
    code: 'UNIT-08 // LOCKED',
    caption: 'Telemetry verified & acquired',
    visorColor: 'var(--ok)',
  },
  fault: {
    code: 'UNIT-08 // FAULT',
    caption: 'Gateway unreachable — click to retry',
    visorColor: 'var(--danger)',
  },
};

export const ResqMascot: React.FC<ResqMascotProps> = ({ state, label, onPing }) => {
  const meta = STATUS_META[state];

  return (
    <button
      type="button"
      onClick={onPing}
      aria-label={`RESQ-08 field unit mascot, status ${meta.code}. Activate to re-check API health.`}
      className="group flex items-center gap-3 rounded-panel border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-left transition-colors hover:border-[var(--line-strong)]"
    >
      {/* Technical Stencil SVG Mascot: RESQ-08 Autonomous Rescue Rover */}
      <svg
        width="46"
        height="46"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Antenna & Beacon */}
        <line x1="32" y1="6" x2="32" y2="15" stroke="var(--ink)" strokeWidth="2.2" />
        <circle
          cx="32"
          cy="6"
          r="3"
          fill={state === 'critical' || state === 'fault' ? meta.visorColor : 'var(--surface)'}
          stroke="var(--ink)"
          strokeWidth="2"
        />

        {/* Chassis Head */}
        <rect
          x="12"
          y="15"
          width="40"
          height="28"
          rx="3"
          fill="var(--surface-alt)"
          stroke="var(--ink)"
          strokeWidth="2.2"
        />

        {/* Side Sensor Ears */}
        <rect x="7" y="22" width="5" height="14" rx="1" fill="var(--ink)" />
        <rect x="52" y="22" width="5" height="14" rx="1" fill="var(--ink)" />

        {/* Visor Recess */}
        <rect
          x="17"
          y="21"
          width="30"
          height="13"
          rx="1.5"
          fill="var(--bg)"
          stroke="var(--line-strong)"
          strokeWidth="1.5"
        />

        {/* Dynamic Visor Expression */}
        {state === 'fault' ? (
          <g stroke={meta.visorColor} strokeWidth="2.2" strokeLinecap="square">
            <line x1="23" y1="24.5" x2="28" y2="30.5" />
            <line x1="28" y1="24.5" x2="23" y2="30.5" />
            <line x1="36" y1="24.5" x2="41" y2="30.5" />
            <line x1="41" y1="24.5" x2="36" y2="30.5" />
          </g>
        ) : state === 'critical' ? (
          <g>
            <rect x="20" y="24" width="24" height="7" fill={meta.visorColor} opacity="0.2" />
            <circle cx="32" cy="27.5" r="3.5" stroke={meta.visorColor} strokeWidth="2" />
            <line x1="21" y1="27.5" x2="27" y2="27.5" stroke={meta.visorColor} strokeWidth="1.8" />
            <line x1="37" y1="27.5" x2="43" y2="27.5" stroke={meta.visorColor} strokeWidth="1.8" />
          </g>
        ) : state === 'busy' ? (
          <g fill={meta.visorColor}>
            <rect x="21" y="26" width="5" height="3" />
            <rect x="29.5" y="26" width="5" height="3" />
            <rect x="38" y="26" width="5" height="3" />
          </g>
        ) : (
          <g fill={meta.visorColor}>
            <rect x="22" y="25" width="7" height="5" rx="0.8" />
            <rect x="35" y="25" width="7" height="5" rx="0.8" />
          </g>
        )}

        {/* Chassis Serial Vent */}
        <line x1="22" y1="38.5" x2="42" y2="38.5" stroke="var(--muted)" strokeWidth="1.8" strokeDasharray="3 2" />

        {/* Articulated Treads / Legs */}
        <rect x="14" y="45" width="12" height="11" rx="2" fill="var(--surface-alt)" stroke="var(--ink)" strokeWidth="2" />
        <rect x="38" y="45" width="12" height="11" rx="2" fill="var(--surface-alt)" stroke="var(--ink)" strokeWidth="2" />
        <line x1="16" y1="49" x2="24" y2="49" stroke="var(--muted)" strokeWidth="1.5" />
        <line x1="16" y1="52.5" x2="24" y2="52.5" stroke="var(--muted)" strokeWidth="1.5" />
        <line x1="40" y1="49" x2="48" y2="49" stroke="var(--muted)" strokeWidth="1.5" />
        <line x1="40" y1="52.5" x2="48" y2="52.5" stroke="var(--muted)" strokeWidth="1.5" />
        <line x1="26" y1="49" x2="38" y2="49" stroke="var(--ink)" strokeWidth="2" />
      </svg>

      <div className="min-w-0">
        <div className="flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-[var(--ink)]">
          <span>{meta.code}</span>
          {label && (
            <span className="rounded-control bg-[var(--surface-alt)] px-1.5 py-0.5 text-[10px] text-[var(--accent)]">
              {label}
            </span>
          )}
        </div>
        <p className="mt-0.5 truncate text-xs text-[var(--muted)]">{meta.caption}</p>
      </div>
    </button>
  );
};
