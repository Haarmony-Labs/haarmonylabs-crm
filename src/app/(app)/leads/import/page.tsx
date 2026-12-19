import type { Metadata } from "next";
import { importLeads } from "@/app/actions";
import { Form } from "@/components/Form";
import { Field, Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Import from Meta" };

export default async function ImportPage() {
  await requireUser();
  return (
    <div className="max-w-2xl">
      <Title sub="Brings in the people who filled an Instant Form on Facebook or Instagram.">Import from Meta</Title>
      <ol className="mb-6 list-decimal space-y-2 pl-5">
        <li>In Meta, open Leads Center, or the form itself under Instant forms.</li>
        <li>Download the leads and choose CSV.</li>
        <li>Upload that file here without opening it in Excel, because Excel changes phone numbers.</li>
      </ol>
      <Form action={importLeads} submit="Import leads" clear className="panel space-y-5 p-5 md:p-7">
        <Field label="Leads file"><input className="field" type="file" name="file" accept=".csv,.tsv,.txt,text/csv" required /></Field>
      </Form>
      <p className="mt-4 text-soft">You can upload the same file again. Leads that are already here are not added twice.</p>
    </div>
  );
}
