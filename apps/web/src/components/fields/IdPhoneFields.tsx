"use client";
import * as React from "react";
import { normalizeNationalId, normalizePhone } from "@upskill/core/profile";
import { cn } from "@/lib/utils";
import { haptic } from "@/components/buttons/physics";
import { replay } from "@/components/buttons/shared";
import { MotionInput } from "./MotionInput";
import "./fields.css";

const onlyDigits = (s: string) => s.replace(/\D/g, "");

/** 1-2345-67890-12-3 */
export function formatNationalId(digits: string) {
  const d = onlyDigits(digits).slice(0, 13);
  return [d.slice(0, 1), d.slice(1, 5), d.slice(5, 10), d.slice(10, 12), d.slice(12, 13)].filter(Boolean).join("-");
}

export interface NationalIdFieldProps {
  name?: string;
  label?: string;
  defaultValue?: string;
  onValueChange?: (digits: string, valid: boolean) => void;
  error?: string;
  required?: boolean;
  className?: string;
}

/**
 * เลขประจำตัวประชาชน: dashes appear by themselves as the digits go in, and thirteen marks under the field fill one
 * by one. On the 13th digit the check digit is worked out on the spot (the same mod-11 rule the server uses): the
 * last mark turns green with a tick, or the field shakes and says the number doesn't add up.
 */
export function NationalIdField({ name = "nationalId", label = "เลขประจำตัวประชาชน", defaultValue = "", onValueChange, error, required, className }: NationalIdFieldProps) {
  const [digits, setDigits] = React.useState(() => onlyDigits(defaultValue).slice(0, 13));
  const marks = React.useRef<HTMLSpanElement>(null);
  const full = digits.length === 13;
  const valid = full && normalizeNationalId(digits) !== null;
  const ownError = full && !valid ? "เลขไม่ถูกต้องตามหลักตรวจสอบ ลองดูบนบัตรอีกครั้ง" : undefined;

  const change = (raw: string) => {
    const d = onlyDigits(raw).slice(0, 13);
    if (d.length > digits.length) replay(marks.current?.children[d.length - 1], "data-pop");
    if (d.length === 13 && digits.length !== 13) haptic(normalizeNationalId(d) ? 14 : 30);
    setDigits(d);
    onValueChange?.(d, d.length === 13 && normalizeNationalId(d) !== null);
  };

  return (
    <div className={cn("idf", className)} data-valid={valid || undefined} data-wrong={(full && !valid) || undefined}>
      <input type="hidden" name={name} value={digits} />
      <MotionInput
        label={label}
        inputMode="numeric"
        autoComplete="off"
        className="font-mono tracking-wider"
        value={formatNationalId(digits)}
        onChange={(e) => change(e.currentTarget.value)}
        onPaste={(e) => {
          e.preventDefault();
          change(e.clipboardData.getData("text"));
        }}
        maxLength={17}
        required={required}
        error={error ?? ownError}
        valid={valid}
        hint={full ? undefined : `${digits.length}/13 หลัก`}
      />
      <span ref={marks} aria-hidden className="idf-marks">
        {Array.from({ length: 13 }, (_, i) => (
          <i key={i} data-on={i < digits.length || undefined} data-gap={i === 0 || i === 4 || i === 9 || i === 11 || undefined} />
        ))}
      </span>
    </div>
  );
}

/** 081-234-5678 for mobiles, 02-123-4567 for Bangkok lines. */
export function formatPhone(raw: string) {
  let d = onlyDigits(raw);
  if (d.startsWith("66")) d = `0${d.slice(2)}`;
  d = d.slice(0, 10);
  if (d.startsWith("02")) return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 9)].filter(Boolean).join("-");
  return [d.slice(0, 3), d.slice(3, 6), d.slice(6, 10)].filter(Boolean).join("-");
}

export interface PhoneFieldProps {
  name?: string;
  label?: string;
  defaultValue?: string;
  onValueChange?: (normalized: string | null) => void;
  error?: string;
  required?: boolean;
  className?: string;
}

/**
 * เบอร์โทรศัพท์: groups itself as it is typed, turns +66 into 0, and once the number is complete the handset icon
 * rings and a tick draws. The form gets the plain digits.
 */
export function PhoneField({ name = "phone", label = "เบอร์โทรศัพท์มือถือ", defaultValue = "", onValueChange, error, required, className }: PhoneFieldProps) {
  const [text, setText] = React.useState(() => formatPhone(defaultValue));
  const icon = React.useRef<SVGSVGElement>(null);
  const normalized = normalizePhone(text);
  const change = (raw: string) => {
    const next = formatPhone(raw);
    const was = normalizePhone(text);
    const now = normalizePhone(next);
    if (now && !was) {
      replay(icon.current, "data-ring");
      haptic(12);
    }
    setText(next);
    onValueChange?.(now);
  };
  return (
    <div className={cn("phf", className)}>
      <input type="hidden" name={name} value={normalized ?? onlyDigits(text)} />
      <MotionInput
        label={label}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        value={text}
        onChange={(e) => change(e.currentTarget.value)}
        required={required}
        error={error}
        valid={!!normalized}
        maxLength={14}
        leading={
          <svg ref={icon} viewBox="0 0 24 24" className="phf-icon" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 4h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.1 6.1l1.4-2.3L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z" />
          </svg>
        }
      />
    </div>
  );
}
