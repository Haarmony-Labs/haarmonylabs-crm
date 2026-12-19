"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser, supabase } from "@/lib/auth";
import { memberName } from "@/lib/members";
import { isDemo, q, tx } from "@/lib/db";
import { passwordProblem } from "@/lib/password";
import { normalPhone, todayIST } from "@/lib/format";
import { decode, readMetaLeads } from "@/lib/metacsv";
import { importMeta, moveStage, paymentPlan, STALE } from "@/lib/leads";
import { removeStored, storedSize, uploadLink } from "@/lib/storage";
import { FOLDERS, IN_CATEGORIES, MAX_FILE, METHODS, OUT_CATEGORIES, OWNERS, PROJECT_STAGES, PROJECT_TYPES, SOURCES, STAGES } from "@/lib/const";

export type State = { ok?: string; error?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const s = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const pick = (list: readonly string[], v: string, or = "") => (list.includes(v) ? v : or);
const uid = (f: FormData, k = "id") => (UUID.test(s(f, k)) ? s(f, k) : null);
/** undefined = not a date */
const day = (v: string) => (!v ? null : /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) ? v : undefined);
/** undefined = not a valid amount */
const money = (v: string) => {
  const c = v.replace(/[₹,\s]/g, "");
  if (!c) return null;
  return /^\d{1,9}(\.\d{1,2})?$/.test(c) ? Number(c) : undefined;
};
const bad = (error: string): State => ({ error });
const refresh = () => revalidatePath("/", "layout");

export async function login(_: State, f: FormData): Promise<State> {
  const client = await supabase();
  const { data, error } = await client.auth.signInWithPassword({ email: s(f, "email"), password: String(f.get("password") ?? "") });
  if (error) return bad(error.status === 429 ? "Too many tries. Wait a minute, then try again." : "That email and password do not match.");
  if (!memberName(data.user?.email, process.env.MEMBERS)) {
    await client.auth.signOut();
    return bad("This account has no access to the CRM.");
  }
  redirect("/");
}

export async function logout() {
  await requireUser();
  await (await supabase()).auth.signOut();
  redirect("/login");
}

export async function changePassword(_: State, f: FormData): Promise<State> {
  await requireUser();
  if (isDemo()) return bad("Demo mode has no passwords.");
  const current = String(f.get("current") ?? ""), next = String(f.get("next") ?? "");
  const problem = passwordProblem(next, String(f.get("again") ?? ""));
  if (problem) return bad(problem);
  if (next === current) return bad("The new password is the same as the current one.");
  const { auth } = await supabase();
  const email = (await auth.getUser()).data.user?.email;
  if (!email) redirect("/login");
  // Someone who finds the CRM left open must not be able to take the account over.
  const check = await auth.signInWithPassword({ email, password: current });
  if (check.error) return bad(check.error.status === 429 ? "Too many tries. Wait a minute, then try again." : "The current password is not right.");
  const { error } = await auth.updateUser({ password: next });
  if (error) {
    console.error("password not changed", error.code);
    return bad(error.code === "weak_password" ? "That password is too easy to guess. Try another one." : "The password was not changed. Try again.");
  }
  const { error: others } = await auth.signOut({ scope: "others" });
  return { ok: others ? "Password changed, but your other devices may still be logged in" : "Password changed" };
}

export async function setStage(id: string, stage: string): Promise<State> {
  const by = await requireUser();
  if (!UUID.test(id) || !pick(STAGES, stage)) return bad("That stage does not exist.");
  await tx((run) => moveStage(run, id, stage, by));
  refresh();
  return { ok: "Saved" };
}

function leadFields(f: FormData) {
  const phone = normalPhone(s(f, "phone", 30)), value = money(s(f, "value"));
  if (!s(f, "name")) return "Add a name.";
  if (!phone) return "Check the phone number. Use 10 digits, or + and the country code.";
  if (value === undefined) return "Write the deal value as a plain number, like 19999.";
  return [s(f, "name", 120), phone, s(f, "business", 160), s(f, "city", 60), s(f, "need", 80), s(f, "budget", 60),
    s(f, "message", 2000), pick(SOURCES, s(f, "source"), "Other"), uid(f, "ad_id"), pick(OWNERS, s(f, "owner")), value] as const;
}

export async function createLead(_: State, f: FormData): Promise<State> {
  const by = await requireUser();
  const v = leadFields(f);
  if (typeof v === "string") return bad(v);
  const id = await tx(async (run) => {
    const [r] = await run<{ id: string }>(
      `insert into leads (name,phone,business,city,need,budget,message,source,ad_id,owner,value)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id`, [...v]);
    await run("insert into activities (lead_id,by,kind,body) values ($1,$2,'created','Added by hand')", [r.id, by]);
    return r.id;
  });
  refresh();
  redirect(`/leads/${id}`);
}

