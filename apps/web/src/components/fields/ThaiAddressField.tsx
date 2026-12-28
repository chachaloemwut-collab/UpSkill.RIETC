"use client";
import * as React from "react";
import { THAI_PROVINCES } from "@upskill/core/profile";
import { provincesForPostalCode } from "@upskill/core/thai-postal";
import { Select } from "@/components/ui/smart-select";
import { flyTo } from "@/components/ui/motion";
import { cn } from "@/lib/utils";
import { haptic } from "@/components/buttons/physics";
import { MotionInput } from "./MotionInput";
import "./fields.css";

export interface ThaiAddress { addressLine: string; subdistrict: string; district: string; province: string; postalCode: string }
const EMPTY: ThaiAddress = { addressLine: "", subdistrict: "", district: "", province: "", postalCode: "" };
const KEYS: (keyof ThaiAddress)[] = ["addressLine", "subdistrict", "district", "province", "postalCode"];

export interface ThaiAddressFieldProps {
  defaultValue?: Partial<ThaiAddress>;
  onValueChange?: (v: ThaiAddress) => void;
  errors?: Partial<Record<keyof ThaiAddress, string>>;
  /** Leave out the heading when the surrounding section already has one. */
  hideTitle?: boolean;
  /** Heading text (default ที่อยู่ที่ติดต่อได้). */
  title?: string;
  /** Puts a prefix on the input names, e.g. "registered" gives registeredAddressLine, registeredProvince … */
  namePrefix?: string;
  className?: string;
}

/**
 * ที่อยู่: the usual five parts, with the same input names as ProfileFields. A ring in the corner fills as each part
 * is done. Typing the postal code suggests the province it belongs to (from the first two digits); tapping the
 * suggestion sends it flying into the province picker. The person can always pick another province.
 */
export function ThaiAddressField({ defaultValue, onValueChange, errors = {}, hideTitle = false, title = "ที่อยู่ที่ติดต่อได้", namePrefix, className }: ThaiAddressFieldProps) {
  const [v, setV] = React.useState<ThaiAddress>({ ...EMPTY, ...defaultValue });
  const n = (k: keyof ThaiAddress) => (namePrefix ? `${namePrefix}${k[0]!.toUpperCase()}${k.slice(1)}` : k);
  const provinceBox = React.useRef<HTMLDivElement>(null);
  const set = (patch: Partial<ThaiAddress>) => {
    const next = { ...v, ...patch };
    setV(next);
    onValueChange?.(next);
  };
  const done = KEYS.filter((k) => v[k].trim() && (k !== "postalCode" || /^\d{5}$/.test(v[k]))).length;
  const suggestions = provincesForPostalCode(v.postalCode).filter((p) => p !== v.province);
  const postalBad = v.postalCode.length === 5 && provincesForPostalCode(v.postalCode).length === 0;

  const take = async (province: string, chip: HTMLElement) => {
    const to = provinceBox.current;
    if (to) await flyTo(chip, to, { duration: 600 });
    haptic(10);
    set({ province });
  };

  return (
    <div className={cn("adf", className)}>
      <div className="adf-head">
        <span className="adf-title">{hideTitle ? "" : title}</span>
        <span className="adf-ring" data-full={done === 5 || undefined} aria-label={`กรอกแล้ว ${done} จาก 5 ช่อง`} style={{ "--p": done / 5 } as React.CSSProperties}>
          <svg viewBox="0 0 36 36" aria-hidden>
            <circle cx="18" cy="18" r="15" className="adf-ring-track" />
            <circle cx="18" cy="18" r="15" pathLength={100} className="adf-ring-bar" />
          </svg>
          <span>{done}/5</span>
        </span>
      </div>
      <MotionInput name={n("addressLine")} label="บ้านเลขที่ หมู่ ซอย ถนน" value={v.addressLine} onChange={(e) => set({ addressLine: e.currentTarget.value })} error={errors.addressLine} valid={!!v.addressLine.trim()} maxLength={255} required autoComplete="street-address" />
      <div className="adf-grid">
        <MotionInput name={n("subdistrict")} label="ตำบล/แขวง" value={v.subdistrict} onChange={(e) => set({ subdistrict: e.currentTarget.value })} error={errors.subdistrict} valid={!!v.subdistrict.trim()} maxLength={100} required />
        <MotionInput name={n("district")} label="อำเภอ/เขต" value={v.district} onChange={(e) => set({ district: e.currentTarget.value })} error={errors.district} valid={!!v.district.trim()} maxLength={100} required />
        <MotionInput name={n("postalCode")} label="รหัสไปรษณีย์" inputMode="numeric" value={v.postalCode} onChange={(e) => set({ postalCode: e.currentTarget.value.replace(/\D/g, "").slice(0, 5) })} error={errors.postalCode ?? (postalBad ? "ไม่พบรหัสไปรษณีย์ที่ขึ้นต้นแบบนี้" : undefined)} valid={/^\d{5}$/.test(v.postalCode) && !postalBad} maxLength={5} required autoComplete="postal-code" />
        <div ref={provinceBox} className="adf-province" data-filled={v.province ? "" : undefined}>
          <span className="adf-province-label">จังหวัด</span>
          <Select name={n("province")} value={v.province} onValueChange={(p: string) => set({ province: p })} placeholder="เลือกจังหวัด…" options={THAI_PROVINCES.map((p) => ({ value: p, label: p }))} />
          {errors.province && <p className="mf-msg text-destructive">{errors.province}</p>}
        </div>
      </div>
      <div className="adf-suggest" data-on={suggestions.length > 0 || undefined} aria-live="polite">
        <div className="adf-suggest-inner">
          {suggestions.length > 0 && <span>รหัสนี้อยู่ใน</span>}
          {suggestions.map((p) => (
            <button key={p} type="button" className="adf-chip" onClick={(e) => take(p, e.currentTarget)}>
              {p}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
