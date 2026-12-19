import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { addDays, addMonths, dayLabel, fileSize, monthName, normalPhone, todayIST } from "../src/lib/format.ts";
import { decode, readMetaLeads } from "../src/lib/metacsv.ts";
import { readWebsiteLead, saveWebsiteLead, tokenOk } from "../src/lib/intake.ts";
import { importMeta, moveStage, paymentPlan, STALE } from "../src/lib/leads.ts";
import { monthEntries, monthTotals, totals } from "../src/lib/money.ts";
import { passwordProblem } from "../src/lib/password.ts";
import { memberName } from "../src/lib/members.ts";
import type { Run } from "../src/lib/db.ts";

test("phone numbers", () => {
  for (const x of ["9812345678", "+91 98123 45678", "p:+919812345678", "09812345678", "91-9812345678", "00919812345678"]) assert.equal(normalPhone(x), "+919812345678", x);
  assert.equal(normalPhone("+971501234567"), "+971501234567");
  for (const x of ["", "12345", "+91 12345", "98123456789", "abc"]) assert.equal(normalPhone(x), null, x);
});

test("India dates", () => {
  assert.equal(todayIST(new Date("2026-12-18T19:00:00Z")), "2026-12-19");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addMonths("2026-12", 1), "2027-01");
  assert.equal(addMonths("2026-01", -5), "2025-08");
  assert.equal(monthName("2026-12"), "December 2026");
  assert.equal(fileSize(1258291), "1.2 MB");
  assert.equal(dayLabel("2026-12-16", "2026-12-19"), "3 days late");
});

test("only the two members get in", () => {
  const m = "One@x.com:Mrunal, two@x.com:Haarshil";
  assert.equal(memberName("one@x.com", m), "Mrunal");
  assert.equal(memberName("two@x.com", m), "Haarshil");
  assert.equal(memberName("three@x.com", m), null);
  assert.equal(memberName("one@x.com", undefined), null);
  assert.equal(memberName(undefined, m), null);
});

test("new passwords", () => {
  assert.equal(passwordProblem("mango train 58", "mango train 58"), null);
  for (const [a, b] of [["mango train 58", "mango train 59"], ["short", "short"], ["+91 91234 56789", "+91 91234 56789"], ["9123456789", "9123456789"], ["x".repeat(73), "x".repeat(73)]]) assert.ok(passwordProblem(a, b), a);
});

test("payment plans add up", () => {
  for (const type of ["Website", "CRM", "Website and CRM", "Other"]) for (const n of [9999, 34999, 49999])
    assert.equal(paymentPlan(type, n).reduce((t, p) => t + p.amount, 0), n);
  assert.deepEqual(paymentPlan("Website", 0), []);
});

test("intake token", () => {
  const t = "x".repeat(40);
  assert.equal(tokenOk("Bearer " + t, t), true);
  for (const h of [null, "", t, "Bearer ", "Bearer " + t + "x"]) assert.equal(tokenOk(h, t), false);
  assert.equal(tokenOk("Bearer ", ""), false);
  assert.equal(tokenOk("Bearer undefined", undefined), false);
  assert.equal(tokenOk("Bearer short", "short"), false);
});

const file = [
  "id\tcreated_time\tad_name\tcampaign_name\tform_name\tis_organic\twhat_does_your_business_do?\twhat_do_you_need?\twhen_do_you_want_to_start?\tbudget_range?\tfull_name\tphone_number\tcity\tlead_status",
  'l:1\t2026-12-20T10:00:00+05:30\tAd A\tHL\tHL_Web\tfalse\t"Cafe, ""Chai"" bar"\tnew_website\tthis_month\t₹10,000–25,000\tAsha Rao\tp:+919812345678\tPune\tCREATED',
  "l:2\t2026-12-20T10:00:00+05:30\tAd A\tHL\tHL_Web\tfalse\tx\tx\tx\tx\t<test lead: dummy data for full_name>\tp:+919812345678\tPune\tCREATED",
  "l:3\t2026-12-20T10:00:00+05:30\tAd A\tHL\tHL_Web\tfalse\tx\tx\tx\tx\tNo Phone\tp:123\tPune\tCREATED",
].join("\r\n");

