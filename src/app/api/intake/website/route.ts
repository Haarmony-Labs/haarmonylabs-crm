import { after } from "next/server";
import { tx } from "@/lib/db";
import { readWebsiteLead, saveWebsiteLead, tokenOk } from "@/lib/intake";
import { alertNewLead } from "@/lib/alert";

// The only public door into the CRM. Contract: website/docs/crm-enquiry-api.md
export async function POST(request: Request) {
  if (!tokenOk(request.headers.get("authorization"), process.env.INTAKE_TOKEN)) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const raw = await request.text();
  if (raw.length > 20_000) return Response.json({ ok: false, error: "too_large" }, { status: 413 });
  let data: unknown;
  try { data = JSON.parse(raw); } catch { data = null; }
  const lead = data && typeof data === "object" ? readWebsiteLead(data as Record<string, unknown>) : null;
  if (!lead) return Response.json({ ok: false, error: "invalid" }, { status: 422 });
  try {
    const id = await tx((run) => saveWebsiteLead(run, lead));
    after(() => alertNewLead(id, lead.need, lead.city));
    return Response.json({ ok: true }, { status: 201 });
  } catch (e) {
    console.error("intake failed", e instanceof Error ? e.message : "unknown");
    return Response.json({ ok: false, error: "not_saved" }, { status: 500 });
  }
}
