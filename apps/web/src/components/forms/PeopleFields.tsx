"use client";
import * as React from "react";
import { GUARDIAN_CONSENT_TEXT } from "@upskill/core/profile";
import { cn } from "@/lib/utils";
import { MotionInput } from "@/components/fields/MotionInput";
import { PhoneField } from "@/components/fields/IdPhoneFields";
import { QuantityStepper } from "@/components/buttons/Social";
import { springs } from "@/components/buttons/physics";
import { useSprings } from "@/components/buttons/shared";
import "./forms.css";

/** Chips with a pill that slides to the chosen one (a radio group under the hood). */
export function ChoiceChips({ name, options, value, onValueChange, label, className }: { name?: string; options: string[]; value: string; onValueChange: (v: string) => void; label: string; className?: string }) {
  const box = React.useRef<HTMLDivElement>(null);
  const pill = React.useRef<HTMLSpanElement>(null);
  const pos = React.useRef({ x: 0, y: 0, w: 0, h: 0 });
  const springs$ = useSprings();
  React.useLayoutEffect(() => {
    const p = pill.current;
    const t = box.current?.querySelector<HTMLElement>(`[data-chip="${CSS.escape(value)}"]`);
    if (!p) return;
    if (!t) {
      p.style.opacity = "0";
      return;
    }
    const to = { x: t.offsetLeft, y: t.offsetTop, w: t.offsetWidth, h: t.offsetHeight };
    const from = pos.current.w ? { ...pos.current } : to;
    p.style.opacity = "1";
    p.style.height = `${to.h}px`;
    p.style.translate = `${from.x}px ${to.y}px`;
    springs$.run("x", from.x, to.x, (x) => { pos.current = { ...to, x }; p.style.translate = `${x}px ${to.y}px`; }, springs.snappy);
    springs$.run("w", from.w, to.w, (w) => (p.style.width = `${w}px`), springs.snappy);
  }, [value, springs$]);
  return (
    <div ref={box} role="radiogroup" aria-label={label} className={cn("chips", className)}>
      {name && <input type="hidden" name={name} value={value} />}
      <span ref={pill} aria-hidden className="chips-pill" />
      {options.map((o) => (
        <button key={o} type="button" role="radio" aria-checked={value === o} data-chip={o} className="chips-item" onClick={() => onValueChange(o)}>
          {o}
        </button>
      ))}
    </div>
  );
}

/* ---------- Guardian ---------- */
const RELATIONS = ["บิดา", "มารดา", "ผู้ปกครอง", "อื่น ๆ"];

export interface GuardianFieldProps {
  defaultValue?: { name?: string; relation?: string; phone?: string; consent?: boolean };
  errors?: Partial<Record<"guardianName" | "guardianConsent", string>>;
  /** Ask for the guardian's phone (the current application form no longer does). */
  askPhone?: boolean;
  /** Ask how they are related (sent as guardianRelation). The current application form doesn't store it. */
  askRelation?: boolean;
  className?: string;
}

/**
 * ผู้ปกครอง: name, how they are related (chips), optional phone, and the consent box with the system's own consent
 * wording. The consent box lights up and ticks when checked. Uses the same names as ProfileFields
 * (guardianName, guardianConsent); the relation goes in guardianRelation.
 */
