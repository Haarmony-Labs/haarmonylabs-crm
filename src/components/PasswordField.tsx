"use client";
import { useId, useState } from "react";
import { Eye, EyeSlash } from "@phosphor-icons/react";

export function PasswordField({ name = "password", label = "Password", fresh, hint }: { name?: string; label?: string; fresh?: boolean; hint?: string }) {
  const [show, setShow] = useState(false);
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">{label}</label>
      <div className="relative">
        <input id={id} aria-describedby={hint ? `${id}-hint` : undefined} className="field !min-h-[52px] !pr-14" name={name} type={show ? "text" : "password"} autoComplete={fresh ? "new-password" : "current-password"} required />
        <button type="button" onClick={() => setShow(!show)} aria-label={`${show ? "Hide" : "Show"} ${label.toLowerCase()}`} className="absolute inset-y-1 right-1 grid w-11 place-items-center rounded-lg text-soft transition-colors hover:bg-teal-tint hover:text-teal">{show ? <EyeSlash size={20} /> : <Eye size={20} />}</button>
      </div>
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-soft">{hint}</p>}
    </div>
  );
}
