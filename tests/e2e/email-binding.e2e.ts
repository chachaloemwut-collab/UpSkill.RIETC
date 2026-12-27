/**
 * Email binding and the recovery paths around it:
 * login without a verified email goes to /bind-email (no session) → code from the email opens the session;
 * a mistyped address is replaced and becomes primary once verified; national ID + registered email reset;
 * an admin changes the email of a member who lost the old mailbox (proof required, link to the new address).
 */
import { randomBytes } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { BASE, Client, SEED_PASSWORD, profileBody, resetRateLimits, waitForEmailCode, waitForEmailLink, withDb } from "./helpers.ts";

const run = randomBytes(4).toString("hex");
const admin = new Client();

async function register(email: string, password: string, nationalId?: string) {
  const profile = profileBody(nationalId ? { nationalId } : {});
  const r = await new Client().req("/api/auth/register", { body: { email, password, profile, pdpaConsent: true } });
  expect(r.status).toBe(200);
  return profile.nationalId as string;
}

async function bindingToken(client: Client, email: string, password: string) {
  const r = await client.req("/api/auth/login", { body: { email, password } });
  expect(r.status).toBe(200);
  const token = new URL(BASE + r.json.redirectTo).searchParams.get("token");
  expect(token).toBeTruthy();
  return token!;
}

beforeAll(async () => {
  await resetRateLimits();
  if (!(await fetch(BASE).catch(() => null))) throw new Error(`web app not reachable at ${BASE}`);
  await admin.login("admin@upskill.test", SEED_PASSWORD);
});

describe("email binding", () => {
  it("opens a session only after the emailed code is entered", async () => {
    const email = `bind-${run}@e2e.test`;
    const password = `binding password ${run}`;
    await register(email, password);
    const client = new Client();
    const token = await bindingToken(client, email, password);
    expect((await client.req("/api/user/me")).json.id).toBeNull();
    const code = await waitForEmailCode(email);
    const wrong = code === "000000" ? "111111" : "000000";
    expect((await client.req("/api/auth/bind-email", { body: { action: "verify", token, code: wrong } })).json.error).toBe("INVALID_CODE");
    const ok = await client.req("/api/auth/bind-email", { body: { action: "verify", token, code } });
    expect(ok.status).toBe(200);
    expect((await client.req("/api/user/me")).json.email).toBe(email);
    // The binding token is single use
    expect((await new Client().req("/api/auth/bind-email", { body: { action: "resend", token } })).json.error).toBe("INVALID_OR_EXPIRED_TOKEN");
  });

  it("replaces a mistyped address, which becomes primary once verified", async () => {
    const typo = `typo-${run}@e2e.test`;
    const fixed = `fixed-${run}@e2e.test`;
    const password = `binding password ${run}`;
    await register(typo, password);
    const client = new Client();
    const token = await bindingToken(client, typo, password);
    const sent = await client.req("/api/auth/bind-email", { body: { action: "change", token, email: fixed } });
    expect(sent.status).toBe(200);
    const code = await waitForEmailCode(fixed);
    expect((await client.req("/api/auth/bind-email", { body: { action: "verify", token, code } })).status).toBe(200);
    const row = await withDb(async (c) => (await c.query("select u.email, (u.email_verified_at is not null) as verified, (select count(*)::int from user_emails e where e.user_id = u.id) as emails from users u where u.email = $1", [fixed])).rows[0]);
    expect(row).toEqual({ email: fixed, verified: true, emails: 1 });
    expect((await client.req("/api/user/me")).json.email).toBe(fixed);
  });
});

describe("national ID + registered email reset", () => {
  it("sends the link only when the email belongs to the account that holds the ID", async () => {
    const email = `nid-${run}@e2e.test`;
    const nationalId = await register(email, `nid password ${run}`);
    const other = await new Client().req("/api/auth/forgot-password", { body: { email: `someone-${run}@e2e.test`, national_id: nationalId } });
    const mine = await new Client().req("/api/auth/forgot-password", { body: { email, national_id: nationalId } });
    expect(other.status).toBe(200);
    expect(mine.status).toBe(200);
    expect(other.json.message).toBe(mine.json.message);
    const links = await withDb(async (c) => (await c.query("select recipient_email from password_reset_tokens t join users u on u.id = t.user_id where u.email = $1 and t.reset_method = 'email_link'", [email])).rows);
    expect(links).toEqual([{ recipient_email: email }]);
    expect((await new Client().req("/api/auth/forgot-password", { body: { email, national_id: "1234567890123" } })).json.error).toBe("INVALID_NATIONAL_ID");
  });
});

describe("admin email change", () => {
  it("needs a proof method, sends one link to the new address, and that link proves it", async () => {
    const lost = `lost-${run}@e2e.test`;
    const fresh = `fresh-${run}@e2e.test`;
    await register(lost, `lost password ${run}`);
    const userId = await withDb(async (c) => (await c.query<{ id: string }>("select id from users where email = $1", [lost])).rows[0]!.id);
    expect((await admin.req(`/api/admin/users/${userId}/email`, { body: { email: fresh } })).status).toBe(400);
    const changed = await admin.req(`/api/admin/users/${userId}/email`, { body: { email: fresh, proof: "in_person_id_card" } });
    expect(changed.status).toBe(200);
    const link = await waitForEmailLink(fresh, "/reset-password");
    const token = new URL(link).searchParams.get("token")!;
    const password = `brand new password ${run}`;
    expect((await new Client().req("/api/auth/reset-password", { body: { token, new_password: password } })).status).toBe(200);
    const member = new Client();
    await member.login(fresh, password);
    expect((await member.req("/api/user/me")).json.email).toBe(fresh);
    const audit = await withDb(async (c) => (await c.query("select details->>'proof' as proof from audit_logs where action = 'user.email_changed_by_admin' and entity_id = $1", [userId])).rows);
    expect(audit).toEqual([{ proof: "in_person_id_card" }]);
  });

  it("allows a temporary password for an unverified account once a proof method is recorded", async () => {
    const email = `temp-${run}@e2e.test`;
    await register(email, `temp password ${run}`);
    const userId = await withDb(async (c) => (await c.query<{ id: string }>("select id from users where email = $1", [email])).rows[0]!.id);
    expect((await admin.req(`/api/admin/users/${userId}/temporary-password`, { body: {} })).json.error).toBe("PROOF_REQUIRED");
    expect((await admin.req(`/api/admin/users/${userId}/temporary-password`, { body: { proof: "callback_profile_phone" } })).status).toBe(200);
    // The audit also says how the owner was reached: the last 2 digits of the number on file, never the number
    const details = await withDb(async (c) => (await c.query("select details from audit_logs where action = 'auth.temporary_password_set' and entity_id = $1 order by id desc limit 1", [userId])).rows[0].details);
    expect(details).toMatchObject({ proof: "callback_profile_phone", contactChannel: "profile_phone", phoneOnFile: true, phoneEnding: "78" });
  });
});
