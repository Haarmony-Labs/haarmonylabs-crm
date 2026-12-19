"use client";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { setStage } from "@/app/actions";
import { Avatar } from "./ui";
import { STAGES, type Stage } from "@/lib/const";
import { inr } from "@/lib/format";

export type Card = { id: string; name: string; business: string; city: string; stage: string; source: string; owner: string; value: number | null; when: string; late: boolean };

/** Columns on a computer (drag a card, or use its menu). One stage at a time on a phone. */
export function Board({ cards }: { cards: Card[] }) {
  const [list, move] = useOptimistic(cards, (c: Card[], m: { id: string; stage: string }) => c.map((x) => (x.id === m.id ? { ...x, stage: m.stage } : x)));
  const [, start] = useTransition();
  const [tab, setTab] = useState<Stage>("New");
  const [over, setOver] = useState("");
  const [error, setError] = useState("");
  const worth = (s: string) => list.reduce((t, c) => t + (c.stage === s ? c.value ?? 0 : 0), 0);
  const count = (s: string) => list.filter((c) => c.stage === s).length;
  const go = (id: string, stage: string) => {
    const card = list.find((c) => c.id === id);
    if (!card || card.stage === stage) return;
    start(async () => {
      move({ id, stage });
      try {
        setError((await setStage(id, stage)).error ?? "");
      } catch {
        setError("That move was not saved. Check your connection and try again.");
      }
    });
  };
  return (
    <>
      {error && <p role="alert" className="mb-4 rounded-[10px] bg-red-tint px-4 py-3 font-medium text-red">{error}</p>}
      <label className="mb-4 block lg:hidden">
        <span className="mb-1.5 block text-sm font-bold">Stage</span>
        <select className="field" value={tab} onChange={(e) => setTab(e.target.value as Stage)}>{STAGES.map((s) => <option key={s} value={s}>{s} ({count(s)})</option>)}</select>
      </label>
      <div className="lg:flex lg:gap-3 lg:overflow-x-auto lg:pb-4">
        {STAGES.map((s) => (
          <section key={s} aria-label={s}
            onDragOver={(e) => { e.preventDefault(); if (over !== s) setOver(s); }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(""); }}
            onDrop={(e) => { e.preventDefault(); setOver(""); go(e.dataTransfer.getData("text/plain"), s); }}
            className={`${tab === s ? "" : "hidden"} rounded-[14px] lg:block transition-colors lg:min-h-[62vh] lg:w-[250px] lg:shrink-0 lg:p-2.5 ${over === s ? "bg-[#C9E0E4]" : "lg:bg-[#DFE8E9]"}`}>
            <div className="num hidden items-baseline justify-between gap-2 px-1.5 pb-3 pt-1 lg:flex"><h2 className="font-bold">{s} <span className="ml-1 font-medium text-soft">{count(s)}</span></h2>{worth(s) > 0 && <span className="text-sm font-medium text-soft">{inr(worth(s))}</span>}</div>
            <ul className="space-y-2">
              {list.filter((c) => c.stage === s).map((c) => (
                <li key={c.id} draggable className="panel lift p-3.5 lg:cursor-grab lg:active:cursor-grabbing"
                  onDragStart={(e) => { e.dataTransfer.setData("text/plain", c.id); e.dataTransfer.effectAllowed = "move"; }}>
                  <div className="flex items-center gap-3"><Avatar name={c.name} small /><div className="min-w-0">
                    <Link href={`/leads/${c.id}`} draggable={false} className="link block truncate">{c.name}</Link>
                    <p className="truncate text-sm text-soft">{[c.business, c.city].filter(Boolean).join(", ") || c.source}</p></div></div>
                  <p className="num mt-3 flex justify-between gap-2 text-sm"><span className={`font-medium ${c.late ? "text-red" : "text-soft"}`}>{c.when}</span><span className="text-base font-bold">{c.value != null && inr(c.value)}</span></p>
                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line pt-2.5">
                    <select aria-label={`Stage of ${c.name}`} value={c.stage} onChange={(e) => go(c.id, e.target.value)}
                      className="min-h-11 max-w-[65%] rounded-lg bg-bg px-2 transition-colors hover:bg-teal-tint text-sm font-medium lg:min-h-9">{STAGES.map((x) => <option key={x}>{x}</option>)}</select>
                    <span className="truncate text-sm text-soft">{c.owner}</span>
                  </div>
                </li>
              ))}
            </ul>
            {!count(s) && <p className="px-2 py-4 text-soft lg:text-sm">No leads here.</p>}
          </section>
        ))}
      </div>
    </>
  );
}
