"use client";
import { useState } from "react";
import { Eye, EyeSlash } from "@phosphor-icons/react";

export function PasswordField() {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor="password" className="mb-1.5 block text-sm font-bold">Password</label>
      <div className="relative">
        <input id="password" className="field !min-h-[52px] !pr-14" name="password" type={show ? "text" : "password"} autoComplete="current-password" required />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute inset-y-1 right-1 grid w-11 place-items-center rounded-lg text-soft transition-colors hover:bg-teal-tint hover:text-teal">{show ? <EyeSlash size={20} /> : <Eye size={20} />}</button>
      </div>
    </div>
  );
}
