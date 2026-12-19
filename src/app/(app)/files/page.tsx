import type { Metadata } from "next";
import Link from "next/link";
import { FolderOpen, MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";
import { FileCard } from "@/components/FileCard";
import { Empty, Title } from "@/components/ui";
import { Upload } from "@/components/Upload";
import { requireUser } from "@/lib/auth";
import { FOLDERS } from "@/lib/const";
import { fileSize } from "@/lib/format";
import { folderCounts, listFiles, listProjects } from "@/lib/queries";

export const metadata: Metadata = { title: "Files" };

export default async function FilesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const folder = FOLDERS.find((f) => f === sp.folder) ?? "", search = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const [files, counts, projects] = await Promise.all([listFiles(folder, search), folderCounts(), listProjects()]);
  const all = counts.reduce((t, c) => ({ n: t.n + c.n, size: t.size + c.size }), { n: 0, size: 0 });
  const tabs = [{ name: "All files", folder: "", n: all.n }, ...FOLDERS.map((f) => ({ name: f, folder: f, n: counts.find((c) => c.folder === f)?.n ?? 0 }))];
  return (
    <>
      <Title sub={`Logos, posters, templates and client papers. Only you two can open them.${all.n ? ` ${fileSize(all.size)} used.` : ""}`}
        actions={<form role="search" className="flex gap-2">{folder && <input type="hidden" name="folder" value={folder} />}<input className="field min-w-0" type="search" name="q" defaultValue={search} aria-label="Search files" placeholder="File or project name" /><button className="btn btn-2" aria-label="Search"><MagnifyingGlass size={18} /></button></form>}>Files</Title>
      <Upload key={folder} folder={folder || "Documents"} />
      <nav aria-label="Folders" className="my-6 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Link key={t.name} href={t.folder ? `/files?folder=${encodeURIComponent(t.folder)}` : "/files"} aria-current={t.folder === folder ? "page" : undefined}
            className={`num flex min-h-11 items-center gap-2.5 rounded-[10px] px-4 font-bold transition-colors ${t.folder === folder ? "bg-teal text-white" : "bg-white text-soft hover:bg-teal-tint hover:text-teal"}`}>{t.name}<span className={t.folder === folder ? "text-amber" : "font-medium"}>{t.n}</span></Link>))}
      </nav>
      {files.length ? <ul className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{files.map((f) => <FileCard key={f.id} f={f} projects={projects} />)}</ul>
        : <div className="panel pt-5"><Empty icon={<FolderOpen size={24} />}>{search ? `No file matches "${search}".` : "This folder is empty. Drop a file above to save it here."}</Empty></div>}
    </>
  );
}
