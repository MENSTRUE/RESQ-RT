import React from 'react';
import { Crosshair } from 'lucide-react';
import type { TelemetryRecord } from '../types/api';

interface VisionBenchProps {
  record: TelemetryRecord | null;
  isStreaming: boolean;
}

export const VisionBench: React.FC<VisionBenchProps> = ({ record, isStreaming }) => {
  const inf = record?.response.inference;
  const bbox = inf?.bbox_xyxy;
  const isCritical = record?.payload.priority === 'PRIO_CRITICAL';
  const boxColor = isCritical ? 'var(--accent)' : 'var(--ok)';

  const boxStyle = bbox
    ? {
        left: `${(bbox[0] / 640) * 100}%`,
        top: `${(bbox[1] / 480) * 100}%`,
        width: `${((bbox[2] - bbox[0]) / 640) * 100}%`,
        height: `${((bbox[3] - bbox[1]) / 480) * 100}%`,
        borderColor: boxColor,
      }
    : null;

  return (
    <section
      aria-label="Sensor Bounding Box Projection"
      className="rounded-panel border border-[var(--line)] bg-[var(--surface)] p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Crosshair className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <h3 className="font-display text-lg font-bold uppercase tracking-wide text-[var(--ink)]">
            Calibrated Sensor Viewport (640×480)
          </h3>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          {isStreaming && (
            <span className="rounded-control bg-[var(--accent)] px-2 py-0.5 font-semibold text-[var(--accent-ink)]">
              STREAM ACTIVE
            </span>
          )}
          <span className="rounded-control border border-[var(--line)] px-2 py-0.5 text-[var(--muted)]">
            CAM0 // TENSOR PROJECTION
          </span>
        </div>
      </div>

      {/* Calibrated Grid Canvas */}
      <div className="bench-grid relative aspect-[4/3] w-full overflow-hidden rounded-control border border-[var(--line-strong)] bg-[var(--bg)]">
        {/* Axis Ruler Ticks */}
        <div className="pointer-events-none absolute left-2 top-2 font-mono text-[10px] text-[var(--muted)]">
          0,0
        </div>
        <div className="pointer-events-none absolute right-2 top-2 font-mono text-[10px] text-[var(--muted)]">
          640,0
        </div>
        <div className="pointer-events-none absolute bottom-2 left-2 font-mono text-[10px] text-[var(--muted)]">
          0,480
        </div>
        <div className="pointer-events-none absolute bottom-2 right-2 font-mono text-[10px] text-[var(--muted)]">
          640,480
        </div>

        {/* Center Optical Reticle */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-30">
          <div className="h-px w-full bg-[var(--line-strong)]" />
          <div className="absolute h-full w-px bg-[var(--line-strong)]" />
          <div className="absolute h-28 w-28 rounded-full border border-[var(--line-strong)]" />
        </div>

        {/* Bounding Box Overlay */}
        {boxStyle && inf ? (
          <div
            style={boxStyle}
            className="absolute border-2 transition-all duration-200"
          >
            {/* Corner Brackets */}
            <span
              style={{ borderColor: boxColor }}
              className="absolute -left-0.5 -top-0.5 h-3 w-3 border-l-[3px] border-t-[3px]"
            />
            <span
              style={{ borderColor: boxColor }}
              className="absolute -right-0.5 -top-0.5 h-3 w-3 border-r-[3px] border-t-[3px]"
            />
            <span
              style={{ borderColor: boxColor }}
              className="absolute -bottom-0.5 -left-0.5 h-3 w-3 border-b-[3px] border-l-[3px]"
            />
            <span
              style={{ borderColor: boxColor }}
              className="absolute -bottom-0.5 -right-0.5 h-3 w-3 border-b-[3px] border-r-[3px]"
            />

            {/* Coordinate & Class Tag */}
            <div
              style={{ backgroundColor: boxColor }}
              className="absolute -top-6 left-0 whitespace-nowrap px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-ink)] tabular"
            >
              {inf.predicted_label ?? 'OBJ'} · {(inf.confidence * 100).toFixed(2)}%
            </div>
          </div>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
            <p className="font-mono text-xs font-semibold uppercase text-[var(--muted)]">
              Viewport Ready — No Bounding Box Projected
            </p>
            <p className="mt-1 max-w-xs text-xs text-[var(--muted)]">
              Dispatch an event or toggle Live Stream to project live <code className="font-mono">bbox_xyxy</code> coordinates.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
