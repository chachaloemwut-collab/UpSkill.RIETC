"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { shakeX } from "@/components/buttons/physics";
import "./fields.css";

export interface MotionInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "prefix"> {
  label: string;
  hint?: React.ReactNode;
  /** Shown in red under the field; the field gives a short shake each time a new error appears. */
  error?: string;
  /** Draws a tick at the end of the field when the value is known to be right. */
  valid?: boolean;
  /** Something inside the field before the text, e.g. an icon or "+66". */
  leading?: React.ReactNode;
  /** Something inside the field after the text. */
  trailing?: React.ReactNode;
  wrapperClassName?: string;
}

/**
 * A text field whose label lives inside it and floats up on a spring when the field is focused or filled. A line
 * grows across the bottom on focus, errors slide in under it with a shake, and a tick draws itself when `valid`.
 */
export const MotionInput = React.forwardRef<HTMLInputElement, MotionInputProps>(
  ({ label, hint, error, valid, leading, trailing, className, wrapperClassName, id, ...props }, ref) => {
    const auto = React.useId();
    const inputId = id ?? auto;
    const msgId = `${inputId}-msg`;
    const box = React.useRef<HTMLDivElement>(null);
    React.useEffect(() => {
      if (error) shakeX(box.current, 300);
    }, [error]);
    const state = error ? "error" : valid ? "ok" : undefined;
    return (
      <div className={cn("mf", wrapperClassName)} data-state={state}>
        <div ref={box} className="mf-box" data-leading={leading ? "" : undefined}>
          {leading && <span className="mf-leading">{leading}</span>}
          <input
            ref={ref}
            id={inputId}
            placeholder=" "
            aria-invalid={error ? true : undefined}
            aria-describedby={error || hint ? msgId : undefined}
            className={cn("mf-input", className)}
            {...props}
          />
          <label htmlFor={inputId} className="mf-label">{label}</label>
          <span aria-hidden className="mf-line" />
          {trailing && <span className="mf-trailing">{trailing}</span>}
          <svg aria-hidden viewBox="0 0 24 24" className="mf-ok" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 9 17l-5-5" pathLength={1} />
          </svg>
        </div>
        <p id={msgId} className="mf-msg" aria-live="polite">{error || hint}</p>
      </div>
    );
  },
);
MotionInput.displayName = "MotionInput";
