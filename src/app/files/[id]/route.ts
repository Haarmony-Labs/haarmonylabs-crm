import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { openLink } from "@/lib/storage";

/** Opens a saved file (or downloads it with ?download=1) through a link that stops working after an hour. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const [f] = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ? await q<{ path: string; name: string }>("select path,name from files where id=$1 and ready", [id]) : [];
  const download = new URL(req.url).searchParams.has("download");
  const link = f && (await openLink(f.path, download ? f.name : undefined));
  if (!link) return new Response("This file is not here. It may have been deleted.", { status: 404 });
  return new Response(null, { status: 302, headers: { location: link, "cache-control": download ? "no-store" : "private, max-age=3000" } });
}
