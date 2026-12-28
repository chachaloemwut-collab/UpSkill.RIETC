"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { MotionInput } from "@/components/fields/MotionInput";
import "./forms.css";

/** Same rule as PASSWORD_POLICY in packages/infra/src/password.ts (length only, no forced character classes). */
export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;
const COMMON = ["123456", "password", "qwerty", "111111", "abc123", "iloveyou", "admin", "welcome", "000000", "upskill", "rietc"];

export interface PasswordCheck { long: boolean; longer: boolean; notCommon: boolean; noThai: boolean }
export function checkPassword(pw: string, email = ""): PasswordCheck {
  const len = [...pw].length;
  const lower = pw.toLowerCase();
  const local = email.split("@")[0]?.toLowerCase() ?? "";
  return {
    long: len >= PASSWORD_MIN && len <= PASSWORD_MAX,
    longer: len >= 16,
    notCommon: !!pw && !COMMON.some((c) => lower.includes(c)) && !(local.length > 3 && lower.includes(local)),
    noThai: !/[฀-๿]/.test(pw),
  };
}
/** 0..4: how strong the password looks. Only `long` is required by the system; the rest is advice. */
export function passwordScore(c: PasswordCheck, pw: string) {
  if (!pw) return 0;
  let s = c.long ? 2 : 1;
  if (c.longer) s++;
  if (c.notCommon && new Set(pw).size >= 8 && c.long) s++;
  return Math.min(4, s);
}
const WORDS = ["", "อ่อนมาก", "พอใช้", "ดี", "แข็งแรง"];

function Eye({ hidden }: { hidden: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="pw-eye" data-hidden={hidden || undefined} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" className="pw-pupil" />
      <path d="M4 4l16 16" pathLength={1} className="pw-slash" />
    </svg>
  );
}

export interface PasswordStrengthFieldProps {
  name?: string;
  label?: string;
  value?: string;
  onValueChange?: (v: string) => void;
  /** The email being registered, so the password isn't just the email name. */
  email?: string;
  error?: string;
  autoComplete?: string;
  className?: string;
}

/**
 * รหัสผ่าน: four bars fill on a spring as the password gets stronger, the word for its strength changes colour, and
 * each line of advice ticks itself off. Only the 12-character rule is required (the same rule as the server); the
 * other lines are advice. The eye morphs between show and hide. Typing Thai letters gets a gentle warning, since a
 * Thai keyboard left on is the usual cause of "my password doesn't work".
 */
export function PasswordStrengthField({ name = "password", label = "รหัสผ่าน", value, onValueChange, email, error, autoComplete = "new-password", className }: PasswordStrengthFieldProps) {
  const [inner, setInner] = React.useState("");
  const pw = value ?? inner;
  const [show, setShow] = React.useState(false);
  const c = checkPassword(pw, email);
  const score = passwordScore(c, pw);
  const set = (v: string) => {
    if (value === undefined) setInner(v);
    onValueChange?.(v);
  };
  return (
    <div className={cn("pw", className)} data-score={score}>
      <MotionInput
        name={name}
        label={label}
        type={show ? "text" : "password"}
        value={pw}
        onChange={(e) => set(e.currentTarget.value)}
        autoComplete={autoComplete}
        minLength={PASSWORD_MIN}
        maxLength={PASSWORD_MAX}
        required
        error={error}
        valid={c.long && c.noThai}
        trailing={
          <button type="button" className="pw-toggle" aria-label={show ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"} aria-pressed={show} onClick={() => setShow(!show)}>
            <Eye hidden={!show} />
          </button>
        }
      />
      <div className="pw-meter" aria-hidden>
        {[1, 2, 3, 4].map((i) => <i key={i} data-on={score >= i || undefined} />)}
      </div>
      <div className="pw-word" aria-live="polite">{pw ? `ความแข็งแรง: ${WORDS[score]}` : `อย่างน้อย ${PASSWORD_MIN} ตัวอักษร`}</div>
      <ul className="pw-list">
        <li data-ok={c.long || undefined}>ยาวอย่างน้อย {PASSWORD_MIN} ตัวอักษร (จำเป็น)</li>
        <li data-ok={c.longer || undefined}>ยาว 16 ตัวขึ้นไปจะเดายากขึ้นมาก เช่น ใช้หลายคำต่อกัน</li>
        <li data-ok={c.notCommon || undefined}>ไม่ใช่รหัสที่เดาง่าย หรือชื่อหน้าอีเมลของตัวเอง</li>
        {!c.noThai && <li data-warn>มีตัวอักษรไทยอยู่ แป้นพิมพ์อาจยังเป็นภาษาไทย</li>}
      </ul>
    </div>
  );
}

export interface AccountFieldsProps {
  defaultEmail?: string;
  errors?: Partial<Record<"email" | "password" | "confirm", string>>;
  className?: string;
}

/**
 * บัญชีผู้ใช้: email, password with the strength meter, and the confirmation. The confirmation shows a tick the moment
 * it matches; if it is left different, it shakes when the person moves on.
 */
export function AccountFields({ defaultEmail = "", errors = {}, className }: AccountFieldsProps) {
  const [email, setEmail] = React.useState(defaultEmail);
  const [pw, setPw] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [left, setLeft] = React.useState(false);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  const match = !!confirm && confirm === pw;
  return (
    <div className={cn("acf", className)}>
      <MotionInput name="email" type="email" label="อีเมล" value={email} onChange={(e) => setEmail(e.currentTarget.value)} autoComplete="email" inputMode="email" required error={errors.email} valid={emailOk} hint="ใช้เข้าสู่ระบบและรับรหัสยืนยัน" />
      <PasswordStrengthField value={pw} onValueChange={setPw} email={email} error={errors.password} />
      <MotionInput
        name="passwordConfirm"
        type="password"
        label="ยืนยันรหัสผ่าน"
        value={confirm}
        onChange={(e) => {
          setConfirm(e.currentTarget.value);
          setLeft(false);
        }}
        onBlur={() => setLeft(true)}
        autoComplete="new-password"
        required
        valid={match}
        error={errors.confirm ?? (left && confirm && !match ? "รหัสผ่านทั้งสองช่องยังไม่ตรงกัน" : undefined)}
      />
    </div>
  );
}
