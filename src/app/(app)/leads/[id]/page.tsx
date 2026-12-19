import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChatText, CheckCircle, Plus, UserPlus } from "@phosphor-icons/react/dist/ssr";
import { notFound } from "next/navigation";
import { addNote, deleteLead, finishFollowUp, setFollowUp, updateLead } from "@/app/actions";
import { Form } from "@/components/Form";
import { LeadFields } from "@/components/LeadFields";
import { StagePicker } from "@/components/StagePicker";
import { Avatar, Field, firstMessage, Reach, Stage, Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { addDays, dateTime, dayLabel, inr, todayIST } from "@/lib/format";
import { getLead, history, leadProjects, listAds, samePhone } from "@/lib/queries";

export const metadata: Metadata = { title: "Lead" };

const marks: Record<string, React.ReactNode> = { created: <UserPlus size={18} />, stage: <ArrowRight size={18} />, note: <ChatText size={18} />, follow_up: <CheckCircle size={18} /> };
const box = "panel p-5 md:p-6";

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  const lead = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ? await getLead(id) : undefined;
  if (!lead) notFound();
  const [log, ads, twins, projects] = await Promise.all([history(id), listAds(), samePhone(lead.phone, id), leadProjects(id)]);
  const today = todayIST(), closed = lead.stage === "Won" || lead.stage === "Lost";
  const hidden = <input type="hidden" name="id" value={lead.id} />;
  const facts = [
    ["Needs", lead.need], ["Budget", lead.budget], ["Phone", lead.phone], ["Came from", [lead.source, lead.ad].filter(Boolean).join(", ")],
    ["Received", dateTime(lead.received_at)], ["First contacted", lead.contacted_at ? dateTime(lead.contacted_at) : "Not yet"],
  ];
  return (
    <>
      <Title sub={[lead.business, lead.city].filter(Boolean).join(", ")}
        actions={<Reach phone={lead.phone} name={lead.name} text={lead.stage === "New" ? firstMessage(lead, me) : undefined} />}><span className="flex items-center gap-4"><Avatar name={lead.name} />{lead.name}</span></Title>
      {twins.length > 0 && (
        <p className="mb-5 rounded-[10px] bg-amber-tint px-4 py-3 text-amber-ink">
          Same phone number as {twins.map((t, i) => <span key={t.id}>{i > 0 && ", "}<Link className="font-bold underline" href={`/leads/${t.id}`}>{t.name}</Link> ({t.stage})</span>)}.
        </p>
      )}
      <StagePicker id={lead.id} stage={lead.stage} />
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className={box}>
            <h2 className="mb-4 text-lg font-bold">What they told us</h2>
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {facts.map(([k, v]) => <div key={k}><dt className="text-sm text-soft">{k}</dt><dd className="font-medium">{v || "-"}</dd></div>)}
            </dl>
            {lead.message && <p className="mt-4 whitespace-pre-line border-t border-line pt-4">{lead.message}</p>}
            {lead.consent_text && <p className="mt-4 text-sm text-soft">Consent: {lead.consent_text}</p>}
          </section>
          <details className="panel">
            <summary className="sum px-5 py-4 text-lg font-bold md:px-6">Edit details<Plus size={20} weight="bold" /></summary>
            <Form key={`${lead.owner}|${lead.ad_id}|${lead.source}`} action={updateLead} submit="Save details" className="px-5 pb-6 md:px-6">{hidden}<LeadFields lead={lead} ads={ads} me={me} /></Form>
          </details>
          <section className={box}>
            <h2 className="mb-4 text-lg font-bold">History</h2>
            <Form action={addNote} submit="Add note" tone="btn-2" clear className="mb-6 space-y-3">{hidden}
              <Field label="Note"><textarea className="field" name="body" rows={2} maxLength={2000} required /></Field>
            </Form>
            <ul>{log.map((a) => (
              <li key={a.id} className="relative flex gap-4 pb-6 before:absolute before:bottom-0 before:left-[17px] before:top-10 before:w-px before:bg-line last:pb-0 last:before:hidden">
                <span className={`grid size-9 shrink-0 place-items-center rounded-[10px] ${a.kind === "note" ? "bg-amber-tint text-amber-ink" : "bg-teal-tint text-teal"}`}>{marks[a.kind]}</span>
                <div className="min-w-0 pt-1"><p className="whitespace-pre-line">{a.kind === "stage" ? <>Moved to <b>{a.body}</b></> : a.kind === "follow_up" ? `Follow-up done: ${a.body}` : a.body}</p>
                <p className="text-sm text-soft">{dateTime(a.at)}{a.by && `, ${a.by}`}</p></div>
              </li>))}</ul>
          </section>
        </div>
        <div className="space-y-6">
          {!closed && (
            <section className={box}>
              <h2 className="mb-4 text-lg font-bold">Follow-up reminder</h2>
              {lead.next_follow_up && (
                <div className="mb-5 rounded-[10px] bg-teal-tint p-4">
                  <p className={`font-bold ${lead.next_follow_up < today ? "text-red" : ""}`}>{dayLabel(lead.next_follow_up, today)}</p>
                  <p className="mb-3">{lead.follow_up_note}</p>
                  <Form action={finishFollowUp} submit="Mark done" tone="btn-2">{hidden}</Form>
                </div>
              )}
              <Form key={lead.next_follow_up ?? "none"} action={setFollowUp} submit={lead.next_follow_up ? "Change reminder" : "Set reminder"} className="space-y-4">{hidden}
                <Field label="Date"><input className="field" type="date" name="next_follow_up" required min={today} defaultValue={lead.next_follow_up && lead.next_follow_up >= today ? lead.next_follow_up : addDays(today, 2)} /></Field>
                <Field label="What to do"><input className="field" name="follow_up_note" maxLength={200} defaultValue={lead.follow_up_note} /></Field>
              </Form>
            </section>
          )}
          <section className={box}>
            <h2 className="mb-3 text-lg font-bold">Project</h2>
            {projects.map((p) => <p key={p.id} className="mb-3 flex flex-wrap items-center justify-between gap-2"><Link className="link" href={`/projects/${p.id}`}>{p.name}</Link><span className="num">{inr(p.price)} <Stage stage={p.stage} /></span></p>)}
            {!projects.length && <p className="mb-4 text-soft">Start the project when they say yes. The lead moves to Won and the payments are set up.</p>}
            <Link className="btn btn-2" href={`/projects/new?lead=${lead.id}`}>{projects.length ? "Add another project" : "Start project"}</Link>
          </section>
          <details className="panel p-5 md:px-6">
            <summary className="font-bold text-soft">Delete this lead</summary>
            <Form action={deleteLead} submit="Delete lead" tone="btn-2" className="mt-4 space-y-4">{hidden}
              <label className="flex items-start gap-3"><input type="checkbox" name="confirm" value="yes" required className="mt-1 size-5 shrink-0 accent-teal" />
                <span>Delete {lead.name} and the whole history. Use this when someone asks us to remove their details. It cannot be undone.{projects.length > 0 && " The project and its payments stay."}</span></label>
            </Form>
          </details>
        </div>
      </div>
    </>
  );
}
