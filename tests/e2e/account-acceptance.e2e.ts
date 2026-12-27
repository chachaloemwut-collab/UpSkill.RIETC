import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { BASE, Client, SEED_PASSWORD, profileBody, resetRateLimits, waitForEmailLink, withDb } from "./helpers.ts";

async function createMember() {
  await resetRateLimits();
  const email = randomUUID() + "@e2e.test";
  const password = "Test-" + randomUUID();
  const client = new Client();
  const registration = await client.req("/api/auth/register", {
    body: { email, password, profile: profileBody(), pdpaConsent: true },
  });
  expect(registration.status).toBe(200);
  const id = await withDb(async db => (await db.query("select id from users where email = $1", [email])).rows[0].id);
  return { email, password, client, id };
}

async function verify(email: string) {
  const link = await waitForEmailLink(email, "/verify-email");
  const token = new URL(link).searchParams.get("token");
  expect((await new Client().req("/api/auth/verify-email", { body: { token } })).status).toBe(200);
}

it("changes the primary address only after verification and retains it on login", async () => {
  const { email, password, client } = await createMember();
  await verify(email);
  await client.login(email, password);
  const other = randomUUID() + "@e2e.test";
  const added = await client.req("/api/user/emails", { body: { email: other } });
  expect(added.status).toBe(200);
  const path = "/api/user/emails/" + added.json.email.id;
  expect((await client.req(path + "/primary", { body: {} })).json.error).toBe("EMAIL_NOT_VERIFIED");
  await verify(other);
  expect((await client.req(path + "/primary", { body: {} })).status).toBe(200);
  const fresh = new Client();
  await fresh.login(other, password);
  const addresses = (await fresh.req("/api/user/emails")).json.emails;
  expect(addresses).toContainEqual(expect.objectContaining({ email: other, is_primary: true }));
  expect((await fresh.req(path, { method: "DELETE" })).json.error).toBe("CANNOT_DELETE_PRIMARY_EMAIL");
  const old = addresses.find((entry: { email: string }) => entry.email === email);
  expect((await fresh.req("/api/user/emails/" + old.id, { method: "DELETE" })).status).toBe(200);
  expect((await fresh.req("/api/user/emails")).json.emails).toHaveLength(1);
  const pending = await fresh.req("/api/user/emails", { body: { email: randomUUID() + "@e2e.test" } });
  expect((await fresh.req("/api/user/emails/" + pending.json.email.id + "/resend", { body: {} })).status).toBe(200);
});

it("persists staff changes, restricts account data and revokes all member sessions", async () => {
  const { id, email, password, client } = await createMember();
  const admin = new Client();
  await admin.login("admin@upskill.test", SEED_PASSWORD);
  const path = "/api/admin/users/" + id;
  const detail = async () => (await admin.req(path)).json.user;
  expect((await detail()).email_verified_at).toBeNull();
  expect((await client.req("/api/auth/resend-verification", { body: { email } })).status).toBe(200);
  if (process.env.EMAIL_BINDING_REQUIRED === "on") {
    // Email binding on: an admin can no longer mark an address verified; the member proves it with the emailed link
    expect((await admin.req(path + "/verify-email", { body: {} })).json.error).toBe("EMAIL_PROOF_REQUIRED");
    await verify(email);
  } else {
    expect((await admin.req(path + "/verify-email", { body: {} })).status).toBe(200);
  }
  expect((await detail()).email_verified_at).toBeTruthy();
  await client.login(email, password);
  expect((await client.req("/api/user/registrations")).json.registrations).toEqual([]);
  expect((await client.req("/api/user/activity", { body: { screen: "/me", event: "view" } })).status).toBe(200);
  const q = "?q=" + encodeURIComponent(email);
  const search = "/api/admin/users/search" + q;
  const csv = "/api/admin/users/export" + q;
  for (const url of [path, search, csv]) expect((await client.req(url)).status, url).toBe(403);
  expect((await admin.req(search)).json.users).toContainEqual(expect.objectContaining({ id }));
  expect((await admin.req(csv)).text).toContain(email);
  expect((await client.req("/api/user/lock-legal-name", { body: { legal_full_name_th: "ทดสอบ ระบบ", confirm: true } })).status).toBe(200);
  expect((await detail()).legal_name_locked_at).toBeTruthy();
  expect((await admin.req(path + "/unlock-legal-name", { body: {} })).status).toBe(200);
  expect((await detail()).legal_name_locked_at).toBeNull();
  const edit = { method: "PATCH", body: { th: "ตัวอย่าง ผู้เรียน" } };
  expect((await client.req(path + "/legal-name", edit)).status).toBe(403);
  expect((await admin.req(path + "/legal-name", edit)).status).toBe(200);
  expect((await detail()).legal_full_name_th).toBe(edit.body.th);
  const second = new Client();
  await second.login(email, password);
  expect((await admin.req(path + "/sessions/revoke", { body: {} })).status).toBe(200);
  for (const session of [client, second]) expect((await session.req("/api/user/registrations")).status).toBe(401);
  expect((await admin.req(path, { method: "PATCH", body: { status: "suspended" } })).status).toBe(200);
  expect((await detail()).status).toBe("suspended");
});

it("handles Google cancellation, HTML login and logout without JavaScript", async () => {
  const client = new Client();
  const cancel = await client.req("/api/auth/google/callback?error=access_denied");
  expect(cancel.headers.get("location")).toContain("/login?error=GOOGLE_CANCELLED");
  const login = await fetch(BASE + "/api/auth/login/form", {
    method: "POST", headers: { origin: BASE }, redirect: "manual",
    body: new URLSearchParams({ email: "learner@upskill.test", password: SEED_PASSWORD, next: "/my-courses" }),
  });
  expect(login.status).toBe(303);
  expect(login.headers.get("location")).toBe("/my-courses");
  for (const cookie of login.headers.getSetCookie()) {
    const [name, value] = cookie.split(";")[0]!.split("=");
    client.cookies.set(name!, value!);
  }
  expect((await client.req("/api/user/registrations")).status).toBe(200);
  expect((await client.req("/api/auth/logout", { body: {} })).status).toBe(200);
  expect((await client.req("/api/user/registrations")).status).toBe(401);
});
