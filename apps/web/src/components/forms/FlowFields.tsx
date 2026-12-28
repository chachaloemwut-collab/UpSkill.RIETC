"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { haptic, shakeX, springs } from "@/components/buttons/physics";
import { replay, useSprings } from "@/components/buttons/shared";
import "./forms.css";

/* ---------- Consent with a reading bar ---------- */
export interface ConsentCardProps {
  name?: string;
  title: string;
  /** The notice itself. */
  children: React.ReactNode;
  /** Text next to the checkbox, e.g. "ข้าพเจ้าได้อ่านและยินยอม…". */
  agreeText: string;
  /** Keep the checkbox locked until the notice has been scrolled to the end. */
  mustRead?: boolean;
  version?: string;
  className?: string;
}

/**
 * ยินยอม (เช่น PDPA): the notice sits in a short scrolling box with a bar along its top that fills as it is read.
 * With `mustRead`, the checkbox unlocks (with a small bounce) once the end is reached. The box itself stays the
 * person's to tick.
 */
export function ConsentCard({ name = "pdpaConsent", title, children, agreeText, mustRead = false, version, className }: ConsentCardProps) {
  const [read, setRead] = React.useState(0);
  const [checked, setChecked] = React.useState(false);
  const done = read >= 0.98;
  const locked = mustRead && !done;
  return (
    <div className={cn("cc", className)} data-read={done || undefined}>
      <div className="cc-head">
        <strong>{title}</strong>
        {version && <span className="cc-version">ฉบับ {version}</span>}
      </div>
      <div className="cc-bar" aria-hidden style={{ "--p": read } as React.CSSProperties} />
      <div
        className="cc-body"
        tabIndex={0}
        role="region"
        aria-label={title}
        onScroll={(e) => {
          const el = e.currentTarget;
          const max = el.scrollHeight - el.clientHeight;
          setRead(max <= 0 ? 1 : Math.max(read, el.scrollTop / max));
        }}
        ref={(el) => {
          if (el && el.scrollHeight <= el.clientHeight && read < 1) setRead(1);
        }}
      >
        {children}
      </div>
      <label className="consent" data-on={checked || undefined} data-locked={locked || undefined}>
        <input type="checkbox" name={name} value={version ?? "on"} checked={checked} disabled={locked} onChange={(e) => setChecked(e.currentTarget.checked)} required />
        <span className="consent-box" aria-hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5 10 17 19 7" pathLength={1} /></svg>
        </span>
        <span className="consent-text">{agreeText}</span>
      </label>
      {locked && <p className="mf-msg">เลื่อนอ่านให้จบก่อน แล้วจึงติ๊กยินยอมได้</p>}
    </div>
  );
}

/* ---------- Multi-step form ---------- */
export interface Step {
  title: string;
  content: React.ReactNode;
}
export interface StepFormProps {
  steps: Step[];
  /** Called on the last step's button; receives the form data. The form itself is a normal <form>. */
  onFinish: (data: FormData) => void | Promise<void>;
  finishLabel?: string;
  className?: string;
}

/**
 * ฟอร์มหลายขั้น: the progress line grows on a spring and each finished step's dot turns into a tick. ถัดไป checks
 * the fields on this step first (the browser's own required/pattern rules); if one is missing the step shakes and
 * the field is focused. Steps slide in from the side they come from. All steps stay in one form, so nothing typed
 * is lost when going back.
 */
export function StepForm({ steps, onFinish, finishLabel = "ส่งใบสมัคร", className }: StepFormProps) {
  const [at, setAt] = React.useState(0);
  const [dir, setDir] = React.useState<1 | -1>(1);
  const panes = React.useRef<HTMLDivElement>(null);
  const line = React.useRef<HTMLSpanElement>(null);
  const springs$ = useSprings();
  const shown = React.useRef(0);
  React.useEffect(() => {
    const l = line.current;
    const target = steps.length > 1 ? at / (steps.length - 1) : 1;
    if (l) springs$.run("p", shown.current, target, (p) => { shown.current = p; l.style.scale = `${Math.max(0, p)} 1`; }, springs.snappy);
  }, [at, steps.length, springs$]);

  const current = () => panes.current?.querySelector<HTMLElement>(`[data-step="${at}"]`);
  const check = () => {
    const pane = current();
    const bad = Array.from(pane?.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input, select, textarea") ?? []).find((el) => !el.disabled && !el.checkValidity());
    if (!bad) return true;
    haptic(30);
    shakeX(pane ?? null);
    bad.reportValidity();
    bad.focus();
    return false;
  };
  const go = (n: number) => {
    if (n > at && !check()) return;
    setDir(n > at ? 1 : -1);
    setAt(n);
    haptic(8);
    requestAnimationFrame(() => current()?.querySelector<HTMLElement>("input, select, textarea, button")?.focus({ preventScroll: true }));
  };

  return (
    <form
      className={cn("sf", className)}
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (!check()) return;
        await onFinish(new FormData(e.currentTarget));
      }}
    >
      <ol className="sf-steps">
        <span aria-hidden className="sf-line"><span ref={line} className="sf-line-fill" /></span>
        {steps.map((s, i) => (
          <li key={s.title} data-state={i < at ? "done" : i === at ? "now" : undefined} aria-current={i === at ? "step" : undefined}>
            <button type="button" className="sf-dot" onClick={() => i < at && go(i)} disabled={i >= at} aria-label={`${s.title}${i < at ? " (เสร็จแล้ว กดเพื่อกลับไปแก้)" : ""}`}>
              {i < at ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5 10 17 19 7" pathLength={1} /></svg>
              ) : (
                i + 1
              )}
            </button>
            <span className="sf-name">{s.title}</span>
          </li>
        ))}
      </ol>
      <div ref={panes} className="sf-panes" data-dir={dir}>
        {steps.map((s, i) => (
          <fieldset key={s.title} data-step={i} hidden={i !== at} className="sf-pane">
            <legend className="sr-only">{s.title}</legend>
            {s.content}
          </fieldset>
        ))}
      </div>
      <div className="sf-actions">
        {at > 0 && <button type="button" className="sf-back" onClick={() => go(at - 1)}>ย้อนกลับ</button>}
        {at < steps.length - 1 ? (
          <button type="button" className="sf-next" onClick={() => go(at + 1)}>ถัดไป</button>
        ) : (
          <button type="submit" className="sf-next">{finishLabel}</button>
        )}
      </div>
      <span role="status" className="sr-only">{`ขั้นที่ ${at + 1} จาก ${steps.length}: ${steps[at]?.title ?? ""}`}</span>
    </form>
  );
}

