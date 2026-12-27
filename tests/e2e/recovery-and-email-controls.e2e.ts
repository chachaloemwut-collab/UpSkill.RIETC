/**
 * Phase 1B account controls (migration 0055, AU11–AU16) through the API:
 * - AU11/AU14: while the latest test send failed, email sign-up is refused for everyone (503 EMAIL_UNAVAILABLE) and
 *   the sign-up page shows the staff contact instead of the form; the admin overview warns.
 * - AU15: with "second admin approval" on, an admin's email change waits: nothing changes and no link is sent until
 *   another admin approves; the requester cannot approve their own request.
 * - AU16: the audit records how the owner was contacted (last 2 digits of the number on file only); hitting the
 *   per-admin limit alerts the system owner and is audited.
 * The public recovery form (AU12/AU13) is a server action and is covered in recovery-cases.e2e.ts (browser).
 */
import { randomBytes } from "node:crypto";
import { Redis } from "ioredis";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { BASE, Client, REDIS, SEED_PASSWORD, profileBody, resetRateLimits, waitForEmailLink, withDb } from "./helpers.ts";

const run = randomBytes(4).toString("hex");
const admin = new Client();

async function register(email: string) {
  const r = await new Client().req("/api/auth/register", { body: { email, password: `controls password ${run}`, profile: profileBody(), pdpaConsent: true } });
  return r;
}

async function userId(email: string) {
  return withDb(async (c) => (await c.query<{ id: string }>("select id from users where email = $1", [email])).rows[0]!.id);
}

beforeAll(async () => {
  await resetRateLimits();
  if (!(await fetch(BASE).catch(() => null))) throw new Error(`web app not reachable at ${BASE}`);
  await admin.login("admin@upskill.test", SEED_PASSWORD);
});

// Global switches touched by these tests go back to the defaults after each test (files run one at a time)
afterEach(async () => {
  await withDb(async (c) => {
    await c.query("delete from system_settings where key = 'email_change_approval'");
    await c.query("update email_provider_settings set last_test_status = null, last_test_error = null where id = 1 and sender_email = 'e2e-controls@upskill.test'");
    await c.query("delete from email_provider_settings where id = 1 and sender_email = 'e2e-controls@upskill.test'");
  });
});

describe("AU14 email sign-up while email is down", () => {
  it("refuses email sign-up after a failed test send and says where to get help", async () => {
    const existing = await withDb(async (c) => (await c.query("select 1 from email_provider_settings where id = 1")).rowCount);
    if (existing) await withDb(async (c) => c.query("update email_provider_settings set last_test_status = 'failed', last_tested_at = now() where id = 1"));
    else await withDb(async (c) => c.query(
      "insert into email_provider_settings (id, enabled, sender_name, sender_email, smtp_host, smtp_port, smtp_security, last_test_status, last_tested_at) values (1, true, 'UpSkill', 'e2e-controls@upskill.test', '127.0.0.1', 1025, 'none', 'failed', now())",
    ));
    try {
      const refused = await register(`down-${run}@e2e.test`);
      expect(refused.status).toBe(503);
      expect(refused.json.error).toBe("EMAIL_UNAVAILABLE");
      expect(await withDb(async (c) => (await c.query("select count(*)::int as n from users where email = $1", [`down-${run}@e2e.test`])).rows[0].n)).toBe(0);
      const page = await new Client().req("/register");
      expect(page.text).toContain("email-unavailable");
      expect(page.text).toContain("/recovery");
      const overview = await admin.req("/admin");
      expect(overview.text).toContain("email-health-banner");
    } finally {
      await withDb(async (c) => existing
        ? c.query("update email_provider_settings set last_test_status = null where id = 1")
        : c.query("delete from email_provider_settings where id = 1 and sender_email = 'e2e-controls@upskill.test'"));
    }
    // Back to normal: sign-up works again
    expect((await register(`up-${run}@e2e.test`)).status).toBe(200);
  });
});

