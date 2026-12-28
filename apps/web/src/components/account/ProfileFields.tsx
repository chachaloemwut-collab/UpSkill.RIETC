"use client";
import Link from "next/link";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { ADULT_AGE, ELECTRONIC_SIGNATURE_STATEMENT, ageOn, type ProfileErrors, type ProfileInput } from "@upskill/core/profile";
import { Checkbox, Field, Input } from "@/components/ui";
import { NationalIdField, PhoneField, TITLE_TH_TO_EN, ThaiAddressField, ThaiBirthDateField, ThaiNameField, type NameValue } from "@/components/fields";
import { GuardianField } from "@/components/forms";

export type ProfileDefaults = Partial<Record<keyof ProfileInput, string>> & { nationalIdMasked?: string | null };

/** Reads the profile fields of a form rendered with <ProfileFields /> */
export function readProfile(f: FormData): ProfileInput {
  const s = (k: string) => String(f.get(k) ?? "");
  return {
    titleTh: s("titleTh"),
    firstNameTh: s("firstNameTh"),
    lastNameTh: s("lastNameTh"),
    titleEn: s("titleEn"),
    firstNameEn: s("firstNameEn"),
    lastNameEn: s("lastNameEn"),
    phone: s("phone"),
    birthDate: s("birthDate"),
    nationalId: s("nationalId"),
    addressLine: s("addressLine"),
    subdistrict: s("subdistrict"),
    district: s("district"),
    province: s("province"),
    postalCode: s("postalCode"),
    guardianName: s("guardianName") || null,
    guardianPhone: s("guardianPhone") || null,
    guardianConsent: f.get("guardianConsent") === "on",
  };
}

function Section({ title, description, hidden, children }: { title: string; description?: string; hidden?: boolean; children: React.ReactNode }) {
  // Hidden sections stay mounted so their values are still submitted (multi-step sign-up)
  return (
    <fieldset className={hidden ? "hidden" : "grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 rounded-lg border p-4"} aria-hidden={hidden || undefined}>
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      {description && <p className="-mt-2 text-xs text-muted-foreground">{description}</p>}
      {children}
    </fieldset>
  );
}

/** Which groups are visible. Hidden groups keep their inputs mounted (values survive between sign-up steps). */
export type ProfilePart = "identity" | "address";
export const PROFILE_PART_FIELDS: Record<ProfilePart, ReadonlyArray<keyof ProfileErrors>> = {
  identity: ["titleTh", "firstNameTh", "lastNameTh", "titleEn", "firstNameEn", "lastNameEn", "nationalId", "birthDate", "phone"],
  address: ["addressLine", "subdistrict", "district", "province", "postalCode", "guardianName", "guardianPhone", "guardianConsent"],
};

/**
 * Every member-profile input, grouped as on a Thai registration form. Errors come from validateProfile (core).
 * The inputs are the animated fields from components/fields and components/forms; each one submits the same input
 * names as before, so readProfile, the API and the database are unchanged.
 */
