import type { Metadata } from "next";
import Link from "next/link";
import { MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";
import { Board } from "@/components/Board";
import { Options, Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { OWNERS } from "@/lib/const";
import { ago, dayLabel, todayIST } from "@/lib/format";
import { listLeads, type Lead } from "@/lib/queries";

export const metadata: Metadata = { title: "Leads" };

const when = (l: Lead, today: string) => {
  if (l.stage === "Won" || l.stage === "Lost") return "";
  if (l.next_follow_up) return dayLabel(l.next_follow_up, today);
  return l.stage === "New" ? `Waiting ${ago(l.received_at)}` : "No reminder";
};

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const search = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const owner = OWNERS.find((o) => o === sp.owner) ?? "";
  const leads = await listLeads(search, owner), today = todayIST();
  return (
    <>
      <Title actions={<><Link href="/leads/import" className="btn btn-2">Import from Meta</Link><Link href="/leads/new" className="btn">Add lead</Link></>} sub="Drag a card to the next stage, or change it on the card.">Leads</Title>
      <form role="search" className="mb-5 flex flex-wrap gap-2">
        <input className="field min-w-0 sm:max-w-xs" type="search" name="q" defaultValue={search} aria-label="Search leads" placeholder="Name, business, city, phone" />
        <select className="field !w-auto" name="owner" defaultValue={owner} aria-label="Owner"><option value="">Both partners</option><Options list={OWNERS} /></select>
        <button className="btn btn-2"><MagnifyingGlass size={18} />Search</button>
        {(search || owner) && <Link href="/leads" className="btn btn-2">Clear</Link>}
      </form>
      <Board cards={leads.map((l) => ({
        id: l.id, name: l.name, business: l.business, city: l.city, stage: l.stage, source: l.source, owner: l.owner,
        value: l.value, when: when(l, today), late: !!l.next_follow_up && l.next_follow_up < today,
      }))} />
      <p className="mt-4 text-sm text-soft">Won and Lost show the last 90 days. Search finds older ones.</p>
    </>
  );
}
