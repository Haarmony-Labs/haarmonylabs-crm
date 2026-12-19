"use client";
import { useState } from "react";
import { addMoney } from "@/app/actions";
import { Form } from "./Form";
import { IN_CATEGORIES, OUT_CATEGORIES, OWNERS } from "@/lib/const";

const label = "mb-1.5 block text-sm font-bold";
export function MoneyForm({ today, me }: { today: string; me: string }) {
  const [kind, setKind] = useState("out");
  const out = kind === "out";
  return (
    <Form action={addMoney} submit={out ? "Save expense" : "Save money in"} className="space-y-4">
      <fieldset className="grid grid-cols-2 gap-1 rounded-[12px] bg-bg p-1"><legend className="sr-only">Type</legend>
        {[["out", "Spent"], ["in", "Came in"]].map(([v, t]) => (
          <label key={v} className={`grid min-h-11 cursor-pointer place-items-center rounded-[9px] font-bold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-teal ${kind === v ? "bg-teal text-white" : "text-soft hover:text-teal"}`}>
            <input type="radio" name="kind" value={v} checked={kind === v} onChange={() => setKind(v)} className="sr-only" />{t}</label>))}
      </fieldset>
      <label className="block"><span className={label}>Amount in ₹</span><input className="field num !min-h-14 !text-2xl font-bold" name="amount" inputMode="decimal" required maxLength={14} /></label>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
        <label className="block"><span className={label}>Category</span><select key={kind} className="field" name="category">{(out ? OUT_CATEGORIES : IN_CATEGORIES).map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="block"><span className={label}>Date</span><input className="field" type="date" name="day" required max={today} defaultValue={today} /></label>
        <label className="block"><span className={label}>{out ? "What for" : "Where from"}</span><input className="field" name="note" maxLength={200} /></label>
        <label className="block"><span className={label}>{out ? "Paid by" : "Put in by"}</span><select className="field" name="paid_by" defaultValue={me}><option value="">Business account</option>{OWNERS.map((o) => <option key={o}>{o}</option>)}</select></label>
      </div>
    </Form>
  );
}
