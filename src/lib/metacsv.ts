import { normalPhone } from "./format.ts";

/** Reads the file Meta gives from Leads Center or Ads Manager. It can be UTF-16 with tabs, or UTF-8 with commas. */
export function decode(buf: Uint8Array): string {
  const enc = buf[0] === 0xff && buf[1] === 0xfe ? "utf-16le" : buf[0] === 0xfe && buf[1] === 0xff ? "utf-16be" : "utf-8";
  return new TextDecoder(enc).decode(buf).replace(/^\uFEFF/, "");
}

export function parseTable(text: string): string[][] {
  const first = text.split(/\r?\n/, 1)[0];
  const sep = first.includes("\t") ? "\t" : first.split(";").length > first.split(",").length ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

export type MetaLead = {
  external_id: string; received_at: string | null; ad: string; form: string; name: string; phone: string;
  city: string; business: string; need: string; budget: string; message: string;
};

const META = new Set(["id", "created_time", "ad_id", "ad_name", "adset_id", "adset_name", "campaign_id", "campaign_name",
  "form_id", "form_name", "is_organic", "platform", "lead_status", "inbox_url"]);
const norm = (h: string) => h.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
const tidy = (v: string) => v.trim().replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

export function readMetaLeads(text: string): { leads: MetaLead[]; skipped: { row: number; why: string }[]; error?: string } {
  const [head, ...body] = parseTable(text);
  const keys = (head ?? []).map(norm);
  const at = (...names: string[]) => keys.findIndex((k) => names.includes(k));
  const iName = at("full_name", "name"), iPhone = at("phone_number", "phone", "whatsapp_number");
  if (iName < 0 || iPhone < 0) {
    return { leads: [], skipped: [], error: "This file has no full name and phone number columns. Download the leads file from Meta again and upload it unchanged." };
  }
  const like = (re: RegExp) => keys.findIndex((k, i) => i !== iName && i !== iPhone && !META.has(k) && re.test(k));
  const iCity = at("city"), iBiz = like(/business/), iNeed = like(/what_do_you_need|track_leads/), iBudget = like(/budget/);
  const used = new Set([iName, iPhone, iCity, iBiz, iNeed, iBudget]);
  const leads: MetaLead[] = [], skipped: { row: number; why: string }[] = [];

  body.forEach((r, n) => {
    const row = n + 2;
    const get = (i: number) => (i < 0 ? "" : (r[i] ?? "").trim());
    if (r.some((c) => /<test lead/i.test(c))) return void skipped.push({ row, why: "Meta test lead" });
    const phone = normalPhone(get(iPhone));
    if (!phone) return void skipped.push({ row, why: "phone number is not valid" });
    const name = get(iName).slice(0, 120);
    if (!name) return void skipped.push({ row, why: "no name" });
    const created = get(at("created_time"));
    const when = created ? new Date(created) : null;
    const received_at = when && !isNaN(+when) ? when.toISOString() : null;
    const form = get(at("form_name")).slice(0, 120);
    const needHead = iNeed < 0 ? "" : keys[iNeed];
    const rest = keys
      .map((k, i) => (!used.has(i) && !META.has(k) && get(i) ? `${tidy(head[i])}: ${tidy(get(i))}` : ""))
      .filter(Boolean);
    let need = get(iNeed) ? tidy(get(iNeed)) : "";
    if (/track_leads/.test(needHead)) {
      if (need) rest.unshift(`Tracks leads today in: ${need}`);
      need = "A CRM";
    }
    const id = get(at("id"));
    leads.push({
      external_id: "meta:" + (id ? id.replace(/^l:/, "") : `${phone}:${received_at ?? created}:${form}`),
      received_at, form, ad: get(at("ad_name")).slice(0, 200), name, phone,
      city: get(iCity).slice(0, 60), business: get(iBiz).slice(0, 160), need: need.slice(0, 80),
      budget: get(iBudget).replace(/_/g, " ").slice(0, 60), message: rest.join("\n").slice(0, 2000),
    });
  });
  return { leads, skipped };
}
