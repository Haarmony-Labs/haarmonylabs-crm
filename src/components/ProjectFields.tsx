import { Field, Options } from "./ui";
import { OWNERS, PROJECT_TYPES } from "@/lib/const";
import type { Project } from "@/lib/queries";

export function ProjectFields({ p, me }: { p: Partial<Project>; me: string }) {
  return (
    <>
      <Field label="Project name"><input className="field" name="name" required maxLength={160} defaultValue={p.name} /></Field>
      <Field label="Client"><input className="field" name="client" maxLength={160} defaultValue={p.client} /></Field>
      <Field label="Type"><select className="field" name="type" defaultValue={p.type ?? "Website"}><Options list={PROJECT_TYPES} /></select></Field>
      <Field label="Price in ₹"><input className="field num" name="price" inputMode="decimal" maxLength={14} defaultValue={p.price ?? ""} /></Field>
      <Field label="Due date"><input className="field" type="date" name="due" defaultValue={p.due ?? ""} /></Field>
      <Field label="Owner"><select className="field" name="owner" defaultValue={p.owner ?? me}><option value="">Both</option><Options list={OWNERS} /></select></Field>
      <Field label="Notes" hint="no passwords" className="sm:col-span-2"><textarea className="field" name="notes" rows={4} maxLength={4000} defaultValue={p.notes} /></Field>
    </>
  );
}
