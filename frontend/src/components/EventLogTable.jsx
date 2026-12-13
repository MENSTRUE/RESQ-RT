import React, { useState } from 'react';
import { ListOrdered, Trash2, Filter } from 'lucide-react';

export default function EventLogTable({ history, onSelect, selectedId, onClear }) {
  const [filter, setFilter] = useState('ALL');

  const filtered = filter === 'ALL'
    ? history
    : history.filter((item) => item.payload.priority === filter);

  const badgeStyle = (prio) => {
    if (prio === 'PRIO_CRITICAL') return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    if (prio === 'PRIO_HIGH') return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    return 'bg-sky-500/15 text-sky-400 border-sky-500/30';
  };

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 shadow-xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
          <ListOrdered className="h-4 w-4 text-sky-400" />
          Real-Time Telemetry Event Log
        </h2>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1 text-[11px]">
            <Filter className="ml-1.5 mr-1 h-3 w-3 text-slate-500" />
            {['ALL', 'PRIO_CRITICAL', 'PRIO_HIGH', 'PRIO_NORMAL'].map((p) => (
              <button
                key={p}
                onClick={() => setFilter(p)}
                className={`rounded px-2 py-0.5 font-mono transition ${
                  filter === p ? 'bg-sky-500/20 text-sky-300 font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {p.replace('PRIO_', '')}
              </button>
            ))}
          </div>

          <button
            onClick={onClear}
            className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-400 transition hover:border-rose-500/40 hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left font-mono text-xs">
          <thead className="border-b border-slate-800 text-slate-400">
            <tr>
              <th className="pb-2.5 pr-4">Time</th>
              <th className="pb-2.5 pr-4">Seq</th>
              <th className="pb-2.5 pr-4">Priority</th>
              <th className="pb-2.5 pr-4">Predicted Label</th>
              <th className="pb-2.5 pr-4">Confidence</th>
              <th className="pb-2.5 pr-4">Model Source</th>
              <th className="pb-2.5">RTT</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 text-slate-300">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-500">
                  No telemetry events match the current filter.
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const inf = item.data?.inference || {};
                const isSelected = item.id === selectedId;
                return (
                  <tr
                    key={item.id}
                    onClick={() => onSelect(item)}
                    className={`cursor-pointer transition hover:bg-slate-800/40 ${
                      isSelected ? 'bg-sky-500/10' : ''
                    }`}
                  >
                    <td className="py-2.5 pr-4 text-slate-400">{item.time}</td>
                    <td className="py-2.5 pr-4 font-semibold text-white">#{item.payload.seq_id}</td>
                    <td className="py-2.5 pr-4">
                      <span className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${badgeStyle(item.payload.priority)}`}>
                        {item.payload.priority}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-semibold text-emerald-400">{inf.predicted_label || '-'}</td>
                    <td className="py-2.5 pr-4">{((inf.confidence || 0) * 100).toFixed(2)}%</td>
                    <td className="py-2.5 pr-4 text-sky-400">{inf.model_source || '-'}</td>
                    <td className="py-2.5 text-slate-300">{item.rtt} ms</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
