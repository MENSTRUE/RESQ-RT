import React, { useRef, useState } from 'react';
import { Crosshair, Upload, RotateCcw, Cpu } from 'lucide-react';
import type { TelemetryRecord } from '../types/api';

interface VisionBenchProps {
  record: TelemetryRecord | null;
  isStreaming: boolean;
  inferring: boolean;
  onPredictImage: (filename: string, base64DataUrl: string) => Promise<void>;
}

type MediaKind = 'image' | 'video';

export const VisionBench: React.FC<VisionBenchProps> = ({
  record,
  isStreaming,
  inferring,
  onPredictImage,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [mediaSrc, setMediaSrc] = useState<string | null>(null);
  const [mediaKind, setMediaKind] = useState<MediaKind>('image');
  const [mediaError, setMediaError] = useState<boolean>(false);
  const [sourceLabel, setSourceLabel] = useState<string>('NO FRAME LOADED');
  const [loadedFilename, setLoadedFilename] = useState<string>('frame.jpg');
  const [lastImageDataUrl, setLastImageDataUrl] = useState<string | null>(null);

  const inf = record?.response.inference;
  const isCritical = record?.payload.priority === 'PRIO_CRITICAL';

  const captureVideoFrame = (): string | null => {
    const vid = videoRef.current;
    if (!vid || vid.videoWidth === 0 || vid.videoHeight === 0) return null;
    const canvas = document.createElement('canvas');
    canvas.width = vid.videoWidth;
    canvas.height = vid.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.9);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const nextUrl = URL.createObjectURL(file);
    const kind: MediaKind = file.type.startsWith('video/') ? 'video' : 'image';
    setMediaError(false);
    setMediaKind(kind);
    setMediaSrc(nextUrl);
    setLoadedFilename(file.name);
    setSourceLabel(`${kind.toUpperCase()} // ${file.name.slice(0, 24)}`);

    if (kind === 'image') {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setLastImageDataUrl(reader.result);
          void onPredictImage(file.name, reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setLastImageDataUrl(null);
    }
  };

  const handleInferCurrentFrame = () => {
    if (mediaKind === 'image' && lastImageDataUrl) {
      void onPredictImage(loadedFilename, lastImageDataUrl);
      return;
    }
    if (mediaKind === 'video') {
      const frameUrl = captureVideoFrame();
      if (frameUrl) {
        void onPredictImage(loadedFilename, frameUrl);
      }
    }
  };

  const handleClearMedia = () => {
    setMediaError(false);
    setMediaSrc(null);
    setLastImageDataUrl(null);
    setSourceLabel('NO FRAME LOADED');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <section
      aria-label="Sensor Frame and Classification HUD"
      className="rounded-panel border border-[var(--line)] bg-[var(--surface)] p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Crosshair className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <h3 className="font-display text-lg font-bold uppercase tracking-wide text-[var(--ink)]">
            Sensor Frame &amp; Classification HUD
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
            accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/ogg"
            onChange={handleFileChange}
            className="sr-only"
            id="local-media-frame"
          />
          <label
            htmlFor="local-media-frame"
            className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-control border border-[var(--line-strong)] bg-[var(--surface-alt)] px-2 py-0.5 text-[var(--ink)] hover:border-[var(--accent)]"
          >
            <Upload className="h-3 w-3" aria-hidden="true" />
            Load Frame
          </label>

          {mediaSrc && (
            <>
              <button
                type="button"
                disabled={inferring}
                onClick={handleInferCurrentFrame}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-control bg-[var(--accent)] px-2 py-0.5 font-semibold text-[var(--accent-ink)] hover:opacity-90 disabled:opacity-50"
              >
                <Cpu className="h-3 w-3" aria-hidden="true" />
                {inferring ? 'Inferring...' : 'Infer Frame'}
              </button>

              <button
                type="button"
                onClick={handleClearMedia}
                aria-label="Clear loaded frame"
                className="inline-flex min-h-[30px] items-center gap-1 rounded-control border border-[var(--line)] px-2 py-0.5 text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Clear
              </button>
            </>
          )}
        </div>
      </div>

      <div className="bench-grid relative aspect-[4/3] w-full overflow-hidden rounded-control border border-[var(--line-strong)] bg-[var(--bg)]">
        {mediaSrc && !mediaError ? (
          mediaKind === 'video' ? (
            <video
              ref={videoRef}
              key={mediaSrc}
              src={mediaSrc}
              autoPlay
              loop
              muted
              playsInline
              onLoadedData={() => {
                const frameUrl = captureVideoFrame();
                if (frameUrl) void onPredictImage(loadedFilename, frameUrl);
              }}
              onError={() => setMediaError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <img
              key={mediaSrc}
              src={mediaSrc}
              alt={sourceLabel}
              onError={() => setMediaError(true)}
              className="h-full w-full object-cover"
            />
          )
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
            <p className="font-mono text-xs font-semibold uppercase text-[var(--ink)]">
              {mediaError ? 'Unable to Render Selected File' : 'Sensor Frame Standby'}
            </p>
            <p className="mt-1 max-w-xs text-xs text-[var(--muted)]">
              Click Load Frame to select a dataset JPG/PNG/MP4 frame and execute live LightweightCNN inference via POST /predict.
            </p>
          </div>
        )}

        {/* Honest Classification Telemetry HUD */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line-strong)] bg-[var(--bg)]/90 px-3 py-2 font-mono text-[11px]">
          {inferring ? (
            <>
              <span className="font-semibold text-[var(--accent)]">
                RUNNING LIGHTWEIGHTCNN INFERENCE ON FRAME...
              </span>
              <span className="text-[var(--muted)]">POST /predict</span>
            </>
          ) : inf && record ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-control px-1.5 py-0.5 font-semibold ${
                    isCritical
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'bg-[var(--ok)] text-[var(--accent-ink)]'
                  }`}
                >
                  {record.payload.priority}
                </span>
                <span className="font-semibold text-[var(--ink)]">
                  CLASS: {inf.predicted_label ?? 'UNCLASSIFIED'}
                </span>
                <span className="text-[var(--muted)] tabular">
                  ({(inf.confidence * 100).toFixed(2)}%)
                </span>
              </div>
              <span className="text-[var(--ok)]">{inf.model_source}</span>
            </>
          ) : (
            <>
              <span className="text-[var(--muted)]">STATUS: LOAD FRAME FOR REAL CNN INFERENCE</span>
              <span className="text-[var(--muted)]">POST /predict · 10-CLASS</span>
            </>
          )}
        </div>
      </div>
    </section>
  );
};