export function ProfileFields({
  defaults = {}, errors = {}, namesLocked = false, show,
}: { defaults?: ProfileDefaults; errors?: ProfileErrors; namesLocked?: boolean; show?: ProfilePart | "none" | undefined }) {
  const hide = (part: ProfilePart) => show !== undefined && show !== part;
  const [birthDate, setBirthDate] = useState(defaults.birthDate ?? "");
  const [nameTh, setNameTh] = useState<NameValue>({ title: defaults.titleTh ?? "", first: defaults.firstNameTh ?? "", last: defaults.lastNameTh ?? "" });
  const [nameEn, setNameEn] = useState<NameValue>({ title: defaults.titleEn ?? "", first: defaults.firstNameEn ?? "", last: defaults.lastNameEn ?? "" });
  const minor = /^\d{4}-\d{2}-\d{2}$/.test(birthDate) && ageOn(birthDate, new Date()) < ADULT_AGE;
  const hasId = !!defaults.nationalIdMasked;
  // Picking a Thai title fills the usual English one while the English title is still empty
  const changeTh = (next: NameValue) => {
    const en = TITLE_TH_TO_EN[next.title];
    if (en && next.title !== nameTh.title && !nameEn.title) setNameEn({ ...nameEn, title: en });
    setNameTh(next);
  };
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <Section title="ชื่อ-นามสกุล ภาษาไทย" description={namesLocked ? "ล็อกแล้วเพราะใช้พิมพ์บนวุฒิบัตร หากผิดกรุณาติดต่อผู้ดูแลระบบ" : "ตามบัตรประจำตัวประชาชน ใช้พิมพ์บนวุฒิบัตร"} hidden={hide("identity")}>
        <ThaiNameField lang="th" value={nameTh} onValueChange={changeTh} locked={namesLocked} errors={{ title: errors.titleTh, first: errors.firstNameTh, last: errors.lastNameTh }} />
      </Section>
      <Section title="ชื่อ-นามสกุล ภาษาอังกฤษ" description="ตามบัตรประจำตัวประชาชนหรือหนังสือเดินทาง" hidden={hide("identity")}>
        <ThaiNameField lang="en" value={nameEn} onValueChange={setNameEn} locked={namesLocked} errors={{ title: errors.titleEn, first: errors.firstNameEn, last: errors.lastNameEn }} />
      </Section>
      <Section title="ข้อมูลยืนยันตัวตนและการติดต่อ" hidden={hide("identity")}>
        {hasId ? (
          <Field label="เลขประจำตัวประชาชน" hint="บันทึกแล้ว แก้ไขไม่ได้">
            <Input value={defaults.nationalIdMasked ?? ""} readOnly className="font-mono" aria-label="เลขประจำตัวประชาชน (ซ่อนบางส่วน)" />
          </Field>
        ) : (
          <div className="grid gap-1">
            <NationalIdField required error={errors.nationalId} />
            <p className="text-xs text-muted-foreground">ใช้ตรวจว่าหนึ่งคนมีบัญชีเดียว ระบบเก็บแบบเข้ารหัส</p>
          </div>
        )}
        <ThaiBirthDateField defaultValue={defaults.birthDate ?? ""} onValueChange={setBirthDate} error={errors.birthDate} />
        <PhoneField required defaultValue={defaults.phone ?? ""} error={errors.phone} />
      </Section>
      <Section title="ที่อยู่ที่ติดต่อได้" hidden={hide("address")}>
        <ThaiAddressField
          hideTitle
          defaultValue={{ addressLine: defaults.addressLine ?? "", subdistrict: defaults.subdistrict ?? "", district: defaults.district ?? "", province: defaults.province ?? "", postalCode: defaults.postalCode ?? "" }}
          errors={{ addressLine: errors.addressLine, subdistrict: errors.subdistrict, district: errors.district, province: errors.province, postalCode: errors.postalCode }}
        />
      </Section>
      {minor && (
        <Section title="ความยินยอมของผู้ปกครอง" description={`ผู้สมัครอายุต่ำกว่า ${ADULT_AGE} ปี กรอกชื่อ-นามสกุลผู้ปกครอง และยืนยันว่าได้รับอนุญาตแล้ว`} hidden={hide("address")}>
          <GuardianField
            askRelation={false}
            defaultValue={{ name: defaults.guardianName ?? "", consent: !!defaults.guardianName }}
            errors={{ guardianName: errors.guardianName, guardianConsent: errors.guardianConsent }}
          />
          {/* not asked any more; a number saved by an older form is kept as it is */}
          <input type="hidden" name="guardianPhone" defaultValue={defaults.guardianPhone ?? ""} />
        </Section>
      )}
    </div>
  );
}

/** The legal effect of submitting, shown right above every submit button for an application */
export function ElectronicSignatureNotice() {
  return (
    <p className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm leading-relaxed text-foreground">
      <b className="font-semibold">โปรดทราบ</b> {ELECTRONIC_SIGNATURE_STATEMENT}
    </p>
  );
}

/** PDPA notice summary shown where the data is collected, with the full notice one click away */
export function PdpaNotice({ consentName = "pdpaConsent", error }: { consentName?: string; error?: string | undefined }) {
  return (
    <div className="grid gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4 text-primary" /> การคุ้มครองข้อมูลส่วนบุคคล (PDPA)</p>
      <p className="text-muted-foreground">
        ระบบนี้ดำเนินการภายใต้พระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA) ข้อมูลที่กรอกใช้เพื่อยืนยันตัวตน ตรวจสอบว่าหนึ่งคนมีบัญชีเดียว
        ติดต่อเรื่องการอบรม และออกวุฒิบัตรเท่านั้น เลขประจำตัวประชาชนถูกเข้ารหัสก่อนจัดเก็บ และไม่แสดงต่อผู้อื่น
        คุณขอเข้าถึง แก้ไข หรือขอลบข้อมูลได้ตามสิทธิของเจ้าของข้อมูล
      </p>
      <Link href="/privacy" target="_blank" className="w-fit font-medium text-primary underline-offset-4 hover:underline">อ่านประกาศความเป็นส่วนตัวฉบับเต็ม</Link>
      <div>
        <Checkbox name={consentName} required label="ข้าพเจ้าได้อ่านและรับทราบประกาศความเป็นส่วนตัว และยินยอมให้เก็บรวบรวม ใช้ และเปิดเผยข้อมูลส่วนบุคคลตามวัตถุประสงค์ที่ระบุ" />
        {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
      </div>
    </div>
  );
}
