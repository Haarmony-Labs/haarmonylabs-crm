import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { isDemo } from "./db";
import { memberName } from "./members";

export async function supabase() {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are not set. See README.md.");
  const jar = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        // Pages cannot write cookies; proxy.ts refreshes the session for them.
        try { list.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch {}
      },
    },
  });
}

/** Every page and every action calls this. Returns the partner's name, or sends them to the login page. */
export const requireUser = cache(async (): Promise<string> => {
  await connection();
  if (isDemo()) return "Mrunal";
  const { data } = await (await supabase()).auth.getUser();
  const name = memberName(data.user?.email, process.env.MEMBERS);
  if (!name) redirect("/login");
  return name;
});
