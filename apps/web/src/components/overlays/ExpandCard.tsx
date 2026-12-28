"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { OriginSheet } from "./OriginSheet";
import "./overlays.css";

export interface ExpandCardProps {
  /** What the closed card shows. */
  children: React.ReactNode;
  /** The heading of the opened card (also the card's accessible name). */
  title: string;
  description?: string;
  /** What the opened card shows. */
  detail: React.ReactNode;
  className?: string;
}

/**
 * การ์ดที่ขยายเป็นหน้ารายละเอียด: tapping the card makes the card itself grow into the detail view (the card fades
 * out of the list as the panel leaves its exact spot), and closing shrinks the panel back into the same spot.
 * Built on OriginSheet, so Escape, the backdrop, focus and the phone layout behave the same way.
 */
export function ExpandCard({ children, title, description, detail, className }: ExpandCardProps) {
  const [open, setOpen] = React.useState(false);
  const card = React.useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={card} type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={title} data-open={open || undefined} className={cn("xcard", className)} onClick={() => setOpen(true)}>
        {children}
      </button>
      <OriginSheet open={open} onOpenChange={setOpen} originRef={card} title={title} description={description} variant="expand">
        {detail}
      </OriginSheet>
    </>
  );
}
