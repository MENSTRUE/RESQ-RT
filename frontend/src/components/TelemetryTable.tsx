import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Trash2 } from 'lucide-react';
import type { PriorityLevel, TelemetryRecord } from '../types/api';

interface TelemetryTableProps {
  records: TelemetryRecord[];
  selectedId: string | null;
  onSelect: (rec: TelemetryRecord) => void;
  onClear: () => void;
}

export const TelemetryTable: React.FC<TelemetryTableProps> = ({
  records,
  selectedId,
  onSelect,
  onClear,
}) => {
  const [filter, setFilter] = useState<'ALL' | PriorityLevel>('ALL');

  const visible =
    filter === 'ALL' ? records : records.filter((r) => r.payload.priority === filter);

  const chartData = [...records]
    .reverse()
    .slice(-15)
    .map((r) => ({
      seq: `#${r.payload.seq_id}`,
      rtt: r.rttMs,
    }));

  return (
    <section
      aria-label="Telemetry History and RTT Measurements"
      className="space-y-4 rounded-panel border border-[var(--line)] bg-[var(--surface)] p-4"
    >
      {/* RTT Bar Chart */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold uppercase tracking-wide text-[var(--ink)]">
            Gateway Round-Trip Latency (ms)
          </h3>
          <span className="font-mono text-[11px] text-[var(--muted)] tabular">
            {chartData.length} / 15 samples
          </span>
        </div>

        <div className="h-36 w-full rounded-control border border-[var(--line)] bg-[var(--bg)] p-2">
          {chartData.length === 0 ? (
            <div className="flex h-full items-center justify-center font-mono text-xs text-[var(--muted)]">
              No latency samples yet. Dispatch an event to measure live RTT.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 2" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="seq" stroke="var(--muted)" tick={{ fontSize: 10 }} />
                <YAxis stroke="var(--muted)" tick={{ fontSize: 10 }} />
                <Tooltip
                  cursor={{ fill: 'var(--surface-alt)' }}
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    border: '1px solid var(--line-strong)',
                    borderRadius: '2px',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: '11px',
                    color: 'var(--ink)',
                  }}
                />
                <Bar dataKey="rtt" name="RTT (ms)" fill="var(--accent)" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Log Table Header + Filter */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-4">
        <h3 className="font-display text-lg font-bold uppercase tracking-wide text-[var(--ink)]">
          Event Audit Log
        </h3>

        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Filter by priority" className="flex border border-[var(--line)] bg-[var(--bg)] p-0.5">
            {(['ALL', 'PRIO_CRITICAL', 'PRIO_HIGH', 'PRIO_NORMAL'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setFilter(level)}
                className={`min-h-[32px] px-2.5 font-mono text-[11px] transition-colors ${
                  filter === level
                    ? 'bg-[var(--ink)] font-semibold text-[var(--bg)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {level === 'ALL' ? 'ALL' : level.replace('PRIO_', '')}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClear}
            disabled={records.length === 0}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-control border border-[var(--line)] px-2.5 font-mono text-[11px] text-[var(--muted)] hover:border-[var(--danger)] hover:text-[var(--danger)] disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear
          </button>
        </div>
      </div>

      {/* Scrollable Table Container */}
      <div className="max-h-72 overflow-auto rounded-control border border-[var(--line)]">
        <table className="w-full border-collapse text-left font-mono text-xs">
          <thead className="sticky top-0 z-10 border-b border-[var(--line-strong)] bg-[var(--surface-alt)] text-[11px] uppercase text-[var(--muted)]">
            <tr>
              <th scope="col" className="px-3 py-2">Time</th>
              <th scope="col" className="px-3 py-2 text-right">Seq</th>
              <th scope="col" className="px-3 py-2">Priority</th>
              <th scope="col" className="px-3 py-2">Label</th>
              <th scope="col" className="px-3 py-2 text-right">Conf</th>
              <th scope="col" className="px-3 py-2">Model Source</th>
              <th scope="col" className="px-3 py-2 text-right">RTT</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {visible.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-[var(--muted)]">
                  No events recorded for this filter.
                </td>
              </tr>
            ) : (
              visible.map((rec) => {
                const inf = rec.response.inference;
                const isSelected = rec.id === selectedId;
                return (
                  <tr
                    key={rec.id}
                    tabIndex={0}
                    onClick={() => onSelect(rec)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelect(rec);
                      }
                    }}
                    className={`cursor-pointer transition-colors hover:bg-[var(--surface-alt)] ${
                      isSelected ? 'bg-[var(--surface-alt)] font-semibold' : ''
                    }`}
                  >
                    <td className="whitespace-nowrap px-3 py-2 text-[var(--muted)] tabular">{rec.timestamp}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right text-[var(--ink)] tabular">#{rec.payload.seq_id}</td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <span
                        className={`inline-block rounded-control px-1.5 py-0.5 text-[10px] font-semibold ${
                          rec.payload.priority === 'PRIO_CRITICAL'
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                            : 'border border-[var(--line-strong)] text-[var(--ink)]'
                        }`}
                      >
                        {rec.payload.priority}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 font-semibold text-[var(--ink)]">
                      {inf.predicted_label ?? '—'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right tabular">
                      {(inf.confidence * 100).toFixed(2)}%
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-[var(--ok)]">
                      {inf.model_source}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right tabular">
                      {rec.rttMs} ms
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