describe("AU15 second admin approval", () => {
  it("keeps the account untouched until another admin approves", async () => {
    const lost = `approve-lost-${run}@e2e.test`;
    const fresh = `approve-fresh-${run}@e2e.test`;
    expect((await register(lost)).status).toBe(200);
    const member = await userId(lost);
    // Only the system owner may switch the setting
    expect((await admin.req("/api/admin/settings/email-change-approval", { method: "PATCH", body: { requireSecondAdmin: true } })).status).toBe(403);
    await withDb(async (c) => c.query("insert into system_settings (key, value) values ('email_change_approval', '{\"requireSecondAdmin\": true}') on conflict (key) do update set value = excluded.value"));

    const asked = await admin.req(`/api/admin/users/${member}/email`, { body: { email: fresh, proof: "in_person_id_card" } });
    expect(asked.status).toBe(200);
    expect(asked.json.pending).toBe(true);
    expect(await withDb(async (c) => (await c.query("select email from users where id = $1", [member])).rows[0].email)).toBe(lost);
    expect(await withDb(async (c) => (await c.query("select count(*)::int as n from email_outbox where recipient_email = $1", [fresh])).rows[0].n)).toBe(0);
    // A second request for the same account waits behind the first
    expect((await admin.req(`/api/admin/users/${member}/email`, { body: { email: `other-${fresh}`, proof: "in_person_id_card" } })).json.error).toBe("EMAIL_CHANGE_PENDING");
    // The requester cannot approve their own request
    expect((await admin.req(`/api/admin/email-change-requests/${asked.json.requestId}/approve`, { body: {} })).json.error).toBe("SECOND_ADMIN_REQUIRED");

    const second = `second-admin-${run}@e2e.test`;
    await withDb(async (c) => c.query("insert into users(email,password_hash,role,email_verified_at) select $1,password_hash,'admin',now() from users where email='admin@upskill.test'", [second]));
    const approver = new Client();
    await approver.login(second, SEED_PASSWORD);
    const listed = await approver.req("/api/admin/email-change-requests");
    expect(listed.json.requests.map((r: { id: string }) => r.id)).toContain(asked.json.requestId);
    const approved = await approver.req(`/api/admin/email-change-requests/${asked.json.requestId}/approve`, { body: {} });
    expect(approved.status).toBe(200);
    expect(await withDb(async (c) => (await c.query("select email from users where id = $1", [member])).rows[0].email)).toBe(fresh);
    await waitForEmailLink(fresh, "/reset-password");
    const audit = await withDb(async (c) => (await c.query("select user_id, details from audit_logs where action = 'user.email_changed_by_admin' and entity_id = $1", [member])).rows);
    expect(audit).toHaveLength(1);
    expect(audit[0].details).toMatchObject({ proof: "in_person_id_card", contactChannel: "in_person", requestId: asked.json.requestId });
    expect(audit[0].user_id).toBe(await userId(second));
    // Already approved: a second approval does nothing
    expect((await approver.req(`/api/admin/email-change-requests/${asked.json.requestId}/approve`, { body: {} })).status).toBe(409);
  });

  it("lets the requester withdraw a waiting request without touching the account", async () => {
    const lost = `withdraw-${run}@e2e.test`;
    expect((await register(lost)).status).toBe(200);
    const member = await userId(lost);
    await withDb(async (c) => c.query("insert into system_settings (key, value) values ('email_change_approval', '{\"requireSecondAdmin\": true}') on conflict (key) do update set value = excluded.value"));
    const asked = await admin.req(`/api/admin/users/${member}/email`, { body: { email: `withdrawn-${run}@e2e.test`, proof: "video_call_id_card" } });
    expect(asked.json.pending).toBe(true);
    expect((await admin.req(`/api/admin/email-change-requests/${asked.json.requestId}/close`, { body: {} })).status).toBe(200);
    const row = await withDb(async (c) => (await c.query("select status from email_change_requests where id = $1", [asked.json.requestId])).rows[0]);
    expect(row.status).toBe("cancelled");
    expect(await withDb(async (c) => (await c.query("select email from users where id = $1", [member])).rows[0].email)).toBe(lost);
  });
});

describe("AU16 contact channel and the per-admin limit", () => {
  it("records the callback number's last 2 digits, and alerts the owner when the limit is hit", async () => {
    const lost = `callback-${run}@e2e.test`;
    expect((await register(lost)).status).toBe(200);
    const member = await userId(lost);
    const changed = await admin.req(`/api/admin/users/${member}/email`, { body: { email: `callback-new-${run}@e2e.test`, proof: "callback_profile_phone" } });
    expect(changed.status).toBe(200);
    expect(changed.json.pending).toBe(false);
    const details = await withDb(async (c) => (await c.query("select details from audit_logs where action = 'user.email_changed_by_admin' and entity_id = $1", [member])).rows[0].details);
    expect(details).toMatchObject({ contactChannel: "profile_phone", phoneOnFile: true, phoneEnding: "78" });
    expect(JSON.stringify(details)).not.toContain("0812345678");
    // AU8 hand-over link: the same contact record next to the proof method
    const handover = `handover-${run}@e2e.test`;
    expect((await register(handover)).status).toBe(200);
    const handoverId = await userId(handover);
    expect((await admin.req(`/api/admin/users/${handoverId}/reset-link`, { body: { proof: "video_call_id_card" } })).status).toBe(200);
    const linkAudit = await withDb(async (c) => (await c.query("select details from audit_logs where action = 'auth.password_reset_link_created' and entity_id = $1", [handoverId])).rows[0].details);
    expect(linkAudit).toMatchObject({ proof: "video_call_id_card", contactChannel: "video_call" });

    const adminId = await userId("admin@upskill.test");
    const redis = new Redis(REDIS);
    await redis.set(`rl:admin-email:admin:${adminId}`, "20", "PX", 60_000);
    redis.disconnect();
    const other = `limit-${run}@e2e.test`;
    expect((await register(other)).status).toBe(200);
    const target = await userId(other);
    const limited = await admin.req(`/api/admin/users/${target}/email`, { body: { email: `limit-new-${run}@e2e.test`, proof: "in_person_id_card" } });
    expect(limited.status).toBe(429);
    const logged = await withDb(async (c) => (await c.query("select count(*)::int as n from audit_logs where action = 'user.email_change_rate_limited' and user_id = $1 and entity_id = $2", [adminId, target])).rows[0].n);
    expect(logged).toBe(1);
    const alerts = await withDb(async (c) => (await c.query(
      "select o.user_id, u.is_system_owner from email_outbox o join users u on u.id = o.user_id where o.deduplication_key like $1",
      [`admin-email-limit:${adminId}:%`],
    )).rows);
    const owners = await withDb(async (c) => (await c.query("select count(*)::int as n from users where is_system_owner and status = 'active'")).rows[0].n);
    if (owners > 0) expect(alerts.length).toBe(owners); // CI creates the owner (SYSTEM_OWNER_PASSWORD)
    expect(alerts.every((a: { is_system_owner: boolean }) => a.is_system_owner)).toBe(true);
    await resetRateLimits();
  });
});
