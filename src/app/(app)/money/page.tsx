import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, CaretLeft, CaretRight, Plus, Receipt } from "@phosphor-icons/react/dist/ssr";
import { deleteMoney, saveBudgets } from "@/app/actions";
import { BarChart } from "@/components/BarChart";
import { Form } from "@/components/Form";
import { MoneyForm } from "@/components/MoneyForm";
import { Empty, Field, Head, Hero } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { OUT_CATEGORIES } from "@/lib/const";
import { q } from "@/lib/db";
import { addMonths, inr, monthName, shortDay, todayIST } from "@/lib/format";
import { listBudgets, monthEntries, monthTotals, totals } from "@/lib/money";

export const metadata: Metadata = { title: "Money" };

export default async function MoneyPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireUser();
  const today = todayIST(), now = today.slice(0, 7), { m } = await searchParams;
  const month = typeof m === "string" && /^20\d{2}-(0[1-9]|1[0-2])$/.test(m) && m <= now ? m : now;
  const [entries, all, trend, budgets] = await Promise.all([monthEntries(q, month), totals(q), monthTotals(q, addMonths(month, -5), month), listBudgets(q)]);
  const add = (k: "in" | "out") => entries.filter((e) => e.kind === k).reduce((t, e) => t + e.amount, 0);
  const went = add("out"), plan = budgets.reduce((t, b) => t + b.amount, 0), hand = all.came - all.went;
  const rows = OUT_CATEGORIES.map((c) => ({ c, spent: entries.filter((e) => e.kind === "out" && e.category === c).reduce((t, e) => t + e.amount, 0), budget: budgets.find((b) => b.category === c)?.amount ?? 0 }))
    .filter((r) => r.spent || r.budget).sort((a, b) => b.spent - a.spent);
  const most = Math.max(1, ...rows.map((r) => r.spent));
  const planned = rows.filter((r) => r.budget).reduce((t, r) => t + r.spent, 0);
  const step = "grid size-11 place-items-center rounded-[10px] border border-white/20 bg-white/8 transition-colors hover:bg-white/16";
  return (
    <>
      <Hero title="Money" sub="What we put in, what clients paid and what we spent."
        actions={<nav aria-label="Month" className="flex items-center gap-2"><Link href={`/money?m=${addMonths(month, -1)}`} aria-label="Month before" className={step}><CaretLeft size={18} weight="bold" /></Link>
          <span className="min-w-36 text-center font-bold">{monthName(month)}</span>
          {month < now ? <Link href={`/money?m=${addMonths(month, 1)}`} aria-label="Next month" className={step}><CaretRight size={18} weight="bold" /></Link> : <span className={`${step} opacity-40`} aria-hidden><CaretRight size={18} weight="bold" /></span>}</nav>}
        stats={[
          { label: "In hand now", value: <span className={hand < 0 ? "text-[#FFB4A3]" : "text-amber"}>{hand < 0 ? "-" : ""}{inr(Math.abs(hand))}</span>, note: "all time" },
          { label: "Came in", value: inr(add("in")), note: monthName(month) },
          { label: "Spent", value: inr(went), note: monthName(month) },
          { label: "Budget left", value: plan ? `${plan < planned ? "-" : ""}${inr(Math.abs(plan - planned))}` : "Not set", note: plan ? `of ${inr(plan)} a month` : "Set it below" },
        ]} />
      <div className="rise grid items-start gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="panel">
            <Head>Last 6 months</Head>
            <div className="px-5 pb-5 md:px-6"><BarChart title="Money in and out per month" series={[{ name: "Came in", color: "var(--color-in)" }, { name: "Spent", color: "var(--color-out)" }]}
              rows={[-5, -4, -3, -2, -1, 0].map((n) => { const x = addMonths(month, n), t = trend.find((r) => r.month === x); return { label: monthName(x, "short"), full: monthName(x), values: [t?.came ?? 0, t?.went ?? 0] }; })} /></div>
          </section>
          <section className="panel">
            <Head>{monthName(month)}</Head>
            {entries.length ? <ul className="divide-y divide-line border-t border-line">{entries.map((e) => (
              <li key={e.id} className="num flex items-start gap-4 px-5 py-4 md:px-6">
                <span className={`grid size-11 shrink-0 place-items-center rounded-[11px] ${e.kind === "in" ? "bg-teal-tint text-teal" : "bg-amber-tint text-amber-ink"}`}>{e.kind === "in" ? <ArrowDownLeft size={20} weight="bold" /> : <ArrowUpRight size={20} weight="bold" />}</span>
                <div className="min-w-0 flex-1">
                  <p className="break-words font-bold">{e.project_id ? <Link className="link" href={`/projects/${e.project_id}`}>{e.note}</Link> : e.note || e.category}</p>
                  <p className="text-sm text-soft">{[shortDay(e.day), e.note && e.category, e.paid_by].filter(Boolean).join(", ")}</p>
                  {!e.project_id && <details className="mt-1 text-sm"><summary className="w-fit text-soft hover:text-teal">Remove</summary><Form action={deleteMoney} submit="Remove this entry" tone="btn-2" className="mt-2"><input type="hidden" name="id" value={e.id} /></Form></details>}
                </div>
                <p className="text-lg font-bold"><span className="sr-only">{e.kind === "in" ? "Came in" : "Spent"} </span>{e.kind === "in" ? "+" : "-"}{inr(e.amount)}</p>
              </li>))}</ul> : <Empty icon={<Receipt size={24} />}>Nothing written down for {monthName(month)}.</Empty>}
          </section>
        </div>
        <div className="space-y-6">
          <section className="panel p-5 md:p-6">
            <h2 className="mb-4 text-lg font-bold tracking-tight">Add money in or out</h2>
            <MoneyForm today={today} me={me} />
            <p className="mt-4 text-sm text-soft">For ads, add what you paid Meta as a top-up. The daily spend on the Ads page does not change this balance. Client payments come in by themselves when you mark them received on a project.</p>
          </section>
          <section className="panel">
            <Head>Budget</Head>
            <ul className="num space-y-5 px-5 pb-5 md:px-6">{rows.map((r) => {
              const over = r.budget > 0 && r.spent > r.budget;
              return (
                <li key={r.c}>
                  <p className="flex flex-wrap justify-between gap-x-3"><span className="font-medium">{r.c}</span><span><b>{inr(r.spent)}</b>{r.budget > 0 && <span className="text-soft"> of {inr(r.budget)}</span>}</span></p>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-[4px] bg-bg"><i className={`grow block h-full rounded-r-[4px] ${over ? "bg-red" : "bg-out"}`} style={{ width: `${Math.min(100, (r.spent / (r.budget || most)) * 100)}%` }} /></div>
                  <p className={`mt-1 text-sm ${over ? "font-medium text-red" : "text-soft"}`}>{over ? `${inr(r.spent - r.budget)} over budget` : r.budget ? `${inr(r.budget - r.spent)} left` : "No budget set"}</p>
                </li>);
            })}{!rows.length && <li className="text-soft">Set how much you want to spend on each thing in a month, and this shows what is left.</li>}</ul>
            <details className="border-t border-line px-5 py-4 md:px-6"><summary className="sum link">Set monthly budgets<Plus size={18} weight="bold" /></summary>
              <Form action={saveBudgets} submit="Save budgets" className="mt-4"><div className="mb-5 grid gap-4 sm:grid-cols-2">{OUT_CATEGORIES.map((c) => <Field key={c} label={c}><input className="field num" name={c} inputMode="decimal" maxLength={12} defaultValue={budgets.find((b) => b.category === c)?.amount ?? ""} /></Field>)}</div></Form>
            </details>
          </section>
        </div>
      </div>
    </>
  );
}
