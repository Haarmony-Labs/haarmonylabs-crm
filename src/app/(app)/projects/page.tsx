import type { Metadata } from "next";
import Link from "next/link";
import { Briefcase, Plus } from "@phosphor-icons/react/dist/ssr";
import { Empty, Stage, Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { PROJECT_STAGES } from "@/lib/const";
import { dayLabel, inr, todayIST } from "@/lib/format";
import { listProjects } from "@/lib/queries";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  await requireUser();
  const list = await listProjects(), today = todayIST();
  const dueText = (p: { due: string | null; stage: string }) => (p.due && p.stage !== "Live" && p.stage !== "Closed" ? dayLabel(p.due, today) : "");
  return (
    <>
      <Title actions={<Link href="/projects/new" className="btn"><Plus size={18} weight="bold" />Add project</Link>} sub="The work we are doing, and what has been paid for it.">Projects</Title>
      {list.length ? <ul className="rise grid gap-5 md:grid-cols-2 2xl:grid-cols-3">{list.map((p) => {
        const at = PROJECT_STAGES.findIndex((x) => x === p.stage), paid = p.price ? Math.min(100, (p.received / p.price) * 100) : 0;
        return (
          <li key={p.id} className="panel lift relative flex flex-col p-5 md:p-6">
            <div className="flex items-start justify-between gap-3"><Stage stage={p.stage} /><span className={`text-sm font-medium ${p.due && p.due < today ? "text-red" : "text-soft"}`}>{dueText(p)}</span></div>
            <h2 className="mt-4 text-xl font-bold leading-tight tracking-tight"><Link href={`/projects/${p.id}`} className="after:absolute after:inset-0 after:rounded-[16px] hover:text-teal">{p.name}</Link></h2>
            <p className="mb-6 mt-1 text-soft">{[p.client, p.type, p.owner].filter(Boolean).join(", ")}</p>
            <div aria-hidden className="mb-5 mt-auto flex gap-1">{PROJECT_STAGES.map((x, i) => <i key={x} className={`h-1.5 flex-1 rounded-[3px] ${i <= at ? "bg-teal" : "bg-line"}`} />)}</div>
            <div className="num flex items-baseline justify-between gap-3"><p><b className="text-2xl tracking-tight">{inr(p.received)}</b> <span className="text-soft">of {inr(p.price)}</span></p><span className="text-sm font-medium text-soft">{Math.round(paid)}% paid</span></div>
          </li>);
      })}</ul> : <div className="panel pt-5"><Empty icon={<Briefcase size={24} />}>No projects yet. Open a lead and choose Start project when they say yes.</Empty></div>}
    </>
  );
}
