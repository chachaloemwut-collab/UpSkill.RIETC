"use client";
import * as React from "react";
import { ADULT_AGE, ageOn } from "@upskill/core/profile";
import { RollingNumber } from "@/components/ui/motion";
import { cn } from "@/lib/utils";
import "./fields.css";

const MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();
const pad = (n: number) => String(n).padStart(2, "0");

export interface ThaiBirthDateFieldProps {
  name?: string;
  label?: string;
  /** ISO date, yyyy-mm-dd. */
  defaultValue?: string;
  onValueChange?: (iso: string) => void;
  /** Show the age and the guardian notice under the field. */
  showAge?: boolean;
  error?: string;
  className?: string;
}

/**
 * วันเกิด: day, Thai month name and Buddhist-era year as three pickers (on phones they open the system's wheel). The
 * day list follows the month, so 31 กุมภาพันธ์ can't be picked and 29 กุมภาพันธ์ appears only in leap years. Once
 * complete, the age rolls into place and, under 20, a notice slides in that a guardian's consent will be needed.
 * The form receives a plain ISO date (ค.ศ.).
 */
export function ThaiBirthDateField({ name = "birthDate", label = "วันเกิด", defaultValue = "", onValueChange, showAge = true, error, className }: ThaiBirthDateFieldProps) {
  const init = /^(\d{4})-(\d{2})-(\d{2})$/.exec(defaultValue);
  const [d, setD] = React.useState(init ? Number(init[3]) : 0);
  const [m, setM] = React.useState(init ? Number(init[2]) : 0);
  const [y, setY] = React.useState(init ? Number(init[1]) : 0);
  const base = React.useId();
  const now = new Date();
  const thisYear = now.getFullYear();
  const years = Array.from({ length: 101 }, (_, i) => thisYear - i);
  const maxDay = y && m ? daysIn(y, m) : 31;
  const day = Math.min(d, maxDay);
  const iso = y && m && day ? `${y}-${pad(m)}-${pad(day)}` : "";
  const inFuture = !!iso && iso > `${thisYear}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const age = iso && !inFuture ? ageOn(iso, now) : null;

  const update = (nd: number, nm: number, ny: number) => {
    const md = ny && nm ? daysIn(ny, nm) : 31;
    const fixed = Math.min(nd, md);
    setD(fixed);
    setM(nm);
    setY(ny);
    onValueChange?.(ny && nm && fixed ? `${ny}-${pad(nm)}-${pad(fixed)}` : "");
  };

  return (
    <fieldset className={cn("bd", className)} data-state={error || inFuture ? "error" : age !== null ? "ok" : undefined}>
      <legend className="bd-legend">{label}</legend>
      <input type="hidden" name={name} value={inFuture ? "" : iso} />
      <div className="bd-row">
        <label className="bd-pick">
          <span className="sr-only">วันที่</span>
          <select id={`${base}-d`} value={day || ""} onChange={(e) => update(Number(e.currentTarget.value), m, y)} required aria-invalid={error ? true : undefined}>
            <option value="" disabled>วัน</option>
            {Array.from({ length: maxDay }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
          </select>
        </label>
        <label className="bd-pick bd-month">
          <span className="sr-only">เดือน</span>
          <select value={m || ""} onChange={(e) => update(d, Number(e.currentTarget.value), y)} required>
            <option value="" disabled>เดือน</option>
            {MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
          </select>
        </label>
        <label className="bd-pick">
          <span className="sr-only">ปี พ.ศ.</span>
          <select value={y || ""} onChange={(e) => update(d, m, Number(e.currentTarget.value))} required>
            <option value="" disabled>ปี พ.ศ.</option>
            {years.map((yr) => <option key={yr} value={yr}>{yr + 543}</option>)}
          </select>
        </label>
      </div>
      {showAge && (
        <div className="bd-age" data-on={age !== null || undefined} aria-live="polite">
          {age !== null && <>อายุ <RollingNumber value={age} /> ปี</>}
        </div>
      )}
      <div className="bd-notice" data-on={(age !== null && age < ADULT_AGE) || undefined}>
        <div className="bd-notice-inner">อายุต่ำกว่า {ADULT_AGE} ปี ต้องมีความยินยอมจากผู้ปกครองตอนสมัคร</div>
      </div>
      {(error || inFuture) && <p className="mf-msg bd-error text-destructive">{error ?? "วันเกิดอยู่ในอนาคต ตรวจปีอีกครั้ง"}</p>}
    </fieldset>
  );
}
