import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildCertificateHtml, type CertificateView } from "./certificate-template.ts";

const view: CertificateView = {
  code: "UR-2026-AAAA-BBBB",
  documentType: "completion",
  documentName: "วุฒิบัตร",
  recipientName: "สมหญิง ใจดี",
  courseTitle: "หลักสูตรทดสอบ",
  signerName: "ดร.ผู้ลงนาม",
  signerTitle: null,
  achievement: null,
  studySec: 8100,
  quizScore: "92.5",
  issuedAt: new Date("2026-11-19T03:00:00Z"),
  expiresAt: null,
  template: "standard",
  textAlign: "center",
  visualDigest: "abcd-1234",
  display: { issuer_name: "วิทยาลัยเทคนิคนิคมอุตสาหกรรมระยอง" },
};
const assets = { fontCss: "", qrDataUrl: "data:image/png;base64,AA==", verifyUrl: "https://example.test/verify/UR-2026-AAAA-BBBB", backgroundDataUrl: "" };

describe("certificate artwork", () => {
  it("keeps the mandatory artwork and document watermark fixed for all four course designs", () => {
    for (const template of ["standard", "classic", "royal", "minimal"]) {
      const shared = { ...assets, brandDataUrl: "data:image/svg+xml;base64,MARK", emblemDataUrl: "data:image/png;base64,EMBLEM" };
      const html = buildCertificateHtml({ ...view, template }, shared);
      assert.equal(html, buildCertificateHtml({ ...view, template, textAlign: "left" }, shared));
      assert.ok(html.includes('class="security-mark">UpskillReskill.RIETC · UR-2026-AAAA-BBBB · abcd-1234'));
      assert.ok(html.includes(shared.brandDataUrl) && html.includes(shared.emblemDataUrl));
    }
  });

  it("escapes every snapshot field", () => {
    const html = buildCertificateHtml(
      { ...view, recipientName: `<img src=x onerror="x()">`, courseTitle: "a & b", signerTitle: "<b>t</b>", achievement: `"q'`, display: { issuer_name: "<i>" } },
      { ...assets, signatureDataUrl: "data:image/png;base64,SIG" },
    );
    assert.ok(!html.includes("<img src=x"));
    assert.ok(html.includes("&lt;img src=x onerror=&quot;x()&quot;&gt;"));
    assert.ok(html.includes("a &amp; b"));
    assert.ok(html.includes("&lt;b&gt;t&lt;/b&gt;"));
    assert.ok(html.includes("&lt;i&gt;"));
  });

  it("uses the online-training วุฒิบัตร wording and never prints the score", () => {
    const html = buildCertificateHtml(view, assets);
    assert.ok(html.includes("วิทยาลัยเทคนิคนิคมอุตสาหกรรมระยอง"));
    assert.ok(html.includes("Rayong Industrial Estate Technical College"));
    assert.ok(html.includes("<h1>วุฒิบัตร</h1>"));
    assert.ok(html.includes("ฉบับนี้ให้ไว้เพื่อแสดงว่า"));
    assert.ok(html.includes("ได้ผ่านการอบรมออนไลน์"));
    assert.ok(html.includes("จำนวนชั่วโมงการอบรม ๒ ชั่วโมง"));
    assert.ok(!html.includes("๑๕ นาที"));
    assert.ok(html.includes("ให้ไว้ ณ วันที่ ๑๙ พฤศจิกายน พ.ศ. ๒๕๖๙"));
    assert.ok(!html.includes("ร้อยละ") && !html.includes("คะแนน") && !html.includes("ผลการประเมิน") && !html.includes("๙๒"));
    assert.ok(!html.includes("TEST / DEVELOPMENT"));
  });

  it("prints the standard wording even for documents issued under older names", () => {
    const html = buildCertificateHtml({ ...view, documentName: "ใบประกาศนียบัตรสำเร็จการศึกษา", achievement: "ได้สำเร็จการศึกษาตามเกณฑ์มาตรฐาน" }, assets);
    assert.ok(html.includes("<h1>วุฒิบัตร</h1>"));
    assert.ok(!html.includes("ใบประกาศนียบัตร") && !html.includes("สำเร็จการศึกษาตามเกณฑ์"));
    const program = buildCertificateHtml({ ...view, documentType: "program" }, assets);
    assert.ok(program.includes(">ได้ผ่านการอบรม<"));
  });

  it("prints the college emblem when provided", () => {
    const html = buildCertificateHtml(view, { ...assets, emblemDataUrl: "data:image/png;base64,EMBLEM" });
    assert.ok(html.includes(`<img class="emblem" src="data:image/png;base64,EMBLEM"`));
  });

  it("prints no signer name at all without a signature image", () => {
    const off = buildCertificateHtml(view, assets);
    assert.ok(!off.includes("ดร.ผู้ลงนาม"));
    assert.ok(off.includes("รับรองด้วยลายมือชื่อดิจิทัล"));
    const on = buildCertificateHtml({ ...view, display: { issuer_name: "สถาบันทดสอบ" } }, { ...assets, signatureDataUrl: "data:image/png;base64,SIG" });
    assert.ok(on.includes("(ดร.ผู้ลงนาม)"));
    assert.ok(on.includes(`<img class="sig" src="data:image/png;base64,SIG"`));
    assert.ok(on.includes("สถาบันทดสอบ"));
    assert.ok(!on.includes("รับรองด้วยลายมือชื่อดิจิทัล"));
  });

  it("marks development test documents unmistakably", () => {
    const html = buildCertificateHtml({ ...view, documentType: "development_test" }, assets);
    assert.ok(html.includes("TEST / DEVELOPMENT"));
    assert.ok(html.includes("มิใช่การสำเร็จการศึกษาจริง"));
    assert.ok(html.includes("NOT A REAL CREDENTIAL"));
    assert.ok(!html.includes("จำนวนชั่วโมงการอบรม"));
  });

  it("falls back to the standard pattern and shrinks long names", () => {
    const short = buildCertificateHtml(view, assets);
    const long = buildCertificateHtml({ ...view, template: "unknown", recipientName: "ก".repeat(60) }, assets);
    assert.ok(short.includes("font-size: 33pt"));
    assert.ok(long.includes("font-size: 21pt"));
    assert.ok(long.includes("#4a2a9c"));
  });
  it("renders 2 and 3 per-course co-signers with HTML escaping and skips entries without signature images", () => {
    const dual = buildCertificateHtml(view, {
      ...assets,
      signers: [
        { name: "ดร.ผู้อำนวยการ", title: "ผู้อำนวยการวิทยาลัยฯ", signatureUrl: "data:image/png;base64,SIG1" },
        { name: "อ.วิทยากร <script>", title: "ผู้รับผิดชอบหลักสูตร", signatureUrl: "data:image/png;base64,SIG2" },
        { name: "ไม่ควรแสดง", title: "ไม่มีรูปลายเซ็น", signatureUrl: "" },
      ],
    });
    assert.ok(dual.includes("bottom-2"));
    assert.ok(dual.includes("(ดร.ผู้อำนวยการ)"));
    assert.ok(dual.includes("(อ.วิทยากร &lt;script&gt;)"));
    assert.ok(dual.includes("data:image/png;base64,SIG1") && dual.includes("data:image/png;base64,SIG2"));
    assert.ok(!dual.includes("ไม่ควรแสดง"));
    assert.ok(!dual.includes("รับรองด้วยลายมือชื่อดิจิทัล"));

    const triple = buildCertificateHtml(view, {
      ...assets,
      signers: [
        { name: "ผู้ลงนาม ๑", title: "ผู้อำนวยการ", signatureUrl: "data:image/png;base64,S1" },
        { name: "ผู้ลงนาม ๒", title: "รองผู้อำนวยการ", signatureUrl: "data:image/png;base64,S2" },
        { name: "ผู้ลงนาม ๓", title: "วิทยากรหลักสูตร", signatureUrl: "data:image/png;base64,S3" },
      ],
    });
    assert.ok(triple.includes("bottom-3"));
    assert.ok(triple.includes("(ผู้ลงนาม ๑)") && triple.includes("(ผู้ลงนาม ๒)") && triple.includes("(ผู้ลงนาม ๓)"));
  });

  it("keeps Thai body wording natural top-to-bottom without repeating วุฒิบัตร or duplicating หลักสูตร", () => {
    const html = buildCertificateHtml(view, assets);
    assert.ok(html.includes("<h1>วุฒิบัตร</h1>"));
    assert.ok(html.includes('<div class="present">ฉบับนี้ให้ไว้เพื่อแสดงว่า</div>'));
    assert.ok(!html.includes("วุฒิบัตรฉบับนี้ให้ไว้เพื่อแสดงว่า"));
    assert.ok(html.indexOf("<h1>วุฒิบัตร</h1>") < html.indexOf("ฉบับนี้ให้ไว้เพื่อแสดงว่า"));
    assert.ok(html.indexOf("ให้ไว้ ณ วันที่") < html.indexOf("Certificate of Training · Issued on 19 November 2026"));
    assert.ok(!html.includes("หลักสูตร หลักสูตรทดสอบ"));
    assert.ok(html.includes(">หลักสูตรทดสอบ<"));
    assert.ok(!html.includes("This certificate is proudly presented to"));
  });

  it("renders all 6 distinct designs × 12 solid & gradient colour palettes, ceremonial blessing, and banknote security layers", () => {
    const designs = ["wave", "ribbon", "prism", "heritage", "arch", "spotlight"] as const;
    const colors = ["navy_solid", "jade_solid", "maroon_solid", "ivory_gold", "sapphire", "emerald", "violet", "crimson", "sunset", "ocean", "magenta", "obsidian"] as const;
    const rendered = new Set<string>();
    for (const d of designs) {
      const html = buildCertificateHtml({ ...view, template: `${d}__navy_solid` }, assets);
      assert.ok(html.includes(`data-design="${d}"`));
      assert.ok(html.includes('data-finish="solid"'));
      assert.ok(html.includes("#162d59"));
      assert.ok(html.includes("ขออวยพรให้ประสบความสุข ความเจริญ และความสำเร็จในวิชาชีพสืบไป"));
      assert.ok(html.includes('class="security-guilloche security-typographic-weave"'));
      assert.ok(html.includes('id="typoWeaveLight"'));
      assert.ok(html.includes('class="security-foil"'));
      assert.ok(html.includes('class="security-microtext"'));
      assert.ok(html.includes("ED25519 AUTHENTIC"));
      rendered.add(html);
    }
    assert.equal(rendered.size, designs.length);
    for (const c of colors) {
      const html = buildCertificateHtml({ ...view, template: `arch__${c}` }, assets);
      assert.ok(html.includes('data-design="arch"'));
    }
    const testDoc = buildCertificateHtml({ ...view, documentType: "development_test" }, assets);
    assert.ok(!testDoc.includes("ขออวยพรให้ประสบความสุข"));
  });
});

it("prints only approved course text and leaves test documents unchanged", () => {
  const achievement = "ข้อความทดสอบเฉพาะหลักสูตร";
  assert.ok(!buildCertificateHtml({ ...view, achievement }, assets).includes(achievement));
  assert.ok(buildCertificateHtml({ ...view, achievement, approvedTransfer: true }, assets).includes(achievement));
  assert.ok(!buildCertificateHtml({ ...view, achievement, approvedTransfer: true, documentType: "development_test" }, assets).includes(achievement));
});
