import React, { useEffect, useState, useRef } from 'react';
import {
  Cpu,
  Radio,
  Layers,
  Zap,
  CheckCircle2,
  Crosshair,
  Activity,
  Terminal,
  Server,
  GitBranch,
  RefreshCw,
} from 'lucide-react';
import { API_BASE, fetchHealth, fetchMetrics, fetchDebugModel, postEvent } from './lib/api';
import TacticalViewport from './components/TacticalViewport';
import TelemetryCharts from './components/TelemetryCharts';
import EventDispatcher from './components/EventDispatcher';
import EventLogTable from './components/EventLogTable';

export default function App() {
  const [activeTab, setActiveTab] = useState('mission');
  const [health, setHealth] = useState({ status: 'checking' });
  const [metrics, setMetrics] = useState(null);
  const [debugModel, setDebugModel] = useState(null);
  const [history, setHistory] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const streamRef = useRef(null);
  const seqRef = useRef(100);

  const loadInitialData = async () => {
    try {
      const h = await fetchHealth();
      setHealth(h);
    } catch {
      setHealth({ status: 'offline' });
    }
    try {
      const m = await fetchMetrics();
      setMetrics(m);
    } catch {}
    try {
      const d = await fetchDebugModel();
      setDebugModel(d);
    } catch {}
  };

  useEffect(() => {
    loadInitialData();
    return () => {
      if (streamRef.current) clearInterval(streamRef.current);
    };
  }, []);

  const handleDispatch = async (payload) => {
    setLoading(true);
    try {
      const { data, rtt } = await postEvent(payload);
      const entry = {
        id: `${Date.now()}-${Math.random()}`,
        time: new Date().toLocaleTimeString(),
        payload,
        data,
        rtt,
      };
      setHistory((prev) => [entry, ...prev].slice(0, 50));
      setSelectedEvent(entry);
    } catch (err) {
      const errEntry = {
        id: `${Date.now()}-err`,
        time: new Date().toLocaleTimeString(),
        payload,
        data: { error: err.message },
        rtt: 0,
      };
      setSelectedEvent(errEntry);
    } finally {
      setLoading(false);
    }
  };

  const toggleStream = () => {
    if (isStreaming) {
      clearInterval(streamRef.current);
      streamRef.current = null;
      setIsStreaming(false);
      return;
    }
    setIsStreaming(true);
    const prios = ['PRIO_CRITICAL', 'PRIO_HIGH', 'PRIO_NORMAL'];
    const fire = () => {
      seqRef.current += 1;
      handleDispatch({
        seq_id: seqRef.current,
        priority: prios[seqRef.current % prios.length],
        confidence: Number((0.91 + Math.random() * 0.088).toFixed(4)),
      });
    };
    fire();
    streamRef.current = setInterval(fire, 1800);
  };

  const latest = selectedEvent || history[0] || null;
  const latestInf = latest?.data?.inference;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 shadow-lg shadow-sky-500/20">
              <Cpu className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">
                  RESQ-RT MISSION CONTROL
                </h1>
                <span className="rounded border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-400">
                  QNX 8.0 TARGET
                </span>
              </div>
              <p className="font-mono text-[11px] text-slate-400">{API_BASE}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Tabs */}
            <nav className="flex rounded-lg border border-slate-800 bg-slate-900 p-1 text-xs font-medium">
              {[
                { id: 'mission', label: 'Mission Control' },
                { id: 'diagnostics', label: 'Model Diagnostics' },
                { id: 'architecture', label: 'QNX Architecture' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded-md px-3 py-1.5 transition ${
                    activeTab === t.id
                      ? 'bg-sky-500/20 text-sky-300 font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </nav>

            <button
              onClick={toggleStream}
              className={`flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                isStreaming
                  ? 'border-rose-500/50 bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'
                  : 'border-sky-500/40 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20'
              }`}
            >
              <Radio className={`h-4 w-4 ${isStreaming ? 'animate-pulse' : ''}`} />
              {isStreaming ? 'Stop Live Stream' : 'Start Live Stream'}
            </button>

            <div
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                health.status === 'ok'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : health.status === 'checking'
                  ? 'border-slate-700 bg-slate-900 text-slate-400'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  health.status === 'ok'
                    ? 'bg-emerald-400 animate-pulse'
                    : health.status === 'checking'
                    ? 'bg-slate-500'
                    : 'bg-rose-500'
                }`}
              />
              {health.status === 'ok' ? 'API Online' : health.status === 'checking' ? 'Checking...' : 'API Offline'}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* KPI Strip */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <div className="rounded-xl border border-slate-800/90 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Model Architecture</span>
              <Layers className="h-4 w-4 text-sky-400" />
            </div>
            <div className="mt-2 font-mono text-lg font-bold text-white">
              {metrics?.model_arch || 'LightweightCNN'}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {metrics?.num_classes || 10} Classes • PyTorch Tensor
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Model Inference</span>
              <Zap className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-2 font-mono text-lg font-bold text-amber-400">
              {metrics?.avg_inference_ms_per_sample ?? '--'} ms
            </div>
            <div className="mt-1 text-xs text-slate-500">Sub-millisecond avg latency</div>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Val Accuracy / F1</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 font-mono text-lg font-bold text-emerald-400">
              {metrics ? `${(metrics.best_val_accuracy * 100).toFixed(1)}% / ${metrics.macro_f1}` : '--'}
            </div>
            <div className="mt-1 text-xs text-slate-500">Best Epoch: {metrics?.best_epoch ?? '--'}</div>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Active Target Lock</span>
              <Crosshair className="h-4 w-4 text-rose-400" />
            </div>
            <div className="mt-2 font-mono text-lg font-bold text-rose-400">
              {latestInf?.predicted_label || 'STANDBY'}
            </div>
            <div className="mt-1 truncate font-mono text-[11px] text-slate-500">
              {latestInf?.model_source || 'Awaiting event...'}
            </div>
          </div>

          <div className="col-span-2 rounded-xl border border-slate-800/90 bg-slate-900/60 p-4 lg:col-span-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Events Processed</span>
              <Activity className="h-4 w-4 text-indigo-400" />
            </div>
            <div className="mt-2 font-mono text-lg font-bold text-white">{history.length}</div>
            <div className="mt-1 font-mono text-xs text-slate-500">
              Last RTT: {latest?.rtt ?? '--'} ms
            </div>
          </div>
        </section>

        {activeTab === 'mission' && (
          <>
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <TacticalViewport latestEvent={latest} isStreaming={isStreaming} />
                <TelemetryCharts history={history} />
              </div>

              <div className="flex flex-col gap-6 lg:col-span-5">
                <EventDispatcher onDispatch={handleDispatch} loading={loading} />

                <div className="flex flex-1 flex-col rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 shadow-xl">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Terminal className="h-4 w-4 text-emerald-400" />
                      Live Tensor Payload Inspector
                    </h2>
                    <span className="font-mono text-[11px] text-slate-500">POST /events</span>
                  </div>
                  <pre className="max-h-72 flex-1 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3.5 font-mono text-xs text-emerald-300">
                    {latest
                      ? JSON.stringify(latest.data, null, 2)
                      : 'Click "Run Tensor Inference" or "Start Live Stream" to inspect live JSON response...'}
                  </pre>
                </div>
              </div>
            </section>

            <EventLogTable
              history={history}
              selectedId={latest?.id}
              onSelect={(item) => setSelectedEvent(item)}
              onClear={() => {
                setHistory([]);
                setSelectedEvent(null);
              }}
            />
          </>
        )}

        {activeTab === 'diagnostics' && (
          <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Server className="h-4 w-4 text-sky-400" />
                  Checkpoint Diagnostics (/debug/model)
                </h2>
                <button
                  onClick={loadInitialData}
                  className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-300 hover:text-white"
                >
                  <RefreshCw className="h-3 w-3" /> Refresh
                </button>
              </div>
              <pre className="overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-sky-300">
                {debugModel ? JSON.stringify(debugModel, null, 2) : 'Loading /debug/model...'}
              </pre>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                <Activity className="h-4 w-4 text-emerald-400" />
                Training & Evaluation Metrics (/model/metrics)
              </h2>
              <pre className="overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-emerald-300">
                {metrics ? JSON.stringify(metrics, null, 2) : 'Loading /model/metrics...'}
              </pre>
            </div>
          </section>
        )}

        {activeTab === 'architecture' && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
            <h2 className="mb-2 flex items-center gap-2 text-base font-bold text-white">
              <GitBranch className="h-5 w-5 text-sky-400" />
              RESQ-RT Deterministic Pipeline (QNX 8.0 → AI Gateway → Mission Control)
            </h2>
            <p className="mb-6 text-sm text-slate-400">
              Designed for hard real-time safety-critical robotics and mobility telemetry.
            </p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-sky-500/30 bg-slate-950 p-4">
                <div className="font-mono text-xs font-bold text-sky-400">01. EDGE RTOS NODE</div>
                <h3 className="mt-1 text-sm font-semibold text-white">QNX SDP 8.0 Target</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  Deterministic priority-scheduled sensor acquisition (PRIO_CRITICAL / PRIO_HIGH / PRIO_NORMAL) guaranteeing bounded jitter.
                </p>
              </div>
              <div className="rounded-xl border border-indigo-500/30 bg-slate-950 p-4">
                <div className="font-mono text-xs font-bold text-indigo-400">02. INFERENCE GATEWAY</div>
                <h3 className="mt-1 text-sm font-semibold text-white">FastAPI + PyTorch (HF Space)</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  Executes LightweightCNN tensor inference (resq_rt_best.pt) with sub-millisecond per-sample latency and structured JSON output.
                </p>
              </div>
              <div className="rounded-xl border border-emerald-500/30 bg-slate-950 p-4">
                <div className="font-mono text-xs font-bold text-emerald-400">03. OPERATOR CONSOLE</div>
                <h3 className="mt-1 text-sm font-semibold text-white">React + Vite + Tailwind (Vercel)</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  Real-time tactical bounding-box HUD, rolling RTT charts, live event stream simulation, and full checkpoint diagnostics.
                </p>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
