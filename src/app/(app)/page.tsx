import Link from "next/link";
import { CheckCircle, Coins, Plus, UsersThree } from "@phosphor-icons/react/dist/ssr";
import { deleteStale, finishFollowUp } from "@/app/actions";
import { Form } from "@/components/Form";
import { Avatar, Empty, firstMessage, Head, Hero, Reach, Stage } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { OPEN_STAGES } from "@/lib/const";
import { q } from "@/lib/db";
import { addDays, ago, dayLabel, inr, todayIST } from "@/lib/format";
import { listBudgets, monthTotals, totals } from "@/lib/money";
import { followUps, noNextStep, numbersSince, paymentsDue, pipeline, staleCount, uncontacted } from "@/lib/queries";

const list = "divide-y divide-line border-t border-line";
const row = "flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-bg/60 md:px-6";

export default async function TodayPage() {
  const me = await requireUser();
  const today = todayIST(), month = today.slice(0, 7);
  const [fresh, due, loose, pay, week, stale, pipe, cash, spent, budgets] = await Promise.all([
    uncontacted(), followUps(today), noNextStep(), paymentsDue(addDays(today, 7)), numbersSince(addDays(today, -6)), staleCount(),
    pipeline(), totals(q), monthTotals(q, month, month), listBudgets(q),
  ]);
  const date = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(new Date());
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const jobs = [fresh.length && `${fresh.length} new ${fresh.length === 1 ? "lead" : "leads"} to contact`, due.length && `${due.length} ${due.length === 1 ? "follow-up" : "follow-ups"} due`].filter(Boolean).join(" and ");
  const hand = cash.came - cash.went, plan = budgets.reduce((t, b) => t + b.amount, 0);
  const open = pipe.reduce((t, p) => ({ n: t.n + p.n, value: t.value + p.value }), { n: 0, value: 0 });
  const most = Math.max(1, ...pipe.map((p) => p.n));
  return (
    <>
      <Hero title={`${hello}, ${me}`} sub={`${date}. ${jobs ? `${jobs}.` : "Nothing is waiting for you."}`}
        actions={<><Link href="/money" className="btn btn-ghost">Add expense</Link><Link href="/leads/new" className="btn btn-amber"><Plus size={18} weight="bold" />Add lead</Link></>}
        stats={[
          { label: "Open deals", value: inr(open.value), note: `${open.n} open ${open.n === 1 ? "lead" : "leads"}`, href: "/leads" },
          { label: "Payments due this week", value: inr(pay.reduce((t, p) => t + p.amount, 0)), note: pay.length ? `${pay.length} to collect` : "none", href: "/projects" },
          { label: "Spent this month", value: inr(spent[0]?.went ?? 0), note: plan ? `budget ${inr(plan)}` : "no budget set", href: "/money" },
          { label: "In hand now", value: <span className={hand < 0 ? "text-[#FFB4A3]" : "text-amber"}>{hand < 0 ? "-" : ""}{inr(Math.abs(hand))}</span>, note: "after all spending", href: "/money" },
        ]} />
      <div className="rise grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="panel">
            <Head n={fresh.length}>New leads to contact</Head>
            {fresh.length ? <ul className={list}>{fresh.map((l) => (
              <li key={l.id} className={row}>
                <div className="flex min-w-0 flex-1 basis-72 items-center gap-4"><Avatar name={l.name} /><div className="min-w-0">
                  <Link href={`/leads/${l.id}`} className="link text-lg leading-snug">{l.name}</Link>
                  <p className="text-soft">{[l.business, l.city, l.need].filter(Boolean).join(", ")}</p>
                  <p className="text-sm font-medium text-amber-ink">Waiting {ago(l.received_at)}</p>
                </div></div>
                <Reach phone={l.phone} name={l.name} text={firstMessage(l, me)} />
              </li>))}</ul> : <Empty icon={<UsersThree size={24} />}>Nobody is waiting. New leads from the website show up here.</Empty>}
          </section>
          <section className="panel">
            <Head n={due.length}>Follow up today</Head>
            {due.length ? <ul className={list}>{due.map((l) => (
              <li key={l.id} className={row}>
                <div className="flex min-w-0 flex-1 basis-72 items-center gap-4"><Avatar name={l.name} /><div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><Link href={`/leads/${l.id}`} className="link text-lg">{l.name}</Link><Stage stage={l.stage} /></div>
                  <p className="text-soft">{l.follow_up_note || l.business}</p>
                  <p className={`text-sm font-medium ${l.next_follow_up! < today ? "text-red" : "text-soft"}`}>{dayLabel(l.next_follow_up!, today)}{l.owner && `, ${l.owner}`}</p>
                </div></div>
                <div className="flex flex-wrap gap-2">
                  <Reach phone={l.phone} name={l.name} />
                  <Form action={finishFollowUp} submit="Done" tone="btn-2"><input type="hidden" name="id" value={l.id} /></Form>
                </div>
              </li>))}</ul> : <Empty icon={<CheckCircle size={24} />}>No follow-ups due.</Empty>}
          </section>
          {loose.length > 0 && (
            <section className="panel">
              <Head n={loose.length}>Open leads with no reminder</Head>
              <ul className={list}>{loose.map((l) => (
                <li key={l.id} className={row}><span><Link href={`/leads/${l.id}`} className="link">{l.name}</Link> <span className="text-soft">{l.business}</span></span><Stage stage={l.stage} /></li>))}</ul>
            </section>
          )}
        </div>
        <div className="space-y-6">
          <section className="panel">
            <Head side={<Link href="/leads" className="link text-sm">Open the board</Link>}>Open leads by stage</Head>
            <dl className="num space-y-3 px-5 pb-6 md:px-6">{OPEN_STAGES.map((name) => {
              const p = pipe.find((x) => x.stage === name);
              return (
                <div key={name} className="grid grid-cols-[7rem_minmax(0,1fr)_1.5rem] items-center gap-3">
                  <dt className="text-soft">{name}</dt>
                  <dd className="h-5" title={p?.value ? `${name}: ${inr(p.value)}` : undefined}>{!!p?.n && <i className="grow block h-full rounded-r-[4px] bg-in" style={{ width: `${(p.n / most) * 100}%` }} />}</dd>
                  <dd className="text-right font-bold">{p?.n ?? 0}</dd>
                </div>);
            })}</dl>
          </section>
          <section className="panel">
            <Head>Payments due this week</Head>
            {pay.length ? <ul className={list}>{pay.map((p) => (
              <li key={p.id} className="flex items-start justify-between gap-4 px-5 py-4 md:px-6">
                <div><Link href={`/projects/${p.project_id}`} className="link">{p.project}</Link><p className="text-soft">{p.label}</p></div>
                <div className="num text-right"><p className="font-bold">{inr(p.amount)}</p><p className={`text-sm font-medium ${p.due_on < today ? "text-red" : "text-soft"}`}>{dayLabel(p.due_on, today)}</p></div>
              </li>))}</ul> : <Empty icon={<Coins size={24} />}>Nothing due in the next 7 days.</Empty>}
          </section>
          <section className="panel">
            <Head>Last 7 days</Head>
            <dl className="num grid grid-cols-3 gap-x-4 gap-y-5 px-5 pb-5 md:px-6">
              {([["Leads", week.leads], ["Contacted", week.contacted], ["Qualified", week.qualified], ["Calls", week.calls], ["Proposals", week.proposals], ["Won", week.won]] as const)
                .map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="text-sm text-soft">{k}</dt><dd className="text-2xl font-bold leading-tight tracking-tight">{v}</dd></div>)}
            </dl>
            <dl className="num grid grid-cols-2 border-t border-line">
              {([["Ad spend", week.spend], ["Money received", week.received]] as const).map(([k, v]) => <div key={k} className="px-5 py-4 first:border-r first:border-line md:px-6"><dt className="text-sm text-soft">{k}</dt><dd className="text-xl font-bold">{inr(v)}</dd></div>)}
            </dl>
          </section>
          {stale > 0 && (
            <section className="panel p-5">
              <h2 className="text-lg font-bold">Old leads to delete</h2>
              <p className="mb-4 mt-1 text-soft">{stale} {stale === 1 ? "lead has" : "leads have"} had no activity for 12 months. Our privacy policy says we delete them. This cannot be undone.</p>
              <Form action={deleteStale} submit={`Delete ${stale} old ${stale === 1 ? "lead" : "leads"}`} tone="btn-2" />
            </section>
          )}
        </div>
      </div>
    </>
  );
}
