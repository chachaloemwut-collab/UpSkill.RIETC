import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { expect, it } from "vitest";
import { buildCertificateHtml } from "../../apps/worker/src/jobs/certificate-template.ts";
import { certificateAchievement, DEFAULT_ISSUER_TH } from "../../packages/core/src/certificate-patterns.ts";

it("prints a full approved sentence above the seal, QR and signature on one page", async () => {
  const asset = async (path: string) => (await readFile(new URL("../../apps/worker/assets/" + path, import.meta.url))).toString("base64");
  const fontCss = (await Promise.all(["Prompt-Medium", "Prompt-SemiBold", "Sarabun-Regular", "Sarabun-Bold"].map(async (name, i) =>
    "@font-face{font-family:" + name.split("-")[0] + ";font-weight:" + [500,600,400,700][i] + ";src:url(data:font/ttf;base64," + await asset("fonts/" + name + ".ttf") + ")}"
  ))).join("");
  const emblemDataUrl = "data:image/png;base64," + await asset("brand/rietc-emblem.png");
  const placeholder = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="90" height="30"><text y="20">TEST</text></svg>');
  const thai = "ข้อความทดสอบสำหรับตรวจการจัดหน้า".padEnd(60, "ก");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.emulateMedia({ media: "print" });
    for (const text of [thai, "W".repeat(60)]) for (const template of ["standard", "royal", "classic", "minimal"]) {
      const achievement = certificateAchievement("completion") + " · " + text;
      const html = buildCertificateHtml({
        code: "TEST-ONLY", documentName: "วุฒิบัตร", documentType: "completion", template,
        recipientName: "ตัวอย่าง ผู้เรียนสำหรับตรวจสอบการจัดวางข้อความ",
        courseTitle: "การพัฒนาทักษะวิชาชีพด้านเทคโนโลยีดิจิทัลและการประยุกต์ใช้เครื่องมือสำหรับการปฏิบัติงานในสถานประกอบการ",
        achievement, approvedTransfer: true, signerName: "ผู้ลงนามทดสอบ", signerTitle: "ตำแหน่งทดสอบ",
        studySec: 3600, quizScore: 90, issuedAt: new Date("2026-01-01"), expiresAt: new Date("2027-01-01"),
        textAlign: "center", visualDigest: "test", display: { issuer_name: DEFAULT_ISSUER_TH },
      }, { fontCss, emblemDataUrl, qrDataUrl: placeholder, signatureDataUrl: placeholder, verifyUrl: "", backgroundDataUrl: "" });
      await page.setContent(html);
      await page.evaluate("document.fonts.ready.then(() => true)");
      expect(await page.locator(".achieve").textContent()).toBe(achievement);
      const box = async (selector: string) => {
        const rect = await page.locator(selector).boundingBox();
        if (!rect) throw new Error("Missing " + selector);
        return rect;
      };
      const content = await box(".content");
      for (const selector of [".achieve", ".name", ".course"]) {
        const field = page.locator(selector);
        const overflow = await field.evaluate((el: { scrollWidth: number; clientWidth: number }) => el.scrollWidth - el.clientWidth);
        expect(overflow, template + selector).toBeLessThanOrEqual(1);
        expect((await box(selector)).width).toBeLessThanOrEqual(content.width + 1);
      }
      const expiry = await box(".expiry");
      for (const selector of [".seal", ".qr", ".sign"]) {
        expect((await box(selector)).y, template + selector).toBeGreaterThan(expiry.y + expiry.height);
      }
      const pdf = await page.pdf({ format: "A4", landscape: true, printBackground: true });
      expect(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
    }
  } finally {
    await browser.close();
  }
});
