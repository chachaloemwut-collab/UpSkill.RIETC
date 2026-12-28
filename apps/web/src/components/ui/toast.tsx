"use client";
import { BrandSignal } from "@/components/brand/BrandActivity";
import type { BrandState } from "@/components/brand/states";
import * as React from "react";
import { MotionToaster, motionToast, type ToastTone } from "@/components/notify/MotionToaster";

/*
 * The app-wide toast. The `useToast()` API is unchanged for its callers; it now raises the motion toasts from
 * components/notify (stacked, swipe to dismiss, paused while hovered), so every page got the new look at once.
 */
interface Toast {
  title: string;
  description?: string;
  variant?: "default" | "success" | "destructive";
  brandState?: BrandState;
}

const tone: Record<NonNullable<Toast["variant"]>, ToastTone> = { default: "default", success: "success", destructive: "error" };
const raise = (t: Toast) =>
  motionToast({
    title: t.title,
    ...(t.description ? { description: t.description } : {}),
    tone: tone[t.variant ?? "default"],
    ...(t.brandState ? { icon: <BrandSignal state={t.brandState} broadcast className="size-6" /> } : {}),
  });

const ToastCtx = React.createContext<(t: Toast) => void>(raise);
export const useToast = () => React.useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <ToastCtx.Provider value={raise}>
      {children}
      <MotionToaster />
    </ToastCtx.Provider>
  );
}
