import React from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert, Clock } from 'lucide-react';
import type { TelemetryRecord } from '../types/api';

interface VerdictPlateProps {
  record: TelemetryRecord | null;
  loading: boolean;
}

export const VerdictPlate: React.FC<VerdictPlateProps> = ({ record, loading }) => {
  const inf = record?.response.inference;
  const priority = record?.payload.priority;
  const isCritical = priority === 'PRIO_CRITICAL';
  const isRealModel =
    inf?.model_source === 'kaggle_resq_rt_best_pt_image' ||
    inf?.model_source === 'kaggle_resq_rt_best_pt_tensor';

  return (
    <section
      aria-live="polite"
      aria-label="Safety Verdict Plate"
      className="overflow-hidden rounded-panel border-2 border-[var(--line-strong)] bg-[var(--surface)]"
    >
      {/* Signature Hazard Webbing Strip */}
      <div className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--surface-alt)] px-4 py-2">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="hazard-stripe inline-block h-3.5 w-10 border border-[var(--line-strong)]"
          />
          <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[var(--ink)]">
            SAFETY VERDICT PLATE // QNX-RT DISPATCH
          </span>
        </div>
        <span className="font-mono text-[11px] text-[var(--muted)] tabular">
          {record ? `SEQ #${record.payload.seq_id} · ${record.timestamp}` : 'NO ACTIVE DISPATCH'}
        </span>
      </div>

      {/* Main Verdict Readout */}
      <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-12 sm:items-center">
        <div className="sm:col-span-7">
          {loading ? (
            <div className="space-y-2 py-1" role="status" aria-label="Running inference">
              <div className="h-9 w-48 animate-pulse rounded-control bg-[var(--surface-alt)]" />
              <div className="h-4 w-64 animate-pulse rounded-control bg-[var(--surface-alt)]" />
            </div>
          ) : inf ? (
            <>
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 className="font-display text-4xl font-bold uppercase leading-none tracking-tight text-[var(--ink)]">
                  {inf.predicted_label ?? 'UNCLASSIFIED'}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-control px-2 py-0.5 font-mono text-xs font-semibold ${
                    isCritical
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'border border-[var(--line-strong)] bg-[var(--surface-alt)] text-[var(--ink)]'
                  }`}
                >
                  {isCritical ? <ShieldAlert className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                  {priority}
                </span>
              </div>
              <p className="mt-2 font-mono text-xs text-[var(--muted)]">
                Source:{' '}
                <span className={isRealModel ? 'font-semibold text-[var(--ok)]' : 'font-semibold text-[var(--warn)]'}>
                  {inf.model_source}
                </span>{' '}
                · Class Index: <span className="tabular text-[var(--ink)]">{inf.predicted_class_idx ?? '—'}</span>
              </p>
            </>
          ) : (
            <div>
              <h2 className="font-display text-3xl font-bold uppercase leading-none tracking-tight text-[var(--muted)]">
                STANDBY — AWAITING FRAME
              </h2>
              <p className="mt-1.5 text-sm text-[var(--muted)]">
                Click Load Frame to run real LightweightCNN inference (resq_rt_best.pt) on a dataset image.
              </p>
            </div>
          )}
        </div>

        {/* Right Quantitative Block */}
        <div className="grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-3 sm:col-span-5 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
          <div>
            <div className="font-mono text-[11px] uppercase text-[var(--muted)]">Confidence</div>
            <div className="mt-1 font-display text-3xl font-bold leading-none text-[var(--ink)] tabular">
              {inf ? `${(inf.confidence * 100).toFixed(2)}%` : '—'}
            </div>
          </div>
          <div>
            <div className="font-mono text-[11px] uppercase text-[var(--muted)]">Gateway RTT</div>
            <div className="mt-1 flex items-baseline gap-1 font-display text-3xl font-bold leading-none text-[var(--ink)] tabular">
              {record ? record.rttMs : '—'}
              {record && <span className="font-mono text-xs font-normal text-[var(--muted)]">ms</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Honest Verification Boundary Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] bg-[var(--surface-alt)] px-4 py-2 font-mono text-[11px]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-[var(--muted)]">
            <AlertTriangle className="h-3.5 w-3.5 text-[var(--warn)]" />
            QNX Runtime Verified:{' '}
            <strong className="text-[var(--ink)]">
              {record ? String(record.response.qnx_runtime_verified) : 'false (research prototype)'}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--muted)]">
            <Clock className="h-3.5 w-3.5" />
            Human Verified:{' '}
            <strong className="text-[var(--ink)]">
              {record ? String(record.response.verified_by_human) : 'false'}
            </strong>
          </span>
        </div>
        <span className="text-[var(--muted)]">
          INPUT: {record?.response.filename ?? '128×128 RGB TENSOR'}
        </span>
      </div>
    </section>
  );
};