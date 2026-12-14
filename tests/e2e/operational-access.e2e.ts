import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { resources } from "../../apps/web/src/server/management/catalog.ts";
import { BASE, Client, SEED_PASSWORD, resetRateLimits, withDb } from "./helpers.ts";

it("matches the configured columns of each management export and denies ordinary members", async () => {
  await resetRateLimits();
  const member = new Client(), admin = new Client();
  await member.login("learner@upskill.test", SEED_PASSWORD);
  await admin.login("admin@upskill.test", SEED_PASSWORD);
  for (const [key, resource] of Object.entries(resources)) {
    const path = "/api/management/export?resource=" + key;
    expect((await member.req(path)).status, key).toBe(403);
    const result = await admin.req(path);
    expect(result.status, key).toBe(200);
    expect(result.text.split("\r\n")[0], key).toEqual(resource.fields.map(field => `"${field}"`).join(","));
  }
});

it("keeps the support conversation private and deduplicates repeated submissions", async () => {
  await resetRateLimits();
  const member = new Client(), staff = new Client(), other = new Client();
  await member.login("learner@upskill.test", SEED_PASSWORD);
  await staff.login("admin@upskill.test", SEED_PASSWORD);
  await other.login("instructor@upskill.test", SEED_PASSWORD);
  const id = (await withDb(db => db.query("select id from users where email='learner@upskill.test'"))).rows[0].id;
  const path = "/api/support/" + id;
  const body = { body: "ทดสอบการแจ้งปัญหา " + randomUUID(), requestId: randomUUID() };
  expect((await member.req(path, { body })).status).toBe(200);
  expect((await member.req(path, { body })).status).toBe(200);
  expect((await other.req(path)).status).toBe(404);
  expect((await other.req(path, { body })).status).toBe(404);
  const messages = (await staff.req(path)).json.messages;
  expect(messages.filter((m: { body: string }) => m.body === body.body)).toHaveLength(1);
  const reply = { body: "รับเรื่องแล้ว " + randomUUID(), requestId: randomUUID() };
  expect((await staff.req(path, { body: reply })).status).toBe(200);
  const updates = await member.req(path + "?after=" + messages.at(-1).id);
  expect(updates.json.messages[0].body).toBe(reply.body);
});

it("reads an enrollment portrait only from an authorized account", async () => {
  await resetRateLimits();
  const trainee = new Client(), other = new Client();
  await trainee.login("learner@upskill.test", SEED_PASSWORD);
  await other.login("instructor@upskill.test", SEED_PASSWORD);
  const enrollment = await withDb(async db => {
    const course = await db.query("insert into courses(title,slug,instructor_id) select 'Portrait', $1, id from users where email='admin@upskill.test' returning id", [randomUUID()]);
    return db.query("insert into enrollments(user_id,course_id) select id,$1 from users where email='learner@upskill.test' returning id", [course.rows[0].id]);
  });
  const path = "/api/enrollments/" + enrollment.rows[0].id + "/portrait";
  const image = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64");
  const cookie = [...trainee.cookies].map(([name, value]) => name + "=" + value).join("; ");
  const saved = await fetch(BASE + path, { method: "POST", headers: { origin: BASE, cookie, "content-type": "image/png" }, body: image });
  expect(saved.status).toBe(200);
  const result = await fetch(BASE + path, { headers: { cookie } });
  expect(Buffer.from(await result.arrayBuffer()).equals(image)).toBe(true);
  expect((await other.req(path)).status).toBe(404);
});