test("Meta file, UTF-16 with tabs", () => {
  const { leads, skipped } = readMetaLeads(decode(Buffer.from("\uFEFF" + file, "utf16le")));
  assert.equal(leads.length, 1);
  assert.deepEqual(skipped.map((s) => s.row), [3, 4]);
  const l = leads[0];
  assert.equal(l.name, "Asha Rao");
  assert.equal(l.phone, "+919812345678");
  assert.equal(l.need, "New website");
  assert.equal(l.budget, "₹10,000–25,000");
  assert.equal(l.business, 'Cafe, "Chai" bar');
  assert.equal(l.ad, "Ad A");
  assert.match(l.message, /start\?: This month/i);
  assert.ok(readMetaLeads("a,b\n1,2").error);
  assert.ok(readMetaLeads("").error);
  const crm = readMetaLeads("id,full_name,phone_number,where_do_you_track_leads_today?\n5,Ravi,9812345678,whatsapp_only").leads[0];
  assert.equal(crm.need, "A CRM");
  assert.match(crm.message, /Whatsapp only/);
});

// The exact example from website/docs/crm-enquiry-api.md, with a hostile message.
const site = { source: "website", page: "https://haarmonylabs.com/contact/", received_at: "2026-12-18T10:42:00.000Z", name: "Riya Patel", phone: "+919812345678",
  business: "Dental clinic", city: "Vadodara", need: "A new website", budget: "₹15,000 to ₹40,000", message: "Hi'); drop table leads;--", consent: true, consent_text: "Agreed" };

test("database: schema, intake, import, stages, deletion rule, access", async () => {
  const db = new PGlite();
  await db.exec("create role anon; create role authenticated;");
  for (const f of ["0001_init", "0002_money_files"]) await db.exec(await readFile(`supabase/migrations/${f}.sql`, "utf8"));
  const run: Run = async <T,>(t: string, p: unknown[] = []) => (await db.query(t, p)).rows as T[];

  assert.equal(readWebsiteLead({ ...site, consent: false }), null);
  assert.equal(readWebsiteLead({ ...site, phone: "123" }), null);
  const id = await saveWebsiteLead(run, readWebsiteLead(site)!);
  const [l] = await run("select * from leads");
  assert.equal(l.stage, "New");
  assert.equal(l.source, "Website");
  assert.equal(l.message, site.message);
  assert.equal(l.consent_text, "Agreed");
  assert.equal((l.received_at as Date).toISOString(), site.received_at);

  const { leads } = readMetaLeads(file);
  assert.deepEqual(await importMeta(run, leads, "Mrunal"), { added: 1, already: 0 });
  assert.deepEqual(await importMeta(run, leads, "Mrunal"), { added: 0, already: 1 });
  assert.equal((await run("select * from ads")).length, 1);

  assert.equal(await moveStage(run, id, "Contacted", "Haarshil"), true);
  assert.equal(await moveStage(run, id, "Contacted", "Haarshil"), false);
  await run("update leads set next_follow_up=current_date where id=$1", [id]);
  await moveStage(run, id, "Won", "Mrunal");
  const [w] = await run("select owner,contacted_at,closed_at,next_follow_up from leads where id=$1", [id]);
  assert.equal(w.owner, "Haarshil");
  assert.ok(w.contacted_at);
  assert.ok(w.closed_at);
  assert.equal(w.next_follow_up, null);

  await run("update leads set updated_at=now()-interval '13 months'");
  assert.equal((await run(`delete from leads where ${STALE} returning id`)).length, 1);
  assert.equal((await run("select id from leads")).length, 1);

  await run("insert into money (day,kind,category,amount) values ('2026-11-30','in','Partner money',5000),('2026-12-01','out','Domain and hosting',630),('2026-12-31','out','Ads',4130.50)");
  const [pr] = await run<{ id: string }>("insert into projects (name,price) values ('Site',20000) returning id");
  await run("insert into payments (project_id,label,amount,paid_on) values ($1,'Advance',10000,'2026-12-31'),($1,'Final',10000,null)", [pr.id]);
  assert.deepEqual(await totals(run), { came: 15000, went: 4760.5 });
  assert.deepEqual((await monthEntries(run, "2026-12")).map((e) => e.amount).sort((a, b) => a - b), [630, 4130.5, 10000]);
  assert.deepEqual((await monthTotals(run, "2026-11", "2026-12")).sort((a, b) => a.month.localeCompare(b.month)), [{ month: "2026-11", came: 5000, went: 0 }, { month: "2026-12", came: 10000, went: 4760.5 }]);
  await assert.rejects(run("insert into money (day,kind,category,amount) values ('2026-12-01','out','Ads',0)"));

  for (const role of ["anon", "authenticated"]) {
    await db.exec(`set role ${role}`);
    for (const t of ["leads", "money", "budgets", "files"]) await assert.rejects(run(`select * from ${t}`), /permission denied/);
    await db.exec("reset role");
  }
  await db.close();
});
