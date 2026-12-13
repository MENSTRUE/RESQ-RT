import React, { useState } from 'react';
import { Send, Play, Flame, AlertTriangle, ShieldCheck } from 'lucide-react';

export default function EventDispatcher({ onDispatch, loading }) {
  const [seqId, setSeqId] = useState(10);
  const [priority, setPriority] = useState('PRIO_CRITICAL');
  const [confidence, setConfidence] = useState(0.9941);

  const handleSubmit = (e) => {
    e.preventDefault();
    onDispatch({
      seq_id: Number(seqId),
      priority,
      confidence: Number(confidence),
    });
    setSeqId((prev) => Number(prev) + 1);
  };

  const applyPreset = (p, conf) => {
    setPriority(p);
    setConfidence(conf);
    onDispatch({
      seq_id: Number(seqId),
      priority: p,
      confidence: conf,
    });
    setSeqId((prev) => Number(prev) + 1);
  };

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 shadow-xl">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
        <Send className="h-4 w-4 text-sky-400" />
        Priority Event Dispatcher
      </h2>

      {/* Quick Scenario Presets */}
      <div className="mb-4 grid grid-cols-3 gap-2">
        <button
          type="button"
          disabled={loading}
          onClick={() => applyPreset('PRIO_CRITICAL', 0.9941)}
          className="flex items-center justify-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-1.5 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
        >
          <Flame className="h-3.5 w-3.5" /> Critical
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={() => applyPreset('PRIO_HIGH', 0.942)}
          className="flex items-center justify-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1.5 text-[11px] font-semibold text-amber-300 transition hover:bg-amber-500/20 disabled:opacity-50"
        >
          <AlertTriangle className="h-3.5 w-3.5" /> High
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={() => applyPreset('PRIO_NORMAL', 0.875)}
          className="flex items-center justify-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-1.5 text-[11px] font-semibold text-sky-300 transition hover:bg-sky-500/20 disabled:opacity-50"
        >
          <ShieldCheck className="h-3.5 w-3.5" /> Normal
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">Sequence ID</label>
            <input
              type="number"
              value={seqId}
              onChange={(e) => setSeqId(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">Confidence (0–1)</label>
            <input
              type="number"
              step="0.0001"
              min="0"
              max="1"
              value={confidence}
              onChange={(e) => setConfidence(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-400">QNX Priority Class</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white focus:border-sky-500 focus:outline-none"
          >
            <option value="PRIO_CRITICAL">PRIO_CRITICAL (Hard Real-Time)</option>
            <option value="PRIO_HIGH">PRIO_HIGH (Elevated)</option>
            <option value="PRIO_NORMAL">PRIO_NORMAL (Standard)</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-sky-500/20 transition hover:bg-sky-400 disabled:opacity-50"
        >
          <Play className="h-4 w-4" />
          {loading ? 'Running Tensor Inference...' : 'Run Tensor Inference'}
        </button>
      </form>
    </div>
  );
}
