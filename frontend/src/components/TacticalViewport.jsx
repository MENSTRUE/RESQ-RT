import React from 'react';
import { Scan, ShieldAlert, Radio } from 'lucide-react';

export default function TacticalViewport({ latestEvent, isStreaming }) {
  const inf = latestEvent?.data?.inference;
  const bbox = inf?.bbox_xyxy || null;
  const priority = latestEvent?.payload?.priority || 'PRIO_NORMAL';

  const colorMap = {
    PRIO_CRITICAL: { stroke: '#f43f5e', bg: 'rgba(244,63,94,0.14)', badge: 'bg-rose-500 text-slate-950' },
    PRIO_HIGH: { stroke: '#f59e0b', bg: 'rgba(245,158,11,0.14)', badge: 'bg-amber-500 text-slate-950' },
    PRIO_NORMAL: { stroke: '#38bdf8', bg: 'rgba(56,189,248,0.14)', badge: 'bg-sky-400 text-slate-950' },
  };
  const theme = colorMap[priority] || colorMap.PRIO_NORMAL;

  // Convert 640x480 coordinates to percentage for responsive overlay
  let boxStyle = null;
  if (bbox && bbox.length === 4) {
    const [x1, y1, x2, y2] = bbox;
    boxStyle = {
      left: `${(x1 / 640) * 100}%`,
      top: `${(y1 / 480) * 100}%`,
      width: `${((x2 - x1) / 640) * 100}%`,
      height: `${((y2 - y1) / 480) * 100}%`,
      borderColor: theme.stroke,
      backgroundColor: theme.bg,
    };
  }

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 shadow-xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
            <Scan className="h-4 w-4 text-sky-400" />
            Tactical Vision & Tensor Projection
          </h2>
          <p className="text-xs text-slate-400">
            Real-time bounding-box telemetry from <code className="font-mono text-sky-400">LightweightCNN</code>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isStreaming && (
            <span className="flex items-center gap-1.5 rounded-md border border-rose-500/30 bg-rose-500/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-rose-400">
              <Radio className="h-3 w-3 animate-pulse" /> LIVE FEED
            </span>
          )}
          <span className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold ${
            inf ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'
          }`}>
            {inf ? 'TARGET LOCKED' : 'STANDBY'}
          </span>
        </div>
      </div>

      {/* Viewport Frame */}
      <div className="tactical-grid relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
        {/* Radar Reticle */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-25">
          <div className="h-44 w-44 rounded-full border border-sky-400/40" />
          <div className="absolute h-24 w-24 rounded-full border border-dashed border-sky-400/30" />
          <div className="absolute h-px w-full bg-sky-400/20" />
          <div className="absolute h-full w-px bg-sky-400/20" />
        </div>

        {/* Bounding Box Overlay */}
        {boxStyle ? (
          <div
            style={boxStyle}
            className="absolute border-2 transition-all duration-300"
          >
            {/* Corner Accents */}
            <span style={{ borderColor: theme.stroke }} className="absolute -left-0.5 -top-0.5 h-3 w-3 border-l-4 border-t-4" />
            <span style={{ borderColor: theme.stroke }} className="absolute -right-0.5 -top-0.5 h-3 w-3 border-r-4 border-t-4" />
            <span style={{ borderColor: theme.stroke }} className="absolute -bottom-0.5 -left-0.5 h-3 w-3 border-b-4 border-l-4" />
            <span style={{ borderColor: theme.stroke }} className="absolute -bottom-0.5 -right-0.5 h-3 w-3 border-b-4 border-r-4" />

            {/* Floating Label */}
            <div className={`absolute -top-7 left-0 flex items-center gap-1.5 whitespace-nowrap rounded px-2 py-0.5 font-mono text-[11px] font-bold shadow ${theme.badge}`}>
              <ShieldAlert className="h-3 w-3" />
              {inf.predicted_label || 'UNKNOWN'} • {((inf.confidence || 0) * 100).toFixed(2)}%
            </div>
          </div>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <Scan className="mb-2 h-8 w-8 text-slate-700" />
            <p className="font-mono text-xs text-slate-500">Awaiting tensor inference event...</p>
            <p className="mt-1 text-[11px] text-slate-600">Dispatch an event or start Live Stream</p>
          </div>
        )}

        {/* HUD Metadata Footer */}
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-md border border-slate-800/80 bg-slate-950/85 px-2.5 py-1 font-mono text-[11px] text-slate-400 backdrop-blur">
          FRAME: 640×480 • SENSOR: QNX-RT-CAM0
        </div>
        <div className="pointer-events-none absolute bottom-3 right-3 rounded-md border border-slate-800/80 bg-slate-950/85 px-2.5 py-1 font-mono text-[11px] text-sky-400 backdrop-blur">
          BBOX: {bbox ? `[${bbox.join(', ')}]` : '[---, ---, ---, ---]'}
        </div>
      </div>
    </div>
  );
}
