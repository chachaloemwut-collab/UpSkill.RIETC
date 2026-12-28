"use client";
import * as React from "react";
import { Check, Copy, X } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import "./motion-buttons.css";

/*
 * CopyButton (คัดลอก): copies text and turns into "คัดลอกแล้ว" for a moment, keeping its width so nothing jumps.
 * The bigger story buttons (submit, download, hold, slide, delete with undo, favorite, bell, enroll, share,
 * stepper) live in Progress.tsx, Confirm.tsx and Social.tsx.
 */

type BaseProps = Omit<ButtonProps, "onClick" | "children">;

function useTimer() {
  const id = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(id.current), []);
  return React.useCallback((fn: () => void, ms: number) => {
    clearTimeout(id.current);
    id.current = setTimeout(fn, ms);
  }, []);
}

/** Labels stacked in one grid cell: the button is as wide as the longest one, and only the active one shows. */
function Stack({ items, active }: { items: Record<string, React.ReactNode>; active: string }) {
  return (
    <span className="mb-stack">
      {Object.entries(items).map(([key, node]) => (
        <span key={key} data-on={key === active ? "true" : "false"} aria-hidden={key === active ? undefined : true}>
          {node}
        </span>
      ))}
    </span>
  );
}

/* ---------- Copy ---------- */
export interface CopyButtonProps extends BaseProps {
  /** The text to copy, or a function that returns it at click time. */
  text: string | (() => string);
  children?: React.ReactNode;
  copiedLabel?: React.ReactNode;
  failedLabel?: React.ReactNode;
  onCopied?: () => void;
  /** Called when the browser refuses the clipboard (some in-app browsers do). */
  onFailed?: () => void;
  /** Replaces the copy icon in the resting state, e.g. a share icon. */
  icon?: React.ReactNode;
}

export const CopyButton = React.forwardRef<HTMLButtonElement, CopyButtonProps>(
  ({ text, children = "คัดลอก", copiedLabel = "คัดลอกแล้ว", failedLabel = "คัดลอกไม่ได้", onCopied, onFailed, icon, variant = "outline", className, ...props }, ref) => {
    const [state, setState] = React.useState<"idle" | "copied" | "failed">("idle");
    const later = useTimer();
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(typeof text === "function" ? text() : text);
        setState("copied");
        onCopied?.();
      } catch {
        setState("failed");
        onFailed?.();
      }
      later(() => setState("idle"), 1800);
    };
    return (
      <Button ref={ref} variant={variant} className={cn("mb", state === "copied" && "text-success", className)} onClick={copy} {...props}>
        <Stack
          active={state}
          items={{
            idle: <>{icon ?? <Copy aria-hidden className="size-4" />}{children}</>,
            copied: <><Check aria-hidden className="mb-pop size-4" />{copiedLabel}</>,
            failed: <><X aria-hidden className="size-4" />{failedLabel}</>,
          }}
        />
        <span role="status" className="sr-only">{state === "copied" ? copiedLabel : state === "failed" ? failedLabel : ""}</span>
      </Button>
    );
  },
);
CopyButton.displayName = "CopyButton";
