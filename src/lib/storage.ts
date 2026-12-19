import "server-only";
import { supabase } from "./auth";
import { isDemo } from "./db";

// Saved files sit in a private Supabase bucket and are only reachable through short-lived links
// made for a logged-in partner. Demo mode keeps them in memory.
const BUCKET = "agency";
const store = globalThis as unknown as { __files?: Map<string, { body: ArrayBuffer; type: string }> };
export const demoFiles = () => (store.__files ??= new Map());
const bucket = async () => (await supabase()).storage.from(BUCKET);

export async function uploadLink(path: string): Promise<string> {
  if (isDemo()) return `/api/demo-files/${path}`;
  const { data, error } = await (await bucket()).createSignedUploadUrl(path);
  if (error) throw error;
  return data.signedUrl;
}

/** The size of a stored file, or null when it is not there. */
export async function storedSize(path: string): Promise<number | null> {
  if (isDemo()) return demoFiles().get(path)?.body.byteLength ?? null;
  const { data, error } = await (await bucket()).info(path);
  return error ? null : (data.size ?? 0);
}

export async function openLink(path: string, downloadAs?: string): Promise<string | null> {
  if (isDemo()) return path.startsWith("demo/logo") ? path.slice(4) : demoFiles().has(path) ? `/api/demo-files/${path}` : null;
  const { data, error } = await (await bucket()).createSignedUrl(path, 3600, downloadAs ? { download: downloadAs } : undefined);
  return error ? null : data.signedUrl;
}

export async function removeStored(paths: string[]) {
  if (!paths.length) return;
  if (isDemo()) return paths.forEach((p) => demoFiles().delete(p));
  const { error } = await (await bucket()).remove(paths);
  if (error) throw error;
}
