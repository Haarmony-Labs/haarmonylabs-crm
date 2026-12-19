import { DotsThree, DownloadSimple, File, FileDoc, FileImage, FilePdf, FileText, FileXls, FileZip } from "@phosphor-icons/react/dist/ssr";
import { deleteFile, updateFile } from "@/app/actions";
import { Form } from "./Form";
import { Field, Options } from "./ui";
import { FOLDERS } from "@/lib/const";
import { fileSize, shortDay, todayIST } from "@/lib/format";
import type { SavedFile } from "@/lib/queries";

const icons: [RegExp, typeof File][] = [[/\.docx?$/i, FileDoc], [/\.pdf$/i, FilePdf], [/\.(xlsx?|csv)$/i, FileXls], [/\.(zip|rar|7z)$/i, FileZip], [/\.(txt|md|html?)$/i, FileText], [/\.(svg|ai|psd|png|jpe?g|webp|gif)$/i, FileImage]];

export function FileCard({ f, projects }: { f: SavedFile; projects: { id: string; name: string }[] }) {
  const Icon = icons.find(([r]) => r.test(f.name))?.[1] ?? File;
  const picture = /^image\/(png|jpeg|webp|gif)$/.test(f.type);
  const id = <input type="hidden" name="id" value={f.id} />;
  return (
    <li className="panel lift flex flex-col p-2">
      <a href={`/files/${f.id}`} target="_blank" rel="noopener noreferrer" aria-label={`Open ${f.name}`} className={`grid h-40 place-items-center overflow-hidden rounded-[11px] ${picture ? "bg-[#DCE7E9]" : "bg-teal-tint text-teal"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- private file behind a login, the image optimiser cannot open it */}
        {picture ? <img src={`/files/${f.id}`} alt="" loading="lazy" className="h-40 w-full object-contain" /> : <Icon size={56} weight="duotone" />}
      </a>
      <div className="flex items-start gap-1 pl-2.5 pt-3">
        <div className="min-w-0 flex-1"><p className="line-clamp-2 break-words font-bold leading-snug">{f.name}</p><p className="num mt-0.5 truncate text-sm text-soft">{fileSize(f.size)}, {shortDay(todayIST(new Date(f.created_at)))}{f.project && `, ${f.project}`}</p></div>
        <a href={`/files/${f.id}?download=1`} aria-label={`Download ${f.name}`} title="Download" className="grid size-11 shrink-0 place-items-center rounded-[10px] text-teal transition-colors hover:bg-teal-tint"><DownloadSimple size={20} weight="bold" /></a>
      </div>
      <details className="mt-auto px-2.5 pb-1.5">
        <summary className="flex min-h-9 w-fit list-none items-center gap-1.5 text-sm font-medium text-soft hover:text-teal" aria-label={`Change or delete ${f.name}`}><DotsThree size={20} weight="bold" />Change</summary>
        <Form key={`${f.folder}|${f.project_id}`} action={updateFile} submit="Save" tone="btn-2" className="space-y-3 pb-4 pt-2">{id}
          <Field label="Name"><input className="field" name="name" required maxLength={200} defaultValue={f.name} /></Field>
          <Field label="Folder"><select className="field" name="folder" defaultValue={f.folder}><Options list={FOLDERS} /></select></Field>
          <Field label="Project"><select className="field" name="project_id" defaultValue={f.project_id ?? ""}><option value="">None</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        </Form>
        <Form action={deleteFile} submit="Delete file" tone="btn-2" className="space-y-3 border-t border-line py-3">{id}
          <label className="flex items-start gap-2.5 text-sm"><input type="checkbox" name="confirm" value="yes" required className="mt-0.5 size-5 shrink-0 accent-teal" />Delete for both partners. It cannot be undone.</label>
        </Form>
      </details>
    </li>
  );
}
