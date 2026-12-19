import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addPayment, deletePayment, markPaid, undoPaid, updateProject } from "@/app/actions";
import { Form } from "@/components/Form";
import { ProjectFields } from "@/components/ProjectFields";
import { FileCard } from "@/components/FileCard";
import { Upload } from "@/components/Upload";
import { Empty, Field, Options, Stage, Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { METHODS, PROJECT_STAGES } from "@/lib/const";
import { dayLabel, inr, shortDay, todayIST } from "@/lib/format";
import { getProject, projectFiles, projectPayments, type Payment } from "@/lib/queries";

export const metadata: Metadata = { title: "Project" };

function PaymentRow({ y, today }: { y: Payment; today: string }) {
  const id = <input type="hidden" name="id" value={y.id} />;
  const late = !y.paid_on && !!y.due_on && y.due_on < today;
  const info = y.paid_on ? [`Received ${shortDay(y.paid_on)}`, y.method, y.reference].filter(Boolean).join(", ") : y.due_on ? `Due: ${dayLabel(y.due_on, today)}` : "No due date";
  return (
    <li className="px-5 py-4 md:px-6">
      <div className="num flex items-start justify-between gap-4">
        <div><p className="font-bold">{y.label}</p><p className={`text-sm ${late ? "font-medium text-red" : "text-soft"}`}>{info}</p></div>
        <p className="text-lg font-bold">{inr(y.amount)}</p>
      </div>
      {y.paid_on ? (
        <details key="paid" className="mt-1"><summary className="text-sm text-soft">Change</summary><Form action={undoPaid} submit="Set back to unpaid" tone="btn-2" className="mt-2">{id}</Form></details>
      ) : (
        <details key="due" className="mt-2">
          <summary className="link">Record payment</summary>
          <Form action={markPaid} submit="Mark received" className="mt-3 space-y-4">{id}
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Date"><input className="field" type="date" name="paid_on" required max={today} defaultValue={today} /></Field>
              <Field label="Paid by"><select className="field" name="method"><Options list={METHODS} /></select></Field>
              <Field label="Reference"><input className="field" name="reference" maxLength={120} /></Field>
            </div>
          </Form>
          <Form action={deletePayment} submit="Remove this payment" tone="btn-2" className="mt-3">{id}</Form>
        </details>
      )}
    </li>
  );
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  const p = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ? await getProject(id) : undefined;
  if (!p) notFound();
  const [pays, files] = await Promise.all([projectPayments(id), projectFiles(id)]), today = todayIST();
  const planned = pays.reduce((t, y) => t + y.amount, 0);
  return (
    <>
      <Title sub={<>{p.client} {p.lead_id && <Link className="link ml-1" href={`/leads/${p.lead_id}`}>Open the lead</Link>}</>} actions={<Stage stage={p.stage} />}>{p.name}</Title>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <section className="panel">
          <div className="border-b border-line px-5 pb-5 pt-5 md:px-6">
            <h2 className="text-lg font-bold tracking-tight">Payments</h2>
            <p className="num mt-2"><b className="text-3xl tracking-tight">{inr(p.received)}</b> received of {inr(p.price)}</p>
            <div aria-hidden className="mt-3 h-2.5 overflow-hidden rounded-[4px] bg-bg"><i className="grow block h-full rounded-r-[4px] bg-in" style={{ width: `${p.price ? Math.min(100, (p.received / p.price) * 100) : 0}%` }} /></div>
            {pays.length > 0 && Math.abs(planned - p.price) >= 1 && <p className="mt-2 font-medium text-amber-ink">The payments below add up to {inr(planned)}, not the project price.</p>}
          </div>
          {pays.length ? <ul className="divide-y divide-line">{pays.map((y) => <PaymentRow key={y.id} y={y} today={today} />)}</ul> : <Empty>No payments set up.</Empty>}
          <details className="border-t border-line px-5 py-4 md:px-6">
            <summary className="link">Add a payment</summary>
            <Form action={addPayment} submit="Add payment" clear className="mt-4 space-y-4"><input type="hidden" name="project_id" value={p.id} />
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="For"><input className="field" name="label" required maxLength={80} /></Field>
                <Field label="Amount in ₹"><input className="field num" name="amount" inputMode="decimal" required maxLength={14} /></Field>
                <Field label="Due date"><input className="field" type="date" name="due_on" /></Field>
              </div>
            </Form>
          </details>
        </section>
        <section className="panel p-5 md:p-6">
          <h2 className="mb-4 text-lg font-bold">Details</h2>
          <Form key={`${p.stage}|${p.type}|${p.owner}`} action={updateProject} submit="Save project"><input type="hidden" name="id" value={p.id} />
            <div className="mb-5 grid gap-4 sm:grid-cols-2">
              <Field label="Stage" className="sm:col-span-2"><select className="field" name="stage" defaultValue={p.stage}><Options list={PROJECT_STAGES} /></select></Field>
              <ProjectFields p={p} me={me} />
            </div>
          </Form>
        </section>
      </div>
      <section className="mt-8">
        <h2 className="mb-4 text-xl font-bold tracking-tight">Files for this project</h2>
        <Upload slim folder="Client files" project={p.id} />
        {files.length > 0 && <ul className="mt-4 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{files.map((f) => <FileCard key={f.id} f={f} projects={[{ id: p.id, name: p.name }]} />)}</ul>}
      </section>
    </>
  );
}
