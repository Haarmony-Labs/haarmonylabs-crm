import type { Run } from "./db.ts";
import type { MetaLead } from "./metacsv.ts";

/** Moves a lead to a stage and writes it in the history. Does nothing when it is already there. */
export async function moveStage(run: Run, id: string, stage: string, by: string) {
  const rows = await run<{ id: string }>(
    `update leads set stage=$2, updated_at=now(),
       owner = case when owner='' then $3 else owner end,
       contacted_at = case when $2 in ('New','Lost') then contacted_at else coalesce(contacted_at, now()) end,
       closed_at = case when $2 in ('Won','Lost') then now() else null end,
       next_follow_up = case when $2 in ('Won','Lost') then null else next_follow_up end
     where id=$1 and stage<>$2 returning id`, [id, stage, by]);
  if (rows.length) await run("insert into activities (lead_id,by,kind,body) values ($1,$2,'stage',$3)", [id, by, stage]);
  return rows.length > 0;
}

export async function adId(run: Run, name: string): Promise<string | null> {
  if (!name) return null;
  const [r] = await run<{ id: string }>(
    "insert into ads (name) values ($1) on conflict (name) do update set name=excluded.name returning id", [name]);
  return r.id;
}

/** Saves Meta leads. A lead that was imported before is left alone, so the same file can be uploaded twice. */
export async function importMeta(run: Run, leads: MetaLead[], by: string) {
  let added = 0;
  const ads = new Map<string, string | null>();
  for (const l of leads) {
    if (!ads.has(l.ad)) ads.set(l.ad, await adId(run, l.ad));
    const [row] = await run<{ id: string }>(
      `insert into leads (external_id,source,ad_id,name,phone,business,city,need,budget,message,consent_text,received_at)
       values ($1,'Meta form',$2,$3,$4,$5,$6,$7,$8,$9,$10,coalesce($11::timestamptz,now()))
       on conflict (external_id) do nothing returning id`,
      [l.external_id, ads.get(l.ad), l.name, l.phone, l.business, l.city, l.need, l.budget, l.message,
        `Sent Meta Instant Form ${l.form || "(name not in file)"}, which links to haarmonylabs.com/privacy/`, l.received_at]);
    if (!row) continue;
    added++;
    await run("insert into activities (lead_id,by,kind,body) values ($1,$2,'created','Imported from a Meta leads file')", [row.id, by]);
  }
  return { added, already: leads.length - added };
}

/** The payment split from the price list: 50/50 for websites, 40/40/20 for anything with a CRM. Adds up to the exact price. */
export function paymentPlan(type: string, price: number): { label: string; amount: number }[] {
  if (!(price > 0)) return [];
  const p = Math.round(price);
  if (type === "Website") {
    const a = Math.round(p / 2);
    return [{ label: "Advance 50%", amount: a }, { label: "Before going live 50%", amount: p - a }];
  }
  if (type === "CRM" || type === "Website and CRM") {
    const a = Math.round(p * 0.4);
    return [{ label: "Advance 40%", amount: a }, { label: "Milestone 40%", amount: a }, { label: "Final 20%", amount: p - 2 * a }];
  }
  return [{ label: "Full payment", amount: p }];
}

/** Leads the privacy page says must be gone: nothing happened for 12 months and they never became a client. */
export const STALE = `stage<>'Won' and updated_at < now() - interval '12 months' and not exists (select 1 from projects p where p.lead_id=leads.id)`;
