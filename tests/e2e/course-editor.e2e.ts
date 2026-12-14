import { chromium } from "playwright";
import { expect, it } from "vitest";
import { BASE, Client, SEED_PASSWORD, resetRateLimits, withDb } from "./helpers.ts";

it("links readiness to the editor and saves the two setting groups independently", async () => {
  await resetRateLimits();
  const teacher = new Client();
  await teacher.login("instructor@upskill.test", SEED_PASSWORD);
  const created = await teacher.req("/api/instructor/courses", { body: { title: "การทดสอบค่าหลักสูตร " + Date.now() } });
  expect(created.status).toBe(200);
  const id = created.json.id;
  const sample = await teacher.req(`/api/instructor/courses/${id}/quiz`, {
    body: { assessment_type: "pre", question_text: "เลือกคำตอบในตัวอย่าง", options: ["คำตอบหนึ่ง", "คำตอบสอง"], correct_index: 0 },
  });
  expect(sample.status).toBe(200);
  const approval = await teacher.req(`/api/admin/courses/${id}/transfer`, { method: "PUT", body: { text: "ทดสอบ", confirmed: true } });
  expect(approval.status).toBe(403);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(10000);
    await page.context().addCookies([...teacher.cookies].map(([name, value]) => ({ name, value, url: BASE })));
    await page.goto(`${BASE}/instructor/courses/${id}`);
    await page.getByRole("button", { name: "ดูตัวอย่างลำดับการเรียน" }).click();
    await page.getByText("ไม่มีการบันทึกเวลาเรียนหรือผลสอบ").waitFor();
    await page.getByText("แบบทดสอบก่อนเรียน (1 ข้อ)", { exact: true }).click();
    await page.getByLabel("คำตอบหนึ่ง", { exact: true }).check();
    await page.getByText("ตอบถูก", { exact: true }).waitFor();
    await page.getByRole("button", { name: "ไปแก้ไข" }).last().click();
    expect(await page.getByRole("tab", { name: /แบบทดสอบ/ }).getAttribute("aria-selected")).toBe("true");
    const settings = page.getByRole("tab", { name: /ตั้งค่าและวุฒิบัตร/ });
    await settings.click();
    const score = page.locator('[name="passing_quiz_score"]');
    const signer = page.locator('[name="credential_signer_name"]');
    const before = await signer.inputValue();
    await score.fill("77");
    await signer.fill("ทดสอบชื่อผู้ลงนาม");
    async function save(group: string) {
      const [response] = await Promise.all([
        page.waitForResponse(r => r.url().endsWith("/courses/" + id) && r.request().method() === "PATCH"),
        page.locator(`#${group} button[type=submit]`).last().click(),
      ]);
      expect(response.status()).toBe(200);
      await page.reload();
      await settings.click();
    }
    await save("course-rules");
    expect(await score.inputValue()).toBe("77");
    expect(await signer.inputValue()).toBe(before);
    await score.fill("68");
    await signer.fill("ทดสอบชื่อผู้ลงนาม");
    await save("course-credentials");
    expect(await score.inputValue()).toBe("77");
    expect(await signer.inputValue()).toBe("ทดสอบชื่อผู้ลงนาม");
    const records = await withDb(db => db.query("select id from enrollments where course_id=$1", [id]));
    expect(records.rows).toHaveLength(0);
  } finally {
    await browser.close();
  }
});
