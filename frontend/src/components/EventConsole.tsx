import React, { useState } from 'react';
import { Play, AlertCircle } from 'lucide-react';
import type { EventRequestPayload, PriorityLevel } from '../types/api';

interface EventConsoleProps {
  onDispatch: (payload: EventRequestPayload) => Promise<void>;
  loading: boolean;
  error: string | null;
}

export const EventConsole: React.FC<EventConsoleProps> = ({ onDispatch, loading, error }) => {
  const [seqId, setSeqId] = useState<string>('10');
  const [priority, setPriority] = useState<PriorityLevel>('PRIO_CRITICAL');
  const [confidence, setConfidence] = useState<string>('0.9941');
  const [validationError, setValidationError] = useState<string | null>(null);

  const validate = (): EventRequestPayload | null => {
    const parsedSeq = Number(seqId);
    const parsedConf = Number(confidence);
    if (!Number.isInteger(parsedSeq) || parsedSeq < 0) {
      setValidationError('Sequence ID must be a non-negative integer (e.g. 10).');
      return null;
    }
    if (Number.isNaN(parsedConf) || parsedConf < 0 || parsedConf > 1) {
      setValidationError('Input confidence must be between 0.0000 and 1.0000.');
      return null;
    }
    setValidationError(null);
    return { seq_id: parsedSeq, priority, confidence: parsedConf };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = validate();
    if (!payload) return;
    await onDispatch(payload);
    setSeqId(String(payload.seq_id + 1));
  };

  const runPreset = async (p: PriorityLevel, conf: number) => {
    setPriority(p);
    setConfidence(String(conf));
    const currentSeq = Number.isInteger(Number(seqId)) && Number(seqId) >= 0 ? Number(seqId) : 10;
    setValidationError(null);
    await onDispatch({ seq_id: currentSeq, priority: p, confidence: conf });
    setSeqId(String(currentSeq + 1));
  };

  return (
    <section
      aria-label="Priority Event Dispatch Console"
      className="rounded-panel border border-[var(--line)] bg-[var(--surface)] p-4"
    >
      <div className="mb-3 flex items-center justify-between border-b border-[var(--line)] pb-2.5">
        <h3 className="font-display text-lg font-bold uppercase tracking-wide text-[var(--ink)]">
          Priority Event Console
        </h3>
        <span className="font-mono text-[11px] text-[var(--muted)]">POST /events</span>
      </div>

      {/* Quick Scenario Presets */}
      <div className="mb-4">
        <span className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--muted)]">
          Quick Test Presets
        </span>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => runPreset('PRIO_CRITICAL', 0.9941)}
            className="min-h-[44px] rounded-control border border-[var(--line-strong)] bg-[var(--surface-alt)] px-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
          >
            Critical
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => runPreset('PRIO_HIGH', 0.942)}
            className="min-h-[44px] rounded-control border border-[var(--line)] bg-[var(--surface-alt)] px-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--line-strong)] disabled:opacity-50"
          >
            High
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => runPreset('PRIO_NORMAL', 0.875)}
            className="min-h-[44px] rounded-control border border-[var(--line)] bg-[var(--surface-alt)] px-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--line-strong)] disabled:opacity-50"
          >
            Normal
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="seq_id" className="mb-1 block text-xs font-medium text-[var(--ink)]">
              Sequence ID
            </label>
            <input
              id="seq_id"
              type="number"
              min={0}
              step={1}
              value={seqId}
              onChange={(e) => setSeqId(e.target.value)}
              onBlur={validate}
              placeholder="e.g. 10"
              className="min-h-[44px] w-full rounded-control border border-[var(--line-strong)] bg-[var(--bg)] px-3 font-mono text-sm text-[var(--ink)] tabular"
            />
          </div>

          <div>
            <label htmlFor="confidence" className="mb-1 block text-xs font-medium text-[var(--ink)]">
              Confidence (0–1)
            </label>
            <input
              id="confidence"
              type="number"
              min={0}
              max={1}
              step={0.0001}
              value={confidence}
              onChange={(e) => setConfidence(e.target.value)}
              onBlur={validate}
              placeholder="0.9941"
              className="min-h-[44px] w-full rounded-control border border-[var(--line-strong)] bg-[var(--bg)] px-3 font-mono text-sm text-[var(--ink)] tabular"
            />
          </div>
        </div>

        <div>
          <label htmlFor="priority" className="mb-1 block text-xs font-medium text-[var(--ink)]">
            QNX Scheduling Priority
          </label>
          <select
            id="priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as PriorityLevel)}
            className="min-h-[44px] w-full rounded-control border border-[var(--line-strong)] bg-[var(--bg)] px-3 font-mono text-sm text-[var(--ink)]"
          >
            <option value="PRIO_CRITICAL">PRIO_CRITICAL — Hard Real-Time</option>
            <option value="PRIO_HIGH">PRIO_HIGH — Elevated Telemetry</option>
            <option value="PRIO_NORMAL">PRIO_NORMAL — Standard Polling</option>
          </select>
        </div>

        {(validationError || error) && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-control border border-[var(--danger)] bg-[var(--surface-alt)] p-2.5 text-xs text-[var(--danger)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{validationError || error}</span>
          </div>
        )}

        {/* Single Primary CTA per screen */}
        <button
          type="submit"
          disabled={loading}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-control bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          {loading ? 'Dispatching to Gateway...' : 'Dispatch Tensor Event'}
        </button>
      </form>
    </section>
  );
};
