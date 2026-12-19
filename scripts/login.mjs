// Creates a CRM login, or gives an existing one a new password, and logs out its old sessions.
//   npm run login -- someone@example.com "Full Name"
//   npm run login -- someone@example.com --choose     (asks you to type the new password yourself)
// Without --choose, the password is written to .env.first-logins.txt (never committed). Move it to your password manager, then delete that file.
import { randomInt } from "node:crypto";
import { appendFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import pg from "pg";

const email = (process.argv[2] ?? "").trim().toLowerCase(), choose = process.argv.includes("--choose"), name = process.argv.slice(3).find((a) => a !== "--choose")?.trim() ?? "";
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { console.error('Use: npm run login -- someone@example.com "Full Name"'); process.exit(1); }

const letters = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
let password = Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => letters[randomInt(letters.length)]).join("")).join("-");

if (choose) {
  const ask = createInterface({ input: process.stdin, output: process.stdout });
  password = (await ask.question("New password (10 or more characters): ")).trim();
  ask.close();
  const digits = password.replace(/\D/g, "");
  if (password.length < 10) { console.error("Too short. Nothing was changed."); process.exit(1); }
  if (/^[+\d\s-]+$/.test(password) && digits.length >= 10) { console.error("That looks like a phone number, which strangers can find. Add some words to it. Nothing was changed."); process.exit(1); }
}

const ca = process.env.DATABASE_CA?.replace(/\\n/g, "\n");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: ca ? { ca } : { rejectUnauthorized: false } });
await db.connect();
try {
  await db.query("begin");
  const list = (id) => db.query("insert into private.members (user_id) values ($1) on conflict do nothing", [id]); // may open the saved files
  const old = await db.query("select id from auth.users where lower(email) = $1 and not is_sso_user", [email]);
  if (old.rowCount) {
    const id = old.rows[0].id;
    await db.query("update auth.users set encrypted_password = extensions.crypt($2, extensions.gen_salt('bf', 10)), email_confirmed_at = coalesce(email_confirmed_at, now()), updated_at = now() where id = $1", [id, password]);
    await list(id);
    await db.query("delete from auth.sessions where user_id = $1", [id]);
  } else {
    // Supabase's login service needs empty text, not null, in the token columns.
    const { rows } = await db.query(
      `insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
         created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
       values ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', $1,
         extensions.crypt($2, extensions.gen_salt('bf', 10)), now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('name', $3::text),
         now(), now(), '', '', '', '') returning id`, [email, password, name]);
    await db.query(
      `insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
       values (gen_random_uuid(), $1::uuid, $1::text, 'email', jsonb_build_object('sub', $1::text, 'email', $2::text, 'email_verified', true), now(), now(), now())`,
      [rows[0].id, email]);
    await list(rows[0].id);
  }
  if (!choose) appendFileSync(".env.first-logins.txt", `${email}\n${password}\n\n`);
  await db.query("commit");
  console.log(`${old.rowCount ? "New password set" : "Login created"} for ${email}. ${choose ? "Use the password you typed." : "The password is in .env.first-logins.txt"}`);
} catch (e) {
  await db.query("rollback").catch(() => {});
  throw e;
} finally {
  await db.end();
}