export async function updateLead(_: State, f: FormData): Promise<State> {
  await requireUser();
  const id = uid(f), v = leadFields(f);
  if (!id) return bad("Lead not found.");
  if (typeof v === "string") return bad(v);
  await q(`update leads set name=$1,phone=$2,business=$3,city=$4,need=$5,budget=$6,message=$7,source=$8,ad_id=$9,owner=$10,value=$11,updated_at=now() where id=$12`, [...v, id]);
  refresh();
  return { ok: "Saved" };
}

export async function deleteLead(_: State, f: FormData): Promise<State> {
  await requireUser();
  const id = uid(f);
  if (!id) return bad("Lead not found.");
  if (s(f, "confirm") !== "yes") return bad("Tick the box first.");
  await q("delete from leads where id=$1", [id]);
  refresh();
  redirect("/leads");
}

export async function deleteStale(): Promise<State> {
  await requireUser();
  const gone = await q(`delete from leads where ${STALE} returning id`);
  refresh();
  return { ok: `${gone.length} old leads deleted` };
}

export async function addNote(_: State, f: FormData): Promise<State> {
  const by = await requireUser();
  const id = uid(f), body = s(f, "body", 2000);
  if (!id || !body) return bad("Write something first.");
  await tx(async (run) => {
    await run("insert into activities (lead_id,by,kind,body) values ($1,$2,'note',$3)", [id, by, body]);
    await run("update leads set updated_at=now() where id=$1", [id]);
  });
  refresh();
  return { ok: "Note added" };
}

export async function setFollowUp(_: State, f: FormData): Promise<State> {
  await requireUser();
  const id = uid(f), on = day(s(f, "next_follow_up"));
  if (!id) return bad("Lead not found.");
  if (!on) return bad("Pick a date.");
  if (on < todayIST()) return bad("Pick today or a later date.");
  const r = await q("update leads set next_follow_up=$2, follow_up_note=$3, updated_at=now() where id=$1 and stage not in ('Won','Lost') returning id", [id, on, s(f, "follow_up_note")]);
  if (!r.length) return bad("This lead is closed. Move it to an open stage first.");
  refresh();
  return { ok: "Reminder set" };
}

export async function finishFollowUp(_: State, f: FormData): Promise<State> {
  const by = await requireUser();
  const id = uid(f);
  if (!id) return bad("Lead not found.");
  await tx(async (run) => {
    const [r] = await run<{ follow_up_note: string }>(
      "select follow_up_note from leads where id=$1 and next_follow_up is not null for update", [id]);
    if (!r) return;
    await run("update leads set next_follow_up=null, follow_up_note='', updated_at=now() where id=$1", [id]);
    await run("insert into activities (lead_id,by,kind,body) values ($1,$2,'follow_up',$3)", [id, by, r.follow_up_note || "Follow-up done"]);
  });
  refresh();
  return { ok: "Done" };
}

export async function importLeads(_: State, f: FormData): Promise<State> {
  const by = await requireUser();
  const file = f.get("file");
  if (!(file instanceof File) || !file.size) return bad("Choose the file you downloaded from Meta.");
  if (file.size > 2_500_000) return bad("That file is over 2.5 MB. Download a shorter date range.");
  const buf = new Uint8Array(await file.arrayBuffer());
  if (buf[0] === 0x50 && buf[1] === 0x4b) return bad("That is an Excel file. In Meta, choose CSV when you download.");
  const { leads, skipped, error } = readMetaLeads(decode(buf));
  if (error) return bad(error);
  const { added, already } = await tx((run) => importMeta(run, leads, by));
  refresh();
  const notes = [`${added} new ${added === 1 ? "lead" : "leads"} added.`];
  if (already) notes.push(`${already} were already here.`);
  if (skipped.length) notes.push(`Skipped ${skipped.length}: ` + skipped.slice(0, 5).map((x) => `row ${x.row} (${x.why})`).join(", ") + (skipped.length > 5 ? " and more." : "."));
  return { ok: notes.join(" ") };
}

export async function addAd(_: State, f: FormData): Promise<State> {
  await requireUser();
  const name = s(f, "name");
  if (!name) return bad("Add the ad name.");
  const r = await q("insert into ads (name) values ($1) on conflict (name) do nothing returning id", [name]);
  if (!r.length) return bad("That ad is already in the list.");
  refresh();
  return { ok: "Ad added" };
}

