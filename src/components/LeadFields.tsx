import { Field, Options } from "./ui";
import { NEEDS, OWNERS, SOURCES } from "@/lib/const";
import type { Ad, Lead } from "@/lib/queries";

export function LeadFields({ lead, ads, me }: { lead?: Lead; ads: Ad[]; me: string }) {
  return (
    <div className="mb-5 grid gap-4 sm:grid-cols-2">
      <Field label="Name"><input className="field" name="name" required maxLength={120} defaultValue={lead?.name} /></Field>
      <Field label="Phone"><input className="field" name="phone" type="tel" required maxLength={20} defaultValue={lead?.phone} /></Field>
      <Field label="Business"><input className="field" name="business" maxLength={160} defaultValue={lead?.business} /></Field>
      <Field label="City"><input className="field" name="city" maxLength={60} defaultValue={lead?.city} /></Field>
      <Field label="What they need"><input className="field" name="need" list="needs" maxLength={80} defaultValue={lead?.need} /></Field>
      <datalist id="needs">{NEEDS.map((n) => <option key={n} value={n} />)}</datalist>
      <Field label="Budget they gave"><input className="field" name="budget" maxLength={60} defaultValue={lead?.budget} /></Field>
      <Field label="Came from"><select className="field" name="source" defaultValue={lead?.source ?? "WhatsApp"}><Options list={SOURCES} /></select></Field>
      <Field label="Ad"><select className="field" name="ad_id" defaultValue={lead?.ad_id ?? ""}><option value="">No ad</option>{ads.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
      <Field label="Owner"><select className="field" name="owner" defaultValue={lead ? lead.owner : me}><option value="">Nobody yet</option><Options list={OWNERS} /></select></Field>
      <Field label="Deal value in ₹"><input className="field num" name="value" inputMode="decimal" maxLength={14} defaultValue={lead?.value ?? ""} /></Field>
      <Field label="Their message" className="sm:col-span-2"><textarea className="field" name="message" rows={3} maxLength={2000} defaultValue={lead?.message} /></Field>
    </div>
  );
}
