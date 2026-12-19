import type { Metadata } from "next";
import { createProject } from "@/app/actions";
import { Form } from "@/components/Form";
import { ProjectFields } from "@/components/ProjectFields";
import { Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getLead } from "@/lib/queries";

export const metadata: Metadata = { title: "Add project" };

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireUser();
  const { lead: id } = await searchParams;
  const lead = typeof id === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ? await getLead(id) : undefined;
  const type = !lead ? "Website" : /and CRM/i.test(lead.need) ? "Website and CRM" : /crm/i.test(lead.need) ? "CRM" : "Website";
  const start = lead && { name: `${lead.business || lead.name} ${type === "Website" ? "website" : type}`, client: lead.name, type, price: lead.value ?? undefined };
  return (
    <div className="max-w-3xl">
      <Title sub="Payments are set up from the price: 50/50 for a website, 40/40/20 when there is a CRM. You can change them after.">Add project</Title>
      <Form action={createProject} submit="Add project" className="panel p-5 md:p-7">
        {lead && <input type="hidden" name="lead_id" value={lead.id} />}
        <div className="mb-5 grid gap-4 sm:grid-cols-2"><ProjectFields me={me} p={start ?? {}} /></div>
      </Form>
    </div>
  );
}
