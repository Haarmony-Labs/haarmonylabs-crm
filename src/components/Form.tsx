"use client";
import { startTransition, useActionState, useEffect, useRef } from "react";
import type { State } from "@/app/actions";

/** A form that shows "Saving", the error, or the result. What was typed stays there if saving fails. */
export function Form({ action, submit, className = "", tone = "", clear, children }: {
  action: (s: State, f: FormData) => Promise<State>; submit: string; className?: string; tone?: string; clear?: boolean; children?: React.ReactNode;
}) {
  const [state, run, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok && clear) ref.current?.reset(); }, [state, clear]);
  return (
    <form ref={ref} className={className} onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      startTransition(() => run(data));
    }}>
      {children}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <button className={`btn ${tone}`} disabled={pending}>{pending ? "Saving" : submit}</button>
        <p role="status" className={`text-sm font-medium ${state.error ? "text-red" : "text-teal"}`}>{!pending && (state.error ?? state.ok)}</p>
      </div>
    </form>
  );
}