/* ---------- OTP ---------- */
export interface OtpFieldProps {
  name?: string;
  length?: number;
  onComplete?: (code: string) => void;
  /** Set when the code was rejected: the boxes shake and clear. */
  error?: string;
  label?: string;
  className?: string;
}

/**
 * รหัสยืนยัน: one box per digit. Each digit pops in; a pasted or auto-filled code drops into the boxes one after the
 * other; when the last digit lands the boxes ripple like a wave. A wrong code shakes the row and clears it.
 */
export function OtpField({ name = "code", length = 6, onComplete, error, label = "รหัสยืนยัน 6 หลัก", className }: OtpFieldProps) {
  const [digits, setDigits] = React.useState<string[]>(() => Array.from({ length }, () => ""));
  const row = React.useRef<HTMLDivElement>(null);
  const boxes = React.useRef<(HTMLInputElement | null)[]>([]);
  // A new error clears the boxes (adjusting state while rendering, as React recommends for prop changes)…
  const [seenError, setSeenError] = React.useState(error);
  if (error !== seenError) {
    setSeenError(error);
    if (error) setDigits(Array.from({ length }, () => ""));
  }
  // …and the row shakes and the first box takes the focus.
  React.useEffect(() => {
    if (!error) return;
    shakeX(row.current, 420);
    haptic(30);
    boxes.current[0]?.focus();
  }, [error]);

  const put = (start: number, text: string) => {
    const incoming = text.replace(/\D/g, "").split("");
    if (!incoming.length) {
      const cleared = [...digits];
      cleared[start] = "";
      setDigits(cleared);
      return;
    }
    const next = [...digits];
    incoming.slice(0, length - start).forEach((d, i) => {
      next[start + i] = d;
      // Stagger the pop so a pasted code visibly drops in box by box.
      setTimeout(() => replay(boxes.current[start + i], "data-pop"), i * 45);
    });
    setDigits(next);
    const end = Math.min(length - 1, start + incoming.length);
    boxes.current[end]?.focus();
    if (next.every(Boolean)) {
      setTimeout(() => replay(row.current, "data-wave"), incoming.length * 45);
      haptic(14);
      onComplete?.(next.join(""));
    }
  };

  return (
    <div className={cn("otp", className)}>
      <span className="otp-label" id={`${name}-label`}>{label}</span>
      <input type="hidden" name={name} value={digits.join("")} />
      <div ref={row} className="otp-row" role="group" aria-labelledby={`${name}-label`}>
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              boxes.current[i] = el;
            }}
            value={d}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            aria-label={`หลักที่ ${i + 1}`}
            className="otp-box"
            style={{ "--i": i } as React.CSSProperties}
            data-filled={d ? "" : undefined}
            maxLength={length}
            onChange={(e) => {
              const typed = e.currentTarget.value;
              // A box that already held a digit gets the new one typed after it.
              put(i, d && typed.length === 2 && typed.startsWith(d) ? typed.slice(1) : typed);
            }}
            onPaste={(e) => {
              e.preventDefault();
              put(i, e.clipboardData.getData("text"));
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !d && i > 0) {
                e.preventDefault();
                const next = [...digits];
                next[i - 1] = "";
                setDigits(next);
                boxes.current[i - 1]?.focus();
              } else if (e.key === "Backspace" && d) {
                e.preventDefault();
                const next = [...digits];
                next[i] = "";
                setDigits(next);
              } else if (e.key === "ArrowLeft" && i > 0) boxes.current[i - 1]?.focus();
              else if (e.key === "ArrowRight" && i < length - 1) boxes.current[i + 1]?.focus();
            }}
            onFocus={(e) => e.currentTarget.select()}
          />
        ))}
      </div>
      {error && <p className="mf-msg otp-error" role="alert">{error}</p>}
    </div>
  );
}
