"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { replay } from "@/components/buttons/shared";
import { useStoredValue } from "./storage";
import "./notify.css";

/* ---------- Count badge ---------- */
export interface CountBadgeProps {
  count: number;
  /** Above this shows "max+". */
  max?: number;
  /** A plain dot instead of a number. */
  dot?: boolean;
  /** What is being counted, for screen readers, e.g. "ข้อความใหม่". */
  label: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * ป้ายตัวเลข: sits on the corner of whatever it wraps. When the count goes up the badge pops and the new number
 * rolls in from below (from above when it goes down), and the thing underneath gives a small nudge so the eye
 * goes there. At zero it shrinks away rather than showing 0.
 */
export function CountBadge({ count, max = 99, dot, label, children, className }: CountBadgeProps) {
  const badge = React.useRef<HTMLSpanElement>(null);
  const host = React.useRef<HTMLSpanElement>(null);
  const [shown, setShown] = React.useState({ count, prev: count });
  if (shown.count !== count) setShown({ count, prev: shown.count });
  const dir = count > shown.prev ? "up" : "down";
  React.useEffect(() => {
    if (count > 0 && count !== shown.prev) {
      replay(badge.current, "data-pop");
      if (count > shown.prev) replay(host.current, "data-nudge");
    }
  }, [count, shown.prev]);
  const text = count > max ? `${max}+` : String(count);
  return (
    <span ref={host} className={cn("cb", className)}>
      {children}
      <span ref={badge} className="cb-badge" data-dot={dot || undefined} data-zero={count <= 0 || undefined} aria-label={`${count} ${label}`} role="status">
        {!dot && (
          <span className="cb-roll" key={text} data-dir={dir} aria-hidden>
            {text}
          </span>
        )}
      </span>
    </span>
  );
}

/* ---------- Presence dot ---------- */
export type Presence = "online" | "away" | "busy" | "offline";
const presenceText: Record<Presence, string> = { online: "ออนไลน์", away: "ไม่อยู่ชั่วคราว", busy: "ไม่ว่าง", offline: "ออฟไลน์" };

/**
 * จุดสถานะ: online sends out a slow ring like a heartbeat, away is a half moon, busy a bar, offline a hollow ring.
 * Each one says its status in words for screen readers. Changing status cross-fades with a small pop.
 */
export function PresenceDot({ status, children, className }: { status: Presence; children?: React.ReactNode; className?: string }) {
  return (
    <span className={cn("pd", className)}>
      {children}
      <span className="pd-dot" data-status={status} key={status} role="img" aria-label={presenceText[status]} title={presenceText[status]} />
    </span>
  );
}

/* ---------- Announcement banner ---------- */
export interface AnnouncementBannerProps {
  /** Change the id when the message changes, so people who closed the old one see the new one. */
  id: string;
  tone?: "info" | "warning" | "success";
  children: React.ReactNode;
  action?: React.ReactNode;
  /** Remember the close on this device. Default true. */
  remember?: boolean;
  className?: string;
}

/**
 * แบนเนอร์ประกาศ: unrolls from the top edge the first time it shows. Closing it folds it up (the page below slides
 * up with it rather than jumping) and, with `remember`, it stays closed on this device until its id changes.
 */
export function AnnouncementBanner({ id, tone = "info", children, action, remember = true, className }: AnnouncementBannerProps) {
  const [closedStored, setClosedStored] = useStoredValue(`upskill.banner.${id}`);
  const [closing, setClosing] = React.useState(false);
  const [closedHere, setClosedHere] = React.useState(false);
  if ((remember && closedStored === "closed") || closedHere) return null;
  return (
    <div
      className={cn("anb", className)}
      data-tone={tone}
      data-closing={closing || undefined}
      role="region"
      aria-label="ประกาศ"
      onTransitionEnd={(e) => {
        if (e.target !== e.currentTarget || !closing) return;
        if (remember) setClosedStored("closed");
        setClosedHere(true);
      }}
    >
      <div className="anb-inner">
        <span className="anb-icon" aria-hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 10v4a1 1 0 0 0 1 1h2l5 4V5L7 9H5a1 1 0 0 0-1 1Z" />
            <path className="anb-wave" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />
          </svg>
        </span>
        <div className="anb-text">{children}</div>
        {action}
        <button type="button" className="anb-close" aria-label="ปิดประกาศ" onClick={() => setClosing(true)}>
          <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
        </button>
      </div>
    </div>
  );
}
