import type { Metadata } from "next";
import { createLead } from "@/app/actions";
import { Form } from "@/components/Form";
import { LeadFields } from "@/components/LeadFields";
import { Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { listAds } from "@/lib/queries";

export const metadata: Metadata = { title: "Add lead" };

export default async function NewLeadPage() {
  const me = await requireUser();
  return (
    <div className="max-w-3xl">
      <Title sub="For people who message or call you directly.">Add lead</Title>
      <Form action={createLead} submit="Add lead" className="panel p-5 md:p-7"><LeadFields ads={await listAds()} me={me} /></Form>
    </div>
  );
}
