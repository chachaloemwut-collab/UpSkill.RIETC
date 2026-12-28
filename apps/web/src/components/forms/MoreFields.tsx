"use client";
import * as React from "react";
import { THAI_PROVINCES } from "@upskill/core/profile";
import { cn } from "@/lib/utils";
import { MotionInput } from "@/components/fields/MotionInput";
import { PhoneField } from "@/components/fields/IdPhoneFields";
import { ThaiAddressField, type ThaiAddress } from "@/components/fields/ThaiAddressField";
import { Select } from "@/components/ui/smart-select";
import { haptic } from "@/components/buttons/physics";
import { ChoiceChips } from "./PeopleFields";
import "./forms.css";

/* ---------- Emergency contact ---------- */
const EMERGENCY_RELATIONS = ["บิดา", "มารดา", "คู่สมรส", "พี่น้อง", "ญาติ", "เพื่อน", "อื่น ๆ"];

export interface EmergencyContactValue { name: string; relation: string; phone: string }
export interface EmergencyContactFieldProps {
  /** Input names become `${prefix}Name`, `${prefix}Relation`, `${prefix}Phone`. Default "emergency". */
  prefix?: string;
  defaultValue?: Partial<EmergencyContactValue>;
  errors?: Partial<Record<keyof EmergencyContactValue, string>>;
  className?: string;
}

/**
 * ผู้ติดต่อฉุกเฉิน: name, how they are related (chips with a sliding pill) and a phone number that groups itself.
 * Nothing in the current database stores it yet; the inputs are named so a form can send them when it does.
 */
export function EmergencyContactField({ prefix = "emergency", defaultValue = {}, errors = {}, className }: EmergencyContactFieldProps) {
  const [name, setName] = React.useState(defaultValue.name ?? "");
  const [relation, setRelation] = React.useState(defaultValue.relation ?? "");
  return (
    <div className={cn("ecf", className)}>
      <MotionInput name={`${prefix}Name`} label="ชื่อ-นามสกุลผู้ติดต่อฉุกเฉิน" value={name} onChange={(e) => setName(e.currentTarget.value)} error={errors.name} valid={name.trim().split(/\s+/).length >= 2} maxLength={255} autoComplete="off" />
      <div className="gdf-rel">
        <span className="gdf-rel-label">เกี่ยวข้องเป็น</span>
        <ChoiceChips name={`${prefix}Relation`} label="ความเกี่ยวข้อง" options={EMERGENCY_RELATIONS} value={relation} onValueChange={setRelation} />
        {errors.relation && <p className="mf-msg text-destructive">{errors.relation}</p>}
      </div>
      <PhoneField name={`${prefix}Phone`} label="เบอร์โทรผู้ติดต่อฉุกเฉิน" defaultValue={defaultValue.phone ?? ""} error={errors.phone} />
    </div>
  );
}

/* ---------- Workplace ---------- */
const SECTORS = ["ภาครัฐ", "เอกชน", "รัฐวิสาหกิจ", "ธุรกิจส่วนตัว", "นักเรียน/นักศึกษา", "ยังไม่ได้ทำงาน"];
const NO_WORKPLACE = new Set(["นักเรียน/นักศึกษา", "ยังไม่ได้ทำงาน"]);

export interface WorkplaceValue { sector: string; organization: string; position: string; province: string }
export interface WorkplaceFieldProps {
  /** Input names become `${prefix}Sector`, `${prefix}Organization`, `${prefix}Position`, `${prefix}Province`. Default "work". */
  prefix?: string;
  defaultValue?: Partial<WorkplaceValue>;
  errors?: Partial<Record<keyof WorkplaceValue, string>>;
  className?: string;
}

/**
 * ข้อมูลการทำงาน/หน่วยงาน: pick the kind of work first; the organisation, position and province slide open only
 * when they apply (a student or someone not working yet skips them, and those inputs are not sent).
 */
