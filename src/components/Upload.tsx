"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { UploadSimple } from "@phosphor-icons/react";
import { finishUpload, startUpload } from "@/app/actions";
import { FOLDERS } from "@/lib/const";

/** Drop files here, or choose them. They go straight to private storage. */
export function Upload({ folder = "Documents", project = "", slim }: { folder?: string; project?: string; slim?: boolean }) {
  const [to, setTo] = useState(folder);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState("");
  const [said, setSaid] = useState<{ ok?: string; errors: string[] }>({ errors: [] });
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function send(list: FileList | null) {
    const files = [...(list ?? [])];
    if (!files.length || busy) return;
    setSaid({ errors: [] });
    const errors: string[] = [];
    for (const [i, file] of files.entries()) {
      setBusy(`Uploading ${i + 1} of ${files.length}: ${file.name}`);
      try {
        const go = await startUpload({ name: file.name, size: file.size, type: file.type, folder: to, project });
        if ("error" in go) { errors.push(go.error); continue; }
        const put = await fetch(go.url, { method: "PUT", headers: { "content-type": file.type || "application/octet-stream" }, body: file });
        const done = put.ok ? await finishUpload(go.id) : { error: `${file.name} could not be uploaded. Try again.` };
        if (done.error) errors.push(done.error);
      } catch {
        errors.push(`${file.name} was not saved. Check your connection and try again.`);
      }
    }
    const good = files.length - errors.length;
    setBusy("");
    setSaid({ ok: good ? `${good} ${good === 1 ? "file" : "files"} saved in ${to}` : undefined, errors });
    if (input.current) input.current.value = "";
    router.refresh();
  }
  return (
    <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
      onDrop={(e) => { e.preventDefault(); setOver(false); send(e.dataTransfer.files); }}
      className={`rounded-[14px] border-2 border-dashed transition-colors ${slim ? "p-4" : "p-5 md:p-6"} ${over ? "border-teal bg-teal-tint" : "border-line-2 bg-white/60"}`}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
        {!slim && <span className="grid size-14 shrink-0 place-items-center rounded-[14px] bg-teal text-amber"><UploadSimple size={26} weight="bold" /></span>}
        <div className="min-w-48 flex-1"><p className="font-bold">Drop files here to save them</p><p className="text-sm text-soft">Up to 50 MB each. Never files with passwords in them.</p></div>
        <div className="flex flex-wrap gap-2">
          <select className="field !w-auto" aria-label="Folder to save in" value={to} onChange={(e) => setTo(e.target.value)} disabled={!!busy}>{FOLDERS.map((f) => <option key={f}>{f}</option>)}</select>
          <button type="button" className="btn" disabled={!!busy} onClick={() => input.current?.click()}>Choose files</button>
          <input ref={input} type="file" multiple hidden aria-label="Files to upload" onChange={(e) => send(e.target.files)} />
        </div>
      </div>
      <div role="status" className="font-medium">
        {busy && <p className="mt-3 break-words text-teal">{busy}</p>}
        {said.ok && <p className="mt-3 text-teal">{said.ok}</p>}
        {said.errors.map((e) => <p key={e} className="mt-3 break-words text-red">{e}</p>)}
      </div>
    </div>
  );
}