export async function logSpend(_: State, f: FormData): Promise<State> {
  await requireUser();
  const ad = uid(f, "ad_id"), on = day(s(f, "day")), amount = money(s(f, "amount"));
  if (!ad) return bad("Choose an ad.");
  if (!on || on > todayIST()) return bad("Pick today or an earlier date.");
  if (amount == null) return bad("Write the amount as a plain number, like 250.");
  await q("insert into ad_spend (ad_id,day,amount) values ($1,$2,$3) on conflict (ad_id,day) do update set amount=excluded.amount", [ad, on, amount]);
  refresh();
  return { ok: "Spend saved" };
}

function projectFields(f: FormData) {
  const price = money(s(f, "price")), due = day(s(f, "due"));
  if (!s(f, "name")) return "Add a project name.";
  if (price === undefined) return "Write the price as a plain number, like 19999.";
  if (due === undefined) return "Check the due date.";
  return { base: [s(f, "name", 160), s(f, "client", 160), pick(PROJECT_TYPES, s(f, "type"), "Other"), price ?? 0, due, pick(OWNERS, s(f, "owner")), s(f, "notes", 4000)] as const, price: price ?? 0 };
}

export async function createProject(_: State, f: FormData): Promise<State> {
  const by = await requireUser();
  const v = projectFields(f), lead = uid(f, "lead_id");
  if (typeof v === "string") return bad(v);
  const id = await tx(async (run) => {
    const [r] = await run<{ id: string }>(
      "insert into projects (name,client,type,price,due,owner,notes,lead_id) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id", [...v.base, lead]);
    for (const p of paymentPlan(v.base[2], v.price)) {
      await run("insert into payments (project_id,label,amount) values ($1,$2,$3)", [r.id, p.label, p.amount]);
    }
    if (lead) await moveStage(run, lead, "Won", by);
    return r.id;
  });
  refresh();
  redirect(`/projects/${id}`);
}

export async function updateProject(_: State, f: FormData): Promise<State> {
  await requireUser();
  const id = uid(f), v = projectFields(f), stage = pick(PROJECT_STAGES, s(f, "stage"));
  if (!id || !stage) return bad("Project not found.");
  if (typeof v === "string") return bad(v);
  await q("update projects set name=$1,client=$2,type=$3,price=$4,due=$5,owner=$6,notes=$7,stage=$8 where id=$9", [...v.base, stage, id]);
  refresh();
  return { ok: "Saved" };
}

export async function addPayment(_: State, f: FormData): Promise<State> {
  await requireUser();
  const id = uid(f, "project_id"), amount = money(s(f, "amount")), due = day(s(f, "due_on")), label = s(f, "label", 80);
  if (!id || !label) return bad("Say what the payment is for.");
  if (!amount) return bad("Write the amount as a plain number, like 9999.");
  if (due === undefined) return bad("Check the due date.");
  await q("insert into payments (project_id,label,amount,due_on) values ($1,$2,$3,$4)", [id, label, amount, due]);
  refresh();
  return { ok: "Payment added" };
}

export async function markPaid(_: State, f: FormData): Promise<State> {
  await requireUser();
  const id = uid(f), on = day(s(f, "paid_on"));
  if (!id) return bad("Payment not found.");
  if (!on || on > todayIST()) return bad("Pick today or an earlier date.");
  await q("update payments set paid_on=$2, method=$3, reference=$4 where id=$1", [id, on, pick(METHODS, s(f, "method"), "Other"), s(f, "reference", 120)]);
  refresh();
  return { ok: "Payment recorded" };
}

export async function undoPaid(_: State, f: FormData): Promise<State> {
  await requireUser();
  const id = uid(f);
  if (!id) return bad("Payment not found.");
  await q("update payments set paid_on=null, method='', reference='' where id=$1", [id]);
  refresh();
  return { ok: "Set back to unpaid" };
}

export async function deletePayment(_: State, f: FormData): Promise<State> {
  await requireUser();
  const id = uid(f);
  if (!id) return bad("Payment not found.");
  const r = await q("delete from payments where id=$1 and paid_on is null returning id", [id]);
  if (!r.length) return bad("A received payment cannot be removed. Set it back to unpaid first.");
  refresh();
  return { ok: "Removed" };
}

