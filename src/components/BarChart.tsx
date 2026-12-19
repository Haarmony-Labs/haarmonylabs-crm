"use client";
import { useState } from "react";
import { inr } from "@/lib/format";

type Row = { label: string; full: string; values: number[] };
const nice = (n: number) => { const p = 10 ** Math.floor(Math.log10(n)); return [1, 2, 4, 5, 10].find((m) => m * p >= n)! * p; };
const tick = (n: number) => (n >= 1e5 ? `₹${+(n / 1e5).toFixed(1)}L` : n >= 1e4 ? `₹${+(n / 1e3).toFixed(1)}K` : inr(n));

/** Rupee columns with a tooltip, a legend for two series, and the same numbers as a table. */
export function BarChart({ series, rows, title }: { series: { name: string; color: string }[]; rows: Row[]; title: string }) {
  const [at, setAt] = useState(-1);
  const top = nice(Math.max(100, ...rows.flatMap((r) => r.values)));
  return (
    <figure aria-label={title} className="pt-1.5">
      {series.length > 1 && <div className="mb-4 flex gap-5 text-sm font-medium text-soft">{series.map((s) => <span key={s.name} className="flex items-center gap-2"><i className="size-3 rounded-[3px]" style={{ background: s.color }} />{s.name}</span>)}</div>}
      <div className="num grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
        <div className="flex h-48 flex-col justify-between text-right text-sm leading-none text-soft [&>span:first-child]:-mt-1.5 [&>span:last-child]:-mb-1.5">{[top, top / 2, 0].map((t) => <span key={t}>{tick(t)}</span>)}</div>
        <div className="relative h-48">
          {[0, 50, 100].map((y) => <i key={y} className="absolute inset-x-0 h-px bg-line" style={{ top: `${y}%` }} />)}
          <div className="absolute inset-0 flex" onPointerLeave={() => setAt(-1)}>
            {rows.map((r, i) => (
              <button key={r.full} type="button" onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(-1)} onClick={() => setAt(i)}
                aria-label={`${r.full}: ${series.map((s, k) => `${s.name} ${inr(r.values[k])}`).join(", ")}`}
                className={`flex h-full min-w-0 flex-1 items-end justify-center gap-[2px] rounded-t-md transition-colors ${at === i ? "bg-teal-tint/70" : ""}`}>
                {series.map((s, k) => <i key={s.name} className="growy block w-[34%] max-w-6 rounded-t-[4px]" style={{ background: s.color, height: `${(r.values[k] / top) * 100}%`, minHeight: r.values[k] ? 2 : 0 }} />)}
              </button>))}
          </div>
          {at >= 0 && (
            <div className="pointer-events-none absolute -top-3 z-10 min-w-36 rounded-[10px] bg-teal-deep px-3.5 py-2.5 text-sm text-white shadow-lg"
              style={at < rows.length / 2 ? { left: `${((at + 1) / rows.length) * 100}%` } : { right: `${(1 - at / rows.length) * 100}%` }}>
              <p className="mb-1 whitespace-nowrap text-white/75">{rows[at].full}</p>
              {series.map((s, k) => <p key={s.name} className="flex items-center gap-2 whitespace-nowrap"><i className="h-0.5 w-3" style={{ background: s.color }} /><b>{inr(rows[at].values[k])}</b><span className="text-white/75">{s.name}</span></p>)}
            </div>)}
        </div>
        <div className="col-start-2 mt-2 flex text-center text-sm text-soft">{rows.map((r) => <span key={r.full} className="min-w-0 flex-1 whitespace-nowrap">{r.label}</span>)}</div>
      </div>
      <details className="mt-3 text-sm"><summary className="w-fit text-soft hover:text-teal">Show as a table</summary>
        <table className="num mt-2 w-full text-right"><thead><tr className="text-soft"><th className="py-1 text-left font-medium">When</th>{series.map((s) => <th key={s.name} className="py-1 font-medium">{s.name}</th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r.full} className="border-t border-line"><th className="py-1.5 text-left font-medium">{r.full}</th>{r.values.map((v, k) => <td key={k}>{inr(v)}</td>)}</tr>)}</tbody></table>
      </details>
    </figure>
  );
}
