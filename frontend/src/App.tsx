import React, { useEffect, useRef, useState } from 'react';
import { Moon, Sun, Radio, RefreshCw, Terminal, CheckCircle2, XCircle } from 'lucide-react';
import {
  API_BASE,
  dispatchTelemetryEvent,
  getDebugModel,
  getHealth,
  getModelMetrics,
  predictImageFrame,
} from './services/resqApi';
import type {
  DebugModelResponse,
  EventRequestPayload,
  ModelMetricsResponse,
  PriorityLevel,
  TelemetryRecord,
} from './types/api';
import { ResqMascot, type MascotState } from './components/ResqMascot';
import { VerdictPlate } from './components/VerdictPlate';
import { VisionBench } from './components/VisionBench';
import { EventConsole } from './components/EventConsole';
import { TelemetryTable } from './components/TelemetryTable';

type TabId = 'bench' | 'diagnostics' | 'qnx';

export default function App() {
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia('(prefers-color-scheme: light)').matches;
  });
  const [tab, setTab] = useState<TabId>('bench');
  const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [metrics, setMetrics] = useState<ModelMetricsResponse | null>(null);
  const [debugModel, setDebugModel] = useState<DebugModelResponse | null>(null);
  const [diagError, setDiagError] = useState<string | null>(null);

  const [records, setRecords] = useState<TelemetryRecord[]>([]);
  const [selected, setSelected] = useState<TelemetryRecord | null>(null);
  const [dispatching, setDispatching] = useState(false);
  const [dispatchError, setDispatchError] = useState<string | null>(null);

  const [isStreaming, setIsStreaming] = useState(false);
  const streamTimer = useRef<number | null>(null);
  const streamSeq = useRef<number>(100);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const refreshDiagnostics = async () => {
    setApiStatus('checking');
    setDiagError(null);
    try {
      const [h, m, d] = await Promise.all([
        getHealth(),
        getModelMetrics(),
        getDebugModel(),
      ]);
      setApiStatus(h.status === 'ok' ? 'online' : 'offline');
      setMetrics(m);
      setDebugModel(d);
    } catch (err) {
      setApiStatus('offline');
      setDiagError(err instanceof Error ? err.message : 'Unable to reach RESQ-RT Gateway.');
    }
  };

  useEffect(() => {
    refreshDiagnostics();
    return () => {
      if (streamTimer.current) window.clearInterval(streamTimer.current);
    };
  }, []);

  const handleDispatch = async (payload: EventRequestPayload) => {
    setDispatching(true);
    setDispatchError(null);
    try {
      const { response, rttMs } = await dispatchTelemetryEvent(payload);
      const record: TelemetryRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toLocaleTimeString('en-GB', { hour12: false }),
        payload,
        response,
        rttMs,
      };
      setRecords((prev) => [record, ...prev].slice(0, 50));
      setSelected(record);
      setApiStatus('online');
    } catch (err) {
      setDispatchError(err instanceof Error ? err.message : 'Dispatch failed.');
    } finally {
      setDispatching(false);
    }
  };

  const handlePredictImage = async (filename: string, base64DataUrl: string) => {
    setDispatching(true);
    setDispatchError(null);
    streamSeq.current += 1;
    const nextSeq = streamSeq.current;
    try {
      const { response, rttMs } = await predictImageFrame({
        image_base64: base64DataUrl,
        seq_id: nextSeq,
        priority: 'PRIO_CRITICAL',
        filename,
      });
      const record: TelemetryRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toLocaleTimeString('en-GB', { hour12: false }),
        payload: {
          seq_id: nextSeq,
          priority: 'PRIO_CRITICAL',
          confidence: response.inference.confidence,
        },
        response,
        rttMs,
      };
      setRecords((prev) => [record, ...prev].slice(0, 50));
      setSelected(record);
      setApiStatus('online');
    } catch (err) {
      setDispatchError(err instanceof Error ? err.message : 'Image inference failed.');
    } finally {
      setDispatching(false);
    }
  };

  const toggleStream = () => {
    if (isStreaming) {
      if (streamTimer.current) window.clearInterval(streamTimer.current);
      streamTimer.current = null;
      setIsStreaming(false);
      return;
    }
    setIsStreaming(true);
    const priorities: PriorityLevel[] = ['PRIO_CRITICAL', 'PRIO_HIGH', 'PRIO_NORMAL'];
    const tick = () => {
      streamSeq.current += 1;
      void handleDispatch({
        seq_id: streamSeq.current,
        priority: priorities[streamSeq.current % priorities.length],
        confidence: Number((0.92 + Math.random() * 0.075).toFixed(4)),
      });
    };
    tick();
    streamTimer.current = window.setInterval(tick, 1800);
  };

  const activeRecord = selected ?? records[0] ?? null;

  const mascotState: MascotState =
    apiStatus === 'offline'
      ? 'fault'
      : dispatching
      ? 'busy'
      : activeRecord?.payload.priority === 'PRIO_CRITICAL'
      ? 'critical'
      : activeRecord
      ? 'locked'
      : 'standby';

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* Top Instrument Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--line-strong)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Brand + Mascot */}
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-2xl font-bold uppercase leading-none tracking-tight text-[var(--ink)]">
                  RESQ-RT
                </h1>
                <span className="rounded-control border border-[var(--line-strong)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--ink)]">
                  QNX 8.0 BENCH
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-[var(--muted)]">
                {API_BASE.replace(/^https?:\/\//, '')}
              </p>
            </div>

            <ResqMascot
              state={mascotState}
              label={activeRecord?.response.inference.predicted_label}
              onPing={refreshDiagnostics}
            />
          </div>

          {/* Navigation + Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <nav aria-label="Primary sections" className="flex border border-[var(--line)] bg-[var(--bg)] p-0.5">
              {(
                [
                  { id: 'bench', label: 'Telemetry Bench' },
                  { id: 'diagnostics', label: 'Model Diagnostics' },
                  { id: 'qnx', label: 'QNX 8.0 Spec' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  aria-current={tab === item.id ? 'page' : undefined}
                  className={`min-h-[38px] px-3 text-xs font-medium transition-colors ${
                    tab === item.id
                      ? 'bg-[var(--ink)] font-semibold text-[var(--bg)]'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <button
              type="button"
              onClick={toggleStream}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-control border px-3 font-mono text-xs font-semibold transition-colors ${
                isStreaming
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border-[var(--line-strong)] bg-[var(--surface-alt)] text-[var(--ink)] hover:border-[var(--accent)]'
              }`}
            >
              <Radio className="h-3.5 w-3.5" aria-hidden="true" />
              {isStreaming ? 'Stop Stream' : 'Live Stream'}
            </button>

            <div
              role="status"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-control border border-[var(--line)] bg-[var(--bg)] px-3 font-mono text-xs"
            >
              {apiStatus === 'online' ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok)]" aria-hidden="true" />
                  <span className="font-semibold text-[var(--ok)]">ONLINE</span>
                </>
              ) : apiStatus === 'checking' ? (
                <span className="text-[var(--muted)]">CHECKING...</span>
              ) : (
                <>
                  <XCircle className="h-3.5 w-3.5 text-[var(--danger)]" aria-hidden="true" />
                  <span className="font-semibold text-[var(--danger)]">OFFLINE</span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-control border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--line-strong)]"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1380px] space-y-6 px-4 py-6 sm:px-6">
        {/* Compact Specification Ribbon (Real API Metrics Only) */}
        <section
          aria-label="Active Model Specification"
          className="grid grid-cols-2 divide-y divide-[var(--line)] rounded-panel border border-[var(--line)] bg-[var(--surface)] sm:grid-cols-4 sm:divide-x sm:divide-y-0"
        >
          <div className="p-3.5">
            <div className="font-mono text-[11px] uppercase text-[var(--muted)]">Checkpoint Arch</div>
            <div className="mt-1 font-mono text-sm font-semibold text-[var(--ink)]">
              {metrics?.model_arch ?? '—'} {metrics?.num_classes ? `(${metrics.num_classes} cls)` : ''}
            </div>
          </div>
          <div className="p-3.5">
            <div className="font-mono text-[11px] uppercase text-[var(--muted)]">Avg Inference / Sample</div>
            <div className="mt-1 font-mono text-sm font-semibold text-[var(--ink)] tabular">
              {metrics?.avg_inference_ms_per_sample != null
                ? `${metrics.avg_inference_ms_per_sample} ms`
                : '—'}
            </div>
          </div>
          <div className="p-3.5">
            <div className="font-mono text-[11px] uppercase text-[var(--muted)]">Val Accuracy / Macro F1</div>
            <div className="mt-1 font-mono text-sm font-semibold text-[var(--ink)] tabular">
              {metrics?.best_val_accuracy != null
                ? `${(metrics.best_val_accuracy * 100).toFixed(1)}% / ${metrics.macro_f1 ?? '—'}`
                : '—'}
            </div>
          </div>
          <div className="p-3.5">
            <div className="font-mono text-[11px] uppercase text-[var(--muted)]">Tensor Checkpoint</div>
            <div className="mt-1 font-mono text-sm font-semibold tabular">
              {debugModel ? (
                <span className={debugModel.loaded ? 'text-[var(--ok)]' : 'text-[var(--danger)]'}>
                  {debugModel.loaded ? 'LOADED (resq_rt_best.pt)' : 'NOT LOADED'}
                </span>
              ) : (
                <span className="text-[var(--muted)]">Checking...</span>
              )}
            </div>
          </div>
        </section>

        {diagError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-panel border border-[var(--danger)] bg-[var(--surface)] px-4 py-3 text-sm"
          >
            <span className="text-[var(--danger)]">{diagError}</span>
            <button
              type="button"
              onClick={refreshDiagnostics}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-control border border-[var(--line-strong)] px-3 font-mono text-xs font-semibold text-[var(--ink)]"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Retry Connection
            </button>
          </div>
        )}

        {tab === 'bench' && (
          <>
            {/* Signature Verdict Plate */}
            <VerdictPlate record={activeRecord} loading={dispatching} />

            {/* Asymmetric 1.6fr : 1fr Operations Grid */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
              <div className="space-y-6">
                <VisionBench
                  record={activeRecord}
                  isStreaming={isStreaming}
                  inferring={dispatching}
                  onPredictImage={handlePredictImage}
                />
                <TelemetryTable
                  records={records}
                  selectedId={activeRecord?.id ?? null}
                  onSelect={(rec) => setSelected(rec)}
                  onClear={() => {
                    setRecords([]);
                    setSelected(null);
                  }}
                />
              </div>

              <div className="space-y-6">
                <EventConsole
                  onDispatch={handleDispatch}
                  loading={dispatching}
                  error={dispatchError}
                />

                {/* Raw Payload Inspector */}
                <section
                  aria-label="Raw JSON Payload Inspector"
                  className="rounded-panel border border-[var(--line)] bg-[var(--surface)] p-4"
                >
                  <div className="mb-2.5 flex items-center justify-between border-b border-[var(--line)] pb-2">
                    <h3 className="flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide text-[var(--ink)]">
                      <Terminal className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                      Raw Tensor Payload
                    </h3>
                    <span className="font-mono text-[11px] text-[var(--muted)]">application/json</span>
                  </div>
                  <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-control border border-[var(--line)] bg-[var(--bg)] p-3 font-mono text-xs leading-relaxed text-[var(--ink)]">
                    {activeRecord
                      ? JSON.stringify(activeRecord.response, null, 2)
                      : 'Load a frame or dispatch an event to inspect the exact JSON response returned by the gateway.'}
                  </pre>
                </section>
              </div>
            </div>
          </>
        )}

        {tab === 'diagnostics' && (
          <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-panel border border-[var(--line)] bg-[var(--surface)] p-4">
              <div className="mb-3 flex items-center justify-between border-b border-[var(--line)] pb-2">
                <h2 className="font-display text-xl font-bold uppercase text-[var(--ink)]">
                  Checkpoint State (/debug/model)
                </h2>
                <button
                  type="button"
                  onClick={refreshDiagnostics}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-control border border-[var(--line-strong)] px-3 font-mono text-xs font-semibold"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Refresh
                </button>
              </div>
              <pre className="overflow-auto whitespace-pre-wrap break-words rounded-control border border-[var(--line)] bg-[var(--bg)] p-3 font-mono text-xs leading-relaxed">
                {debugModel ? JSON.stringify(debugModel, null, 2) : 'Loading /debug/model...'}
              </pre>
            </div>

            <div className="rounded-panel border border-[var(--line)] bg-[var(--surface)] p-4">
              <div className="mb-3 border-b border-[var(--line)] pb-2">
                <h2 className="font-display text-xl font-bold uppercase text-[var(--ink)]">
                  Evaluation Metrics (/model/metrics)
                </h2>
              </div>
              <pre className="overflow-auto whitespace-pre-wrap break-words rounded-control border border-[var(--line)] bg-[var(--bg)] p-3 font-mono text-xs leading-relaxed">
                {metrics ? JSON.stringify(metrics, null, 2) : 'Loading /model/metrics...'}
              </pre>
            </div>
          </section>
        )}

        {tab === 'qnx' && (
          <section className="rounded-panel border border-[var(--line)] bg-[var(--surface)] p-6">
            <h2 className="font-display text-2xl font-bold uppercase text-[var(--ink)]">
              RESQ-RT Deterministic Architecture (QNX SDP 8.0 Target)
            </h2>
            <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-[var(--muted)]">
              RESQ-RT separates deterministic priority scheduling on the edge RTOS from PyTorch tensor
              inference and operator telemetry inspection. Current web telemetry runs against the live
              Hugging Face Space gateway; hardware-in-the-loop QNX runtime verification is tracked
              explicitly via the <code className="font-mono text-[var(--ink)]">qnx_runtime_verified</code> flag.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              <article className="rounded-control border border-[var(--line-strong)] bg-[var(--bg)] p-4">
                <div className="font-mono text-xs font-semibold text-[var(--accent)]">STAGE 01 // RTOS EDGE</div>
                <h3 className="mt-1 font-display text-xl font-bold uppercase">QNX 8.0 Priority Node</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                  Assigns deterministic priority classes (<code className="font-mono">PRIO_CRITICAL</code>,{' '}
                  <code className="font-mono">PRIO_HIGH</code>, <code className="font-mono">PRIO_NORMAL</code>) to
                  incoming sensor frames before forwarding to the inference gateway.
                </p>
              </article>

              <article className="rounded-control border border-[var(--line-strong)] bg-[var(--bg)] p-4">
                <div className="font-mono text-xs font-semibold text-[var(--accent)]">STAGE 02 // INFERENCE</div>
                <h3 className="mt-1 font-display text-xl font-bold uppercase">FastAPI + LightweightCNN</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                  Loads <code className="font-mono">resq_rt_best.pt</code> directly in PyTorch, returning
                  real-time class predictions and model provenance metadata on every uploaded sensor frame.
                </p>
              </article>

              <article className="rounded-control border border-[var(--line-strong)] bg-[var(--bg)] p-4">
                <div className="font-mono text-xs font-semibold text-[var(--accent)]">STAGE 03 // BENCH UI</div>
                <h3 className="mt-1 font-display text-xl font-bold uppercase">Safety Telemetry Console</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                  Provides live frame classification, RTT measurements, audit logging, and transparent
                  verification status without fabricated metrics.
                </p>
              </article>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}