export async function addMoney(_: State, f: FormData): Promise<State> {
  await requireUser();
  const kind = s(f, "kind") === "in" ? "in" : "out", on = day(s(f, "day")), amount = money(s(f, "amount"));
  const category = pick(kind === "in" ? IN_CATEGORIES : OUT_CATEGORIES, s(f, "category"));
  if (!amount) return bad("Write the amount as a plain number, like 630.");
  if (!category) return bad("Choose a category.");
  if (!on || on > todayIST()) return bad("Pick today or an earlier date.");
  await q("insert into money (day,kind,category,amount,note,paid_by) values ($1,$2,$3,$4,$5,$6)", [on, kind, category, amount, s(f, "note"), pick(OWNERS, s(f, "paid_by"))]);
  refresh();
  return { ok: kind === "in" ? "Money in saved" : "Expense saved" };
}

export async function deleteMoney(_: State, f: FormData): Promise<State> {
  await requireUser();
  const id = uid(f);
  if (!id) return bad("Entry not found.");
  await q("delete from money where id=$1", [id]);
  refresh();
  return { ok: "Removed" };
}

export async function saveBudgets(_: State, f: FormData): Promise<State> {
  await requireUser();
  const rows = OUT_CATEGORIES.map((c) => ({ c, amount: money(s(f, c)) }));
  const wrong = rows.find((r) => r.amount === undefined);
  if (wrong) return bad(`Write the ${wrong.c} budget as a plain number, like 2000.`);
  await tx(async (run) => {
    await run("delete from budgets");
    for (const r of rows) if (r.amount) await run("insert into budgets (category,amount) values ($1,$2)", [r.c, r.amount]);
  });
  refresh();
  return { ok: "Budgets saved" };
}

/** Step 1 of an upload: the browser then sends the file straight to storage, so large files never pass through this server. */
export async function startUpload(file: { name: string; size: number; type: string; folder: string; project: string }): Promise<{ id: string; url: string } | { error: string }> {
  const by = await requireUser();
  const name = String(file.name).trim().slice(0, 200), folder = pick(FOLDERS, String(file.folder)), project = UUID.test(String(file.project)) ? file.project : null;
  if (!name || !folder) return { error: "Choose a folder first." };
  if (!(file.size > 0)) return { error: `${name} is empty.` };
  if (file.size > MAX_FILE) return { error: `${name} is over 50 MB.` };
  const ext = name.match(/\.([a-z0-9]{1,8})$/i)?.[1].toLowerCase() ?? "bin";
  const path = `${crypto.randomUUID()}.${ext}`;
  try {
    const url = await uploadLink(path);
    const [r] = await q<{ id: string }>("insert into files (name,folder,path,type,project_id,by) values ($1,$2,$3,$4,$5,$6) returning id",
      [name, folder, path, String(file.type).slice(0, 120), project, by]);
    return { id: r.id, url };
  } catch (e) {
    console.error("upload could not start", e);
    return { error: `${name} could not be uploaded. Try again.` };
  }
}

/** Step 2: check that the file arrived, then show it. */
export async function finishUpload(id: string): Promise<State> {
  await requireUser();
  const [f] = UUID.test(id) ? await q<{ path: string; name: string }>("select path,name from files where id=$1 and not ready", [id]) : [];
  if (!f) return bad("Upload not found.");
  const size = await storedSize(f.path);
  if (size == null) return bad(`${f.name} did not arrive. Try again.`);
  await q("update files set ready=true, size=$2 where id=$1", [id, size]);
  const old = await q<{ id: string; path: string }>("select id,path from files where not ready and created_at < now() - interval '1 day' limit 50");
  if (old.length) {
    await removeStored(old.map((o) => o.path)).then(() => q("delete from files where id = any($1::uuid[])", [old.map((o) => o.id)])).catch((e) => console.error("old uploads not cleaned", e));
  }
  refresh();
  return { ok: "Uploaded" };
}

export async function updateFile(_: State, f: FormData): Promise<State> {
  await requireUser();
  const id = uid(f), name = s(f, "name"), folder = pick(FOLDERS, s(f, "folder"));
  if (!id || !name || !folder) return bad("Add a name and a folder.");
  await q("update files set name=$2, folder=$3, project_id=$4 where id=$1", [id, name, folder, uid(f, "project_id")]);
  refresh();
  return { ok: "Saved" };
}

export async function deleteFile(_: State, f: FormData): Promise<State> {
  await requireUser();
  const id = uid(f);
  if (s(f, "confirm") !== "yes") return bad("Tick the box first.");
  const [file] = id ? await q<{ path: string }>("select path from files where id=$1", [id]) : [];
  if (!file) return bad("File not found.");
  try {
    await removeStored([file.path]);
  } catch (e) {
    console.error("file not removed", e);
    return bad("The file could not be deleted. Try again.");
  }
  await q("delete from files where id=$1", [id]);
  refresh();
  return { ok: "Deleted" };
}