export function WorkplaceField({ prefix = "work", defaultValue = {}, errors = {}, className }: WorkplaceFieldProps) {
  const [sector, setSector] = React.useState(defaultValue.sector ?? "");
  const [org, setOrg] = React.useState(defaultValue.organization ?? "");
  const [position, setPosition] = React.useState(defaultValue.position ?? "");
  const [province, setProvince] = React.useState(defaultValue.province ?? "");
  const asks = !!sector && !NO_WORKPLACE.has(sector);
  return (
    <div className={cn("wkf", className)}>
      <div className="gdf-rel">
        <span className="gdf-rel-label">ทำงานที่</span>
        <ChoiceChips name={`${prefix}Sector`} label="ประเภทงาน" options={SECTORS} value={sector} onValueChange={setSector} />
        {errors.sector && <p className="mf-msg text-destructive">{errors.sector}</p>}
      </div>
      <fieldset className="wkf-more" data-open={asks || undefined} disabled={!asks} inert={!asks}>
        <div className="wkf-more-inner">
          <MotionInput name={`${prefix}Organization`} label={sector === "ธุรกิจส่วนตัว" ? "ชื่อกิจการ" : "ชื่อหน่วยงาน/บริษัท"} value={org} onChange={(e) => setOrg(e.currentTarget.value)} error={errors.organization} valid={!!org.trim()} maxLength={255} autoComplete="organization" />
          <div className="wkf-grid">
            <MotionInput name={`${prefix}Position`} label="ตำแหน่ง" value={position} onChange={(e) => setPosition(e.currentTarget.value)} error={errors.position} valid={!!position.trim()} maxLength={120} autoComplete="organization-title" />
            <div className="adf-province" data-filled={province ? "" : undefined}>
              <span className="adf-province-label">จังหวัดที่ทำงาน</span>
              <Select name={`${prefix}Province`} value={province} onValueChange={(p: string) => setProvince(p)} placeholder="เลือกจังหวัด…" options={THAI_PROVINCES.map((p) => ({ value: p, label: p }))} />
              {errors.province && <p className="mf-msg text-destructive">{errors.province}</p>}
            </div>
          </div>
        </div>
      </fieldset>
    </div>
  );
}

/* ---------- Registered + current address ---------- */
export interface DualAddressFieldProps {
  defaultRegistered?: Partial<ThaiAddress>;
  defaultCurrent?: Partial<ThaiAddress>;
  /** Start with "same as registered" ticked (default: ticked when no current address is given). */
  defaultSame?: boolean;
  errors?: { registered?: Partial<Record<keyof ThaiAddress, string>>; current?: Partial<Record<keyof ThaiAddress, string>> };
  className?: string;
}

const KEYS: (keyof ThaiAddress)[] = ["addressLine", "subdistrict", "district", "province", "postalCode"];
const cap = (k: string) => `${k[0]!.toUpperCase()}${k.slice(1)}`;

/**
 * ที่อยู่ตามทะเบียนบ้านกับที่อยู่ปัจจุบัน: the registered address first, then a switch "ที่อยู่ปัจจุบันเหมือนทะเบียนบ้าน".
 * While it is on, the current-address block folds away into a one-line summary and the form sends the registered
 * address under the current-address names too; switching it off unfolds the block with its own values. Names:
 * registeredAddressLine … and currentAddressLine …, plus currentSameAsRegistered.
 */
export function DualAddressField({ defaultRegistered, defaultCurrent, defaultSame, errors = {}, className }: DualAddressFieldProps) {
  const [registered, setRegistered] = React.useState<ThaiAddress>({ addressLine: "", subdistrict: "", district: "", province: "", postalCode: "", ...defaultRegistered });
  const [same, setSame] = React.useState(defaultSame ?? !defaultCurrent);
  const summary = [registered.addressLine, registered.subdistrict && `ต.${registered.subdistrict}`, registered.district && `อ.${registered.district}`, registered.province && `จ.${registered.province}`, registered.postalCode].filter(Boolean).join(" ");
  return (
    <div className={cn("dua", className)}>
      <ThaiAddressField title="ที่อยู่ตามทะเบียนบ้าน" namePrefix="registered" defaultValue={defaultRegistered} onValueChange={setRegistered} errors={errors.registered} />
      <label className="dua-switch" data-on={same || undefined}>
        <input type="checkbox" role="switch" name="currentSameAsRegistered" checked={same} onChange={(e) => { setSame(e.currentTarget.checked); haptic(8); }} />
        <span className="dua-track" aria-hidden><span className="dua-knob" /></span>
        <span>ที่อยู่ปัจจุบันเหมือนทะเบียนบ้าน</span>
      </label>
      {same && KEYS.map((k) => <input key={k} type="hidden" name={`current${cap(k)}`} value={registered[k]} />)}
      <div className="dua-summary" data-on={(same && !!summary) || undefined} aria-live="polite">
        <div className="dua-summary-inner">{same && summary ? `ที่อยู่ปัจจุบัน: ${summary}` : ""}</div>
      </div>
      <fieldset className="dua-current" data-open={!same || undefined} disabled={same} inert={same}>
        <div className="dua-current-inner">
          <ThaiAddressField title="ที่อยู่ปัจจุบัน" namePrefix="current" defaultValue={defaultCurrent} errors={errors.current} />
        </div>
      </fieldset>
    </div>
  );
}
