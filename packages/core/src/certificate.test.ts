import { generateKeyPairSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  CERTIFICATE_CODE_RE,
  DEVELOPER_TEST_DOCUMENT_TYPE,
  canonicalJson,
  computeVisualDigest,
  formatStudyDurationTh,
  generateCertificateCode,
  isDeveloperTestCertificate,
  isDeveloperTestEmail,
  signCertificate,
  verifyCertificate,
  type CertificatePayload,
} from "./certificate.ts";

const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const priv = privateKey.export({ format: "der", type: "pkcs8" }).toString("base64url");
const pub = publicKey.export({ format: "der", type: "spki" }).toString("base64url");

const payload: CertificatePayload = {
  v: 1,
  code: "CERT-2026-7QK2-M9XA-4HTB",
  enrollmentId: "e1",
  userId: "u1",
  courseId: "c1",
  recipientName: "สมชาย ใจดี | admin",
  courseTitle: "พื้นฐาน TypeScript",
  instructorName: "ครูเอ",
  totalStudySec: 8100,
  quizScore: "92.50",
  verifiedCourse: true,
  issuedAt: "2026-11-13T03:00:00.123Z",
};
const { v: _v, ...record } = payload;

describe("certificate", () => {
  it("generates codes in the expected format", () => {
    for (let i = 0; i < 50; i++) expect(generateCertificateCode(2026)).toMatch(CERTIFICATE_CODE_RE);
  });

  it("canonical JSON is key-order independent", () => {
    expect(canonicalJson({ b: 1, a: [true, "x"] })).toBe(canonicalJson({ a: [true, "x"], b: 1 }));
  });

  it("round-trips sign/verify", () => {
    const signed = signCertificate(payload, "k1", priv);
    expect(verifyCertificate(signed, { k1: pub }, record)).toMatchObject({ ok: true });
  });

  it("round-trips a v2 credential with document metadata and expiry", () => {
    const v2 = { ...payload, v: 2 as const, documentName: "ใบรับรอง", documentType: "completion", expiresAt: "2027-11-13T03:00:00.123Z" };
    const { v: _version, ...v2Record } = v2;
    const signed = signCertificate(v2, "k1", priv);
    expect(verifyCertificate(signed, { k1: pub }, v2Record)).toMatchObject({ ok: true, payload: { v: 2, documentType: "completion" } });
  });

  it("round-trips a v3 credential with signer title, achievement and visual digest", () => {
    const v3 = { ...payload, v: 3 as const, documentName: "ใบรับรอง", documentType: "completion", expiresAt: null, signerTitle: "ผู้อำนวยการ", achievement: "ผ่านการอบรมและการประเมินตามเกณฑ์", visualDigest: "abc123def456" };
    const { v: _version, ...v3Record } = v3;
    const signed = signCertificate(v3, "k1", priv);
    expect(verifyCertificate(signed, { k1: pub }, v3Record)).toMatchObject({ ok: true, payload: { v: 3, visualDigest: "abc123def456" } });
  });

  it("computes a stable 12-hex visual digest", () => {
    const d = computeVisualDigest("สมชาย ใจดี", "พื้นฐาน TypeScript", "CERT-2026-AAAA-BBBB-CCCC");
    expect(d).toMatch(/^[0-9a-f]{12}$/);
    expect(computeVisualDigest("สมชาย ใจดี", "พื้นฐาน TypeScript", "CERT-2026-AAAA-BBBB-CCCC")).toBe(d);
    expect(computeVisualDigest("คนอื่น", "พื้นฐาน TypeScript", "CERT-2026-AAAA-BBBB-CCCC")).not.toBe(d);
  });

  it("round-trips a v4 program-level certificate", () => {
    const v4 = {
      ...payload, v: 4 as const, enrollmentId: null, courseId: null, programId: "p1", cohortId: "c1",
      documentName: "ใบประกาศนียบัตร", documentType: "program", expiresAt: null,
      signerTitle: null, achievement: "ผ่านการอบรมครบทุกวิชาบังคับของหลักสูตร", visualDigest: "fedcba987654",
    };
    const { v: _version, ...v4Record } = v4;
    const signed = signCertificate(v4, "k1", priv);
    expect(verifyCertificate(signed, { k1: pub }, v4Record)).toMatchObject({ ok: true, payload: { v: 4, programId: "p1" } });
  });

  it("detects a DB row edited after issuance", () => {
    const signed = signCertificate(payload, "k1", priv);
    expect(verifyCertificate(signed, { k1: pub }, { ...record, totalStudySec: 99999 })).toEqual({
      ok: false,
      reason: "RECORD_MISMATCH",
    });
  });

  it("detects a tampered payload", () => {
    const signed = signCertificate(payload, "k1", priv);
    const tampered = { ...signed, signedPayload: signed.signedPayload.replace("8100", "9100") };
    expect(verifyCertificate(tampered, { k1: pub }, record)).toEqual({ ok: false, reason: "BAD_SIGNATURE" });
  });

  it("rejects unknown key ids", () => {
    const signed = signCertificate(payload, "k1", priv);
    expect(verifyCertificate(signed, {}, record)).toEqual({ ok: false, reason: "UNKNOWN_KEY" });
  });

  it("identifies developer test certificates and developer email correctly", () => {
    expect(isDeveloperTestEmail("cha.chaloemwut@gmail.com")).toBe(true);
    expect(isDeveloperTestEmail("CHA.CHALOEMWUT@GMAIL.COM")).toBe(true);
    expect(isDeveloperTestEmail("  cha.chaloemwut@gmail.com  ")).toBe(true);
    expect(isDeveloperTestEmail("other@example.com")).toBe(false);
    expect(isDeveloperTestEmail(null)).toBe(false);

    expect(isDeveloperTestCertificate(DEVELOPER_TEST_DOCUMENT_TYPE)).toBe(true);
    expect(isDeveloperTestCertificate("completion")).toBe(false);
    expect(isDeveloperTestCertificate(null)).toBe(false);
  });

  it("round-trips a developer test certificate with test document type", () => {
    const testCert = {
      ...payload,
      v: 3 as const,
      documentName: "ใบประกาศนียบัตร (DEVELOPMENT TEST)",
      documentType: DEVELOPER_TEST_DOCUMENT_TYPE,
      expiresAt: null,
      signerTitle: "ผู้ดูแลระบบทดสอบ (Development / Integration Test)",
      achievement: "เอกสารทดสอบระบบ (TEST / DEVELOPMENT) — สำหรับทดสอบการออกและตรวจสอบใบประกาศนียบัตรเท่านั้น มิใช่การสำเร็จการศึกษาจริง",
      visualDigest: "test123dev45",
    };
    const { v: _version, ...testRecord } = testCert;
    const signed = signCertificate(testCert, "k1", priv);
    expect(verifyCertificate(signed, { k1: pub }, testRecord)).toMatchObject({
      ok: true,
      payload: { v: 3, documentType: "development_test", documentName: "ใบประกาศนียบัตร (DEVELOPMENT TEST)" },
    });
  });

  it("formats Thai durations", () => {
    expect(formatStudyDurationTh(8100)).toBe("2 ชั่วโมง");
    expect(formatStudyDurationTh(3599)).toBe("0 ชั่วโมง");
    expect(formatStudyDurationTh(3600)).toBe("1 ชั่วโมง");
    expect(formatStudyDurationTh(7199)).toBe("1 ชั่วโมง");
    expect(formatStudyDurationTh(600)).toBe("0 ชั่วโมง");
  });
});

it("keeps old signatures verifiable when rotating the active signing key", () => {
  const next = generateKeyPairSync("ed25519");
  const nextPrivate = next.privateKey.export({ format: "der", type: "pkcs8" }).toString("base64url");
  const nextPublic = next.publicKey.export({ format: "der", type: "spki" }).toString("base64url");
  const keys = { previous: pub, current: nextPublic };
  const old = signCertificate(payload, "previous", priv);
  const fresh = signCertificate(payload, "current", nextPrivate);
  expect(verifyCertificate(old, keys, record).ok).toBe(true);
  expect(verifyCertificate(fresh, keys, record).ok).toBe(true);
  expect(verifyCertificate(old, { current: nextPublic }, record).ok).toBe(false);
});
