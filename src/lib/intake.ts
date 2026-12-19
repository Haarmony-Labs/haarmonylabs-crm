import { createHash, timingSafeEqual } from "node:crypto";
import { normalPhone } from "./format.ts";
import type { Run } from "./db.ts";

export function tokenOk(header: string | null, secret: string | undefined): boolean {
  if (!secret || secret.length < 32) return false;
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(header ?? ""), h("Bearer " + secret));
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, max) : "");

export type WebsiteLead = ReturnType<typeof readWebsiteLead>;
export function readWebsiteLead(d: Record<string, unknown>) {
  const name = str(d.name, 120), phone = normalPhone(str(d.phone, 20)), consent_text = str(d.consent_text, 500);
  if (!name || !phone || d.consent !== true || !consent_text) return null;
  const t = new Date(str(d.received_at, 40));
  return {
    name, phone, consent_text, business: str(d.business, 160), city: str(d.city, 60), need: str(d.need, 80), budget: str(d.budget, 60),
    message: str(d.message, 2000), page: str(d.page, 300),
    received_at: (isNaN(+t) || +t > Date.now() + 6e4 ? new Date() : t).toISOString(),
  };
}

export async function saveWebsiteLead(run: Run, l: NonNullable<WebsiteLead>) {
  const [row] = await run<{ id: string }>(
    `insert into leads (source,name,phone,business,city,need,budget,message,page,consent_text,received_at)
     values ('Website',$1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id`,
    [l.name, l.phone, l.business, l.city, l.need, l.budget, l.message, l.page, l.consent_text, l.received_at]);
  await run("insert into activities (lead_id,kind,body) values ($1,'created','Came in from the website form')", [row.id]);
  return row.id;
}