export function GuardianField({ defaultValue = {}, errors = {}, askPhone = false, askRelation = true, className }: GuardianFieldProps) {
  const [relation, setRelation] = React.useState(defaultValue.relation ?? "");
  const [consent, setConsent] = React.useState(!!defaultValue.consent);
  const [name, setName] = React.useState(defaultValue.name ?? "");
  return (
    <div className={cn("gdf", className)}>
      <MotionInput name="guardianName" label="ชื่อ-นามสกุลผู้ปกครอง" hint="เช่น นางสมศรี ใจดี" value={name} onChange={(e) => setName(e.currentTarget.value)} error={errors.guardianName} valid={name.trim().split(/\s+/).length >= 2} maxLength={255} required />
      {askRelation && (
        <div className="gdf-rel">
          <span className="gdf-rel-label">เกี่ยวข้องเป็น</span>
          <ChoiceChips name="guardianRelation" label="ความเกี่ยวข้องกับผู้สมัคร" options={RELATIONS} value={relation} onValueChange={setRelation} />
        </div>
      )}
      {askPhone && <PhoneField name="guardianPhone" label="เบอร์โทรผู้ปกครอง" defaultValue={defaultValue.phone} />}
      <label className="consent" data-on={consent || undefined} data-error={errors.guardianConsent ? "" : undefined}>
        <input type="checkbox" name="guardianConsent" checked={consent} onChange={(e) => setConsent(e.currentTarget.checked)} required />
        <span className="consent-box" aria-hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5 10 17 19 7" pathLength={1} /></svg>
        </span>
        <span className="consent-text">{GUARDIAN_CONSENT_TEXT}</span>
      </label>
      {errors.guardianConsent && <p className="mf-msg consent-error text-destructive">{errors.guardianConsent}</p>}
    </div>
  );
}

/* ---------- Education ---------- */
const LEVELS = ["มัธยมต้น", "มัธยมปลาย", "ปวช.", "ปวส.", "ปริญญาตรี", "อื่น ๆ"];

export interface EducationValue { school: string; level: string; major: string; year: number }
export interface EducationFieldProps {
  /** Prefix for the input names, e.g. "education" → educationSchool, educationLevel… */
  prefix?: string;
  defaultValue?: Partial<EducationValue>;
  onValueChange?: (v: EducationValue) => void;
  className?: string;
}

/**
 * ประวัติการศึกษา: school, level (chips), field of study (hidden for levels that have none), and the year of study on
 * a stepper. Picking ปวช. or ปวส. opens the field-of-study box with a spring and sets the year range to fit.
 */
export function EducationField({ prefix = "education", defaultValue = {}, onValueChange, className }: EducationFieldProps) {
  const [v, setV] = React.useState<EducationValue>({ school: "", level: "", major: "", year: 1, ...defaultValue });
  const set = (patch: Partial<EducationValue>) => {
    const next = { ...v, ...patch };
    setV(next);
    onValueChange?.(next);
  };
  const hasMajor = ["ปวช.", "ปวส.", "ปริญญาตรี", "อื่น ๆ"].includes(v.level);
  const maxYear = v.level === "ปวช." || v.level === "มัธยมต้น" || v.level === "มัธยมปลาย" ? 3 : v.level === "ปวส." ? 2 : 6;
  const field = (s: string) => `${prefix}${s}`;
  return (
    <div className={cn("edf", className)}>
      <MotionInput name={field("School")} label="สถานศึกษา" value={v.school} onChange={(e) => set({ school: e.currentTarget.value })} valid={!!v.school.trim()} maxLength={200} />
      <div className="gdf-rel">
        <span className="gdf-rel-label">ระดับ</span>
        <ChoiceChips name={field("Level")} label="ระดับการศึกษา" options={LEVELS} value={v.level} onValueChange={(level) => set({ level, year: Math.min(v.year, level === "ปวส." ? 2 : 3) })} />
      </div>
      <div className="fold" data-open={hasMajor || undefined}>
        <div className="fold-inner">
          <MotionInput name={field("Major")} label="สาขาวิชา" value={v.major} onChange={(e) => set({ major: e.currentTarget.value })} valid={!!v.major.trim()} maxLength={200} tabIndex={hasMajor ? 0 : -1} />
        </div>
      </div>
      <div className="edf-year">
        <span>ชั้นปีที่</span>
        <input type="hidden" name={field("Year")} value={v.year} />
        <QuantityStepper label="ชั้นปี" value={v.year} min={1} max={maxYear} onValueChange={(year) => set({ year })} />
      </div>
    </div>
  );
}
