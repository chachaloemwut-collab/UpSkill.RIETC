"use client";
import * as React from "react";
import { ArrowRight } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { prefersReducedMotion, useRipple } from "@/components/ui/motion";
import { cn } from "@/lib/utils";
import "./motion-buttons.css";

/*
 * MotionButton = the system <Button> plus one small motion effect. Everything else (variant, size, loading,
 * disabled, focus ring, touch size) is the same Button, so a page can switch one button at a time.
 *
 *   <MotionButton effect="nudge">ถัดไป</MotionButton>
 *   <MotionButton effect="sweep" variant="outline">ดูรายละเอียด</MotionButton>
 *
 * Effects (all show on mouse hover and on keyboard focus; none of them hide the label):
 *   sweep   สีไล่เต็ม     the primary color fills an outline button from the left
 *   trace   เส้นวิ่งรอบ   a primary line runs around the edge
 *   gleam   แสงวาบ       a band of light passes across once
 *   lift    ยกลอย        rises with a colored shadow, presses back down
 *   ripple  คลื่นน้ำ       a ripple spreads from where it was pressed
 *   pulse   วงเรือง       a ring breathes out while pointed at or focused
 *   nudge   ลูกศรขยับ     a trailing arrow steps forward (for "next" or "go" actions)
 *   roll    ข้อความหมุน   the label rolls up and comes back from below
 *   magnet  ดูดตามเมาส์   leans toward a mouse pointer (touch and reduced motion: no movement)
 *
 * Use one effect per button, and keep the strong ones (pulse, gleam) for the one main action on a screen.
 */
export const motionEffects = ["sweep", "trace", "gleam", "lift", "ripple", "pulse", "nudge", "roll", "magnet"] as const;
export type MotionEffect = (typeof motionEffects)[number];

const effectClass: Record<MotionEffect, string> = {
  sweep: "mb mb-clip mb-sweep",
  trace: "mb mb-trace",
  gleam: "mb mb-clip mb-gleam",
  lift: "mb mb-lift",
  ripple: "mb mb-clip",
  pulse: "mb mb-pulse",
  nudge: "mb mb-nudge",
  roll: "mb mb-roll",
  magnet: "mb mb-magnet",
};

export interface MotionButtonProps extends ButtonProps {
  effect: MotionEffect;
  /** Strength of the magnet effect: how far (as a share of the pointer offset) the button follows. */
  magnetStrength?: number;
}

function setRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as React.RefObject<T | null>).current = node;
    }
  };
}

export const MotionButton = React.forwardRef<HTMLButtonElement, MotionButtonProps>(
  ({ effect, magnetStrength = 0.25, className, children, onPointerDown, onPointerMove, onPointerLeave, variant, ...props }, ref) => {
    const own = React.useRef<HTMLButtonElement>(null);
    const ripple = useRipple();

    const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
      if (effect === "ripple" && !prefersReducedMotion()) ripple.bind.onPointerDown(e);
      onPointerDown?.(e);
    };
    const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
      const el = own.current;
      if (effect === "magnet" && el && e.pointerType === "mouse" && !prefersReducedMotion()) {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * magnetStrength}px, ${(e.clientY - r.top - r.height / 2) * magnetStrength}px)`;
      }
      onPointerMove?.(e);
    };
    const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
      if (effect === "magnet" && own.current) own.current.style.transform = "";
      onPointerLeave?.(e);
    };

    let content: React.ReactNode = children;
    if (effect === "nudge") {
      content = (
        <>
          {children}
          <ArrowRight aria-hidden className="mb-arrow size-4" />
        </>
      );
    } else if (effect === "roll") {
      content = (
        <span className="mb-roll-track">
          <span>{children}</span>
          <span aria-hidden>{children}</span>
        </span>
      );
    } else if (effect === "trace") {
      content = (
        <>
          {children}
          <svg aria-hidden className="mb-trace-line">
            <rect x="0" y="0" width="100%" height="100%" rx="10" ry="10" pathLength={100} />
          </svg>
        </>
      );
    } else if (effect === "ripple") {
      content = (
        <>
          {children}
          {ripple.ripples}
        </>
      );
    }

    return (
      <Button
        ref={setRefs(ref, own)}
        variant={variant ?? (effect === "sweep" || effect === "trace" ? "outline" : "default")}
        className={cn(effectClass[effect], className)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        {...props}
      >
        {content}
      </Button>
    );
  },
);
MotionButton.displayName = "MotionButton";
