import React, { useEffect, useRef } from 'react';
import { Crosshair } from 'lucide-react';
import type { TelemetryRecord } from '../types/api';

interface VisionBenchProps {
  record: TelemetryRecord | null;
  isStreaming: boolean;
}

export const VisionBench: React.FC<VisionBenchProps> = ({ record, isStreaming }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inf = record?.response.inference;
  const bbox = inf?.bbox_xyxy;
  const isCritical = record?.payload.priority === 'PRIO_CRITICAL';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const styles = getComputedStyle(document.documentElement);
    const bgCol = styles.getPropertyValue('--bg').trim() || '#111210';
    const surfaceAlt = styles.getPropertyValue('--surface-alt').trim() || '#22241f';
    const inkCol = styles.getPropertyValue('--ink').trim() || '#efede6';
    const mutedCol = styles.getPropertyValue('--muted').trim() || '#9a988d';
    const lineCol = styles.getPropertyValue('--line').trim() || '#2f312b';
    const lineStrong = styles.getPropertyValue('--line-strong').trim() || '#5c5e54';
    const accentCol = styles.getPropertyValue('--accent').trim() || '#e8532f';
    const accentInk = styles.getPropertyValue('--accent-ink').trim() || '#111210';
    const okCol = styles.getPropertyValue('--ok').trim() || '#38b76c';

    const W = 640;
    const H = 480;
    ctx.clearRect(0, 0, W, H);

    // 1. Base scene background
    ctx.fillStyle = bgCol;
    ctx.fillRect(0, 0, W, H);

    // 2. Ground deck & perspective corridor lines (industrial rescue lane)
    const horizonY = 235;
    ctx.fillStyle = surfaceAlt;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(0, horizonY, W, H - horizonY);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = lineCol;
    ctx.lineWidth = 1;

    // Perspective floor guide lines
    const vanishX = 320;
    for (let x = -320; x <= 960; x += 80) {
      ctx.beginPath();
      ctx.moveTo(vanishX + (x - vanishX) * 0.25, horizonY);
      ctx.lineTo(x, H);
      ctx.stroke();
    }

    // Horizontal depth lines on ground
    for (let y = horizonY + 28; y < H; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Horizon rule
    ctx.strokeStyle = lineStrong;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(W, horizonY);
    ctx.stroke();

    // 3. Structural landmarks along corridor (gantry posts & barriers)
    const posts = [
      { x: 78, top: 96, bot: 268, w: 10 },
      { x: 552, top: 96, bot: 268, w: 10 },
      { x: 185, top: 158, bot: 244, w: 6 },
      { x: 449, top: 158, bot: 244, w: 6 },
    ];
    for (const p of posts) {
      ctx.fillStyle = surfaceAlt;
      ctx.strokeStyle = lineStrong;
      ctx.lineWidth = 1.5;
      ctx.fillRect(p.x, p.top, p.w, p.bot - p.top);
      ctx.strokeRect(p.x, p.top, p.w, p.bot - p.top);
    }

    // Overhead beam line
    ctx.strokeStyle = lineCol;
    ctx.beginPath();
    ctx.moveTo(78, 108);
    ctx.lineTo(562, 108);
    ctx.stroke();

    // 4. Coordinate grid overlay (every 80px X, 60px Y)
    ctx.strokeStyle = lineCol;
    ctx.globalAlpha = 0.55;
    for (let gx = 80; gx < W; gx += 80) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
      ctx.stroke();
    }
    for (let gy = 60; gy < H; gy += 60) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 5. Draw bounding box projection when inference event is present
    if (bbox && bbox.length === 4 && inf) {
      const [x1, y1, x2, y2] = bbox;
      const bw = Math.max(8, x2 - x1);
      const bh = Math.max(8, y2 - y1);
      const boxColor = isCritical ? accentCol : okCol;

      // Subtle silhouette figure inside box so operator sees spatial context
      const cx = x1 + bw * 0.5;
      const headR = Math.max(8, Math.min(20, bw * 0.11));
      const headY = y1 + bh * 0.24;
      ctx.fillStyle = inkCol;
      ctx.globalAlpha = 0.16;
      ctx.beginPath();
      ctx.arc(cx, headY, headR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - bw * 0.18, headY + headR + 4, bw * 0.36, bh * 0.45);
      ctx.globalAlpha = 1;

      // Box fill & border
      ctx.fillStyle = boxColor;
      ctx.globalAlpha = 0.12;
      ctx.fillRect(x1, y1, bw, bh);
      ctx.globalAlpha = 1;

      ctx.strokeStyle = boxColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(x1, y1, bw, bh);

      // Corner brackets
      const c = 14;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1 + c); ctx.lineTo(x1, y1); ctx.lineTo(x1 + c, y1);
      ctx.moveTo(x2 - c, y1); ctx.lineTo(x2, y1); ctx.lineTo(x2, y1 + c);
      ctx.moveTo(x1, y2 - c); ctx.lineTo(x1, y2); ctx.lineTo(x1 + c, y2);
      ctx.moveTo(x2 - c, y2); ctx.lineTo(x2, y2); ctx.lineTo(x2, y2 - c);
      ctx.stroke();

      // Label tag above box
      const tag = `${inf.predicted_label ?? 'OBJ'} · ${(inf.confidence * 100).toFixed(2)}%`;
      ctx.font = '600 13px "JetBrains Mono", monospace';
      const tagW = ctx.measureText(tag).width + 14;
      const tagY = y1 >= 26 ? y1 - 24 : y1 + 4;
      ctx.fillStyle = boxColor;
      ctx.fillRect(x1, tagY, tagW, 22);
      ctx.fillStyle = accentInk;
      ctx.fillText(tag, x1 + 7, tagY + 15);
    }

    // 6. Corner coordinate labels
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillStyle = mutedCol;
    ctx.fillText('0,0', 10, 18);
    ctx.fillText('640,0', W - 46, 18);
    ctx.fillText('0,480', 10, H - 10);
    ctx.fillText('640,480', W - 54, H - 10);
  }, [record, isStreaming, bbox, inf, isCritical]);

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
            CAM0 // CORRIDOR & TENSOR PROJECTION
          </span>
        </div>
      </div>

      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-control border border-[var(--line-strong)] bg-[var(--bg)]">
        <canvas
          ref={canvasRef}
          width={640}
          height={480}
          className="h-full w-full block"
        />
        {!inf && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[var(--bg)]/45 p-4 text-center">
            <p className="font-mono text-xs font-semibold uppercase text-[var(--ink)]">
              Corridor Scene Ready — No Active Target Lock
            </p>
            <p className="mt-1 max-w-xs text-xs text-[var(--muted)]">
              Dispatch an event or toggle Live Stream to project <code className="font-mono">bbox_xyxy</code> onto the sensor frame.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
