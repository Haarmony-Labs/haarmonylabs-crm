import { isDemo } from "@/lib/db";
import { demoFiles } from "@/lib/storage";

// Demo mode only: stands in for Supabase storage.
type Ctx = { params: Promise<{ path: string }> };
export async function PUT(req: Request, { params }: Ctx) {
  if (!isDemo()) return new Response(null, { status: 404 });
  demoFiles().set((await params).path, { body: await req.arrayBuffer(), type: req.headers.get("content-type") ?? "" });
  return new Response(null, { status: 200 });
}
export async function GET(_: Request, { params }: Ctx) {
  const f = isDemo() && demoFiles().get((await params).path);
  return f ? new Response(f.body, { headers: { "content-type": f.type.startsWith("image/") && !f.type.includes("svg") ? f.type : "application/octet-stream" } }) : new Response(null, { status: 404 });
}
