"use client";
import { useOptimistic, useState, useTransition } from "react";
import { setStage } from "@/app/actions";
import { STAGES } from "@/lib/const";

export function StagePicker({ id, stage }: { id: string; stage: string }) {
  const [now, set] = useOptimistic(stage);
  const [, start] = useTransition();
  const [error, setError] = useState("");
  const go = (s: string) => start(async () => {
    set(s);
    try {
      setError((await setStage(id, s)).error ?? "");
    } catch {
      setError("Not saved. Check your connection and try again.");
    }
  });
  return (
    <div>
      <div role="group" aria-label="Stage" className="panel grid grid-cols-2 gap-1 p-1.5 sm:grid-cols-4 xl:grid-cols-7">
        {STAGES.map((s) => (
          <button key={s} type="button" aria-pressed={s === now} onClick={() => go(s)}
            className={`min-h-11 rounded-[11px] px-2 font-bold transition-colors ${s === now ? "bg-teal text-white" : STAGES.indexOf(s) < STAGES.indexOf(now as typeof s) && now !== "Lost" ? "bg-teal-tint text-teal hover:bg-[#D3E6E9]" : "text-soft hover:bg-bg hover:text-teal"}`}>{s}</button>
        ))}
      </div>
      {error && <p role="alert" className="mt-2 font-medium text-red">{error}</p>}
    </div>
  );
}
