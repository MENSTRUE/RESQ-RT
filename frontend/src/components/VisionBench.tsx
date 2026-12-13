import React, { useRef, useState } from 'react';
import { Crosshair, Upload, RotateCcw } from 'lucide-react';
import type { TelemetryRecord } from '../types/api';

interface VisionBenchProps {
  record: TelemetryRecord | null;
  isStreaming: boolean;
}

const DEFAULT_LOOP_VIDEO =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';

export const VisionBench: React.FC<VisionBenchProps> = ({ record, isStreaming }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [videoSrc, setVideoSrc] = useState<string>(DEFAULT_LOOP_VIDEO);
  const [videoError, setVideoError] = useState<boolean>(false);
  const [sourceLabel, setSourceLabel] = useState<string>('LOOP FEED // SAMPLE CLIP');

  const inf = record?.response.inference;
  const bbox = inf?.bbox_xyxy;
  const isCritical = record?.payload.priority === 'PRIO_CRITICAL';
  const boxColor = isCritical ? 'var(--accent)' : 'var(--ok)';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const nextUrl = URL.createObjectURL(file);
    setVideoError(false);
    setVideoSrc(nextUrl);
    setSourceLabel(`LOCAL LOOP // ${file.name.slice(0, 22)}`);
  };

  const handleReset = () => {
    setVideoError(false);
    setVideoSrc(DEFAULT_LOOP_VIDEO);
    setSourceLabel('LOOP FEED // SAMPLE CLIP');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const boxStyle =
    bbox && bbox.length === 4 && inf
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

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          {isStreaming && (
            <span className="rounded-control bg-[var(--accent)] px-2 py-0.5 font-semibold text-[var(--accent-ink)]">
              STREAM ACTIVE
            </span>
          )}
          <span className="rounded-control border border-[var(--line)] px-2 py-0.5 text-[var(--muted)]">
            {sourceLabel}
          </span>

          <input
            ref={fileInputRef}
            type="file"
            accept="video/mp4,video/webm,video/ogg"
            onChange={handleFileChange}
            className="sr-only"
            id="local-loop-video"
          />
          <label
            htmlFor="local-loop-video"
            className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-control border border-[var(--line-strong)] bg-[var(--surface-alt)] px-2 py-0.5 text-[var(--ink)] hover:border-[var(--accent)]"
          >
            <Upload className="h-3 w-3" aria-hidden="true" />
            Load Video
          </label>

          {sourceLabel !== 'LOOP FEED // SAMPLE CLIP' && (
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset to default looping clip"
              className="inline-flex min-h-[30px] items-center gap-1 rounded-control border border-[var(--line)] px-2 py-0.5 text-[var(--muted)] hover:text-[var(--ink)]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="bench-grid relative aspect-[4/3] w-full overflow-hidden rounded-control border border-[var(--line-strong)] bg-[var(--bg)]">
        {!videoError ? (
          <video
            key={videoSrc}
            src={videoSrc}
            autoPlay
            loop
            muted
            playsInline
            onError={() => setVideoError(true)}
            className="h-full w-full object-cover opacity-85"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
            <p className="font-mono text-xs font-semibold uppercase text-[var(--ink)]">
              Video Stream Unavailable — Coordinate Grid Active
            </p>
            <p className="mt-1 max-w-xs text-xs text-[var(--muted)]">
              Click Load Video to attach a local MP4/WebM clip for looping overlay.
            </p>
          </div>
        )}

        {boxStyle && inf && (
          <div
            style={boxStyle}
            className="pointer-events-none absolute border-2 transition-all duration-200"
          >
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

            <div
              style={{ backgroundColor: boxColor }}
              className="absolute -top-6 left-0 whitespace-nowrap px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-ink)] tabular"
            >
              {inf.predicted_label ?? 'OBJ'} · {(inf.confidence * 100).toFixed(2)}%
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute bottom-2 left-2 rounded-control bg-[var(--bg)]/85 px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)]">
          0,0 — 640×480 OVERLAY
        </div>
        <div className="pointer-events-none absolute bottom-2 right-2 rounded-control bg-[var(--bg)]/85 px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink)] tabular">
          {bbox ? `[${bbox.join(', ')}]` : '[—, —, —, —]'}
        </div>
      </div>
    </section>
  );
};
