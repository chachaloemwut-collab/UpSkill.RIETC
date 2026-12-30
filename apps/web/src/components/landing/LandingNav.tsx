"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { ThemeToggle, buttonClass } from "@/components/ui";
import { cn } from "@/lib/utils";
import styles from "./landing.module.css";

const LINKS = [
  { href: "#how", label: "เรียนอย่างไร" },
  { href: "#courses", label: "หลักสูตร" },
  { href: "#events", label: "รอบอบรม" },
  { href: "#verify", label: "ตรวจสอบเอกสาร" },
];
const SECTIONS = LINKS.map((l) => l.href.slice(1));

/** Sticky frosted sky-mint navbar: scroll-aware shadow, active-section pill highlight, and mobile menu. */
export function LandingNav({ hasEvents }: { hasEvents: boolean }) {
  const links = hasEvents ? LINKS : LINKS.map((link) => (link.href === "#events" ? { ...link, href: "/programs" } : link));
  const [activeHash, setActiveHash] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
      let active = "";
      for (const id of SECTIONS) {
        const rect = document.getElementById(id)?.getBoundingClientRect();
        if (rect && rect.top <= 130 && rect.bottom >= 130) active = `#${id}`;
      }
      setActiveHash(active);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={cn(styles.navHeader, scrolled && styles.navScrolled)}>
      <nav className="mx-auto flex h-16 max-w-[71rem] items-center gap-2 px-4 sm:px-6">
        <BrandLogo mode="mark" className="sm:hidden" />
        <BrandLogo mode="unfold" className="hidden sm:inline-flex" />
        <div className="ml-5 hidden items-center gap-1 lg:flex">
          {links.map((l) => {
            const isActive = activeHash === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-sm font-medium transition-all",
                  isActive
                    ? "bg-emerald-500/15 font-semibold text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300"
                    : "text-slate-700 hover:bg-sky-500/12 hover:text-sky-700 dark:text-slate-200 dark:hover:bg-sky-400/15 dark:hover:text-sky-300",
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </div>
        <div className="flex-1" />
        <ThemeToggle />
        <Link
          href="/login"
          className={buttonClass(
            "ghost",
            "sm",
            "hidden rounded-full px-3.5 text-sky-900 hover:bg-sky-500/12 dark:text-sky-100 sm:inline-flex",
          )}
        >
          เข้าสู่ระบบ
        </Link>
        <Link
          href="/register"
          className="inline-flex h-9 items-center justify-center rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 px-4 text-sm font-semibold text-white shadow-[0_3px_0_#0a7b64] transition-transform hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5"
        >
          สมัครสมาชิก
        </Link>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="landing-mobile-menu"
          aria-label={open ? "ปิดเมนู" : "เปิดเมนู"}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-sky-900 transition-colors hover:bg-sky-500/12 dark:text-sky-100 lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {open && (
        <div
          id="landing-mobile-menu"
          className="animate-slide-up border-t border-sky-200/70 bg-white/95 backdrop-blur dark:border-sky-800/60 dark:bg-[#0b202b]/95 lg:hidden"
        >
          <div className="mx-auto grid max-w-[71rem] gap-1 px-4 py-3 sm:px-6">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-emerald-500/12 hover:text-emerald-700 dark:text-slate-100 dark:hover:text-emerald-300"
              >
                {l.label}
              </Link>
            ))}
            <Link href="/login" onClick={() => setOpen(false)} className={buttonClass("outline", "md", "mt-2 rounded-full sm:hidden")}>
              เข้าสู่ระบบ
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
