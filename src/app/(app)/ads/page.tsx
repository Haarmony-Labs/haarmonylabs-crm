import type { Metadata } from "next";
import { addAd, logSpend } from "@/app/actions";
import { BarChart } from "@/components/BarChart";
import { Form } from "@/components/Form";
import { Empty, Field, Head, Hero } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { addDays, inr, shortDay, todayIST } from "@/lib/format";
import { adResults, dailySpend, recentSpend, type AdResult } from "@/lib/queries";

export const metadata: Metadata = { title: "Ads" };

const per = (spend: number, n: number) => (spend && n ? inr(spend / n) : "-");
const heads = ["Spend", "Leads", "Cost per lead", "Qualified", "Cost per qualified", "Won", "Sold", "Received"];
const cells = (a: AdResult) => [inr(a.spend), a.leads, per(a.spend, a.leads), a.qualified, per(a.spend, a.qualified), a.won, inr(a.sold), inr(a.received)];
const td = "px-3 py-3 last:pr-5";

export default async function AdsPage() {
  await requireUser();
  const today = todayIST();
  const [ads, spend, days] = await Promise.all([adResults(), recentSpend(), dailySpend(addDays(today, -13))]);
  const sum = (k: "spend" | "leads" | "qualified" | "won" | "sold" | "received") => ads.reduce((t, a) => t + a[k], 0);
  const total: AdResult = { id: "", name: "All ads", spend: sum("spend"), leads: sum("leads"), qualified: sum("qualified"), won: sum("won"), sold: sum("sold"), received: sum("received") };
  return (
    <>
      <Hero title="Ads" sub="What each ad costs and what it brings in, since the first day." stats={[
        { label: "Spent on ads", value: inr(total.spend) }, { label: "Leads", value: total.leads, note: total.spend && total.leads ? `${per(total.spend, total.leads)} each` : undefined },
        { label: "Qualified leads", value: total.qualified, note: total.spend && total.qualified ? `${per(total.spend, total.qualified)} each` : undefined }, { label: "Received from ad clients", value: <span className="text-amber">{inr(total.received)}</span>, note: `${total.won} won` },
      ]} />
      <section className="panel mb-6"><Head>Spend per day, last 14 days</Head><div className="px-5 pb-5 md:px-6"><BarChart title="Ad spend per day" series={[{ name: "Ad spend", color: "var(--color-out)" }]}
        rows={Array.from({ length: 14 }, (_, i) => { const d = addDays(today, i - 13); return { label: i % 2 ? String(Number(d.slice(8))) : "", full: shortDay(d), values: [days.find((x) => x.day === d)?.amount ?? 0] }; })} /></div></section>
      <section className="panel mb-6 overflow-x-auto" tabIndex={0} aria-label="Ad results">
        {ads.length ? (
          <table className="num w-full min-w-[860px] text-right">
            <thead><tr className="border-b border-line text-sm text-soft"><th className="px-5 py-3 text-left font-medium">Ad</th>{heads.map((h) => <th key={h} className={`${td} font-medium`}>{h}</th>)}</tr></thead>
            <tbody>{ads.map((a) => <tr key={a.id} className="border-t border-line transition-colors first:border-0 hover:bg-bg/60"><th className="px-5 py-3 text-left font-bold">{a.name}</th>{cells(a).map((c, i) => <td key={i} className={td}>{c}</td>)}</tr>)}</tbody>
            {ads.length > 1 && <tfoot><tr className="border-t border-line font-bold"><th className="px-5 py-3 text-left">{total.name}</th>{cells(total).map((c, i) => <td key={i} className={td}>{c}</td>)}</tr></tfoot>}
          </table>
        ) : <div className="pt-5"><Empty>No ads yet. Add one below, or import a Meta leads file and its ads are added for you.</Empty></div>}
      </section>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <section className="panel p-5 md:p-6">
            <h2 className="mb-1 text-lg font-bold">Log spend</h2>
            <p className="mb-4 text-soft">Copy the amount for the day from Ads Manager. Saving the same ad and day again replaces it.</p>
            <Form action={logSpend} submit="Save spend" className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Ad" className="sm:col-span-2"><select className="field" name="ad_id" required defaultValue=""><option value="" disabled>Choose an ad</option>{ads.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
                <Field label="Day"><input className="field" type="date" name="day" required max={today} defaultValue={today} /></Field>
                <Field label="Amount in ₹" hint="before GST"><input className="field num" name="amount" inputMode="decimal" required maxLength={12} /></Field>
              </div>
            </Form>
          </section>
          <section className="panel p-5 md:p-6">
            <h2 className="mb-1 text-lg font-bold">Add an ad</h2>
            <p className="mb-4 text-soft">Use the exact ad name from Ads Manager, so imported leads match it.</p>
            <Form action={addAd} submit="Add ad" tone="btn-2" clear className="space-y-4"><Field label="Ad name"><input className="field" name="name" required maxLength={200} /></Field></Form>
          </section>
        </div>
        <section className="panel">
          <Head>Latest spend</Head>
          {spend.length ? <ul className="num max-h-[520px] divide-y divide-line border-t border-line overflow-y-auto">{spend.map((s) => (
            <li key={s.id} className="grid grid-cols-[5rem_1fr_auto] gap-3 px-5 py-3"><span className="text-soft">{shortDay(s.day)}</span><span className="truncate">{s.name}</span><span className="font-bold">{inr(s.amount)}</span></li>))}</ul> : <Empty>No spend logged yet.</Empty>}
        </section>
      </div>
    </>
  );
}
