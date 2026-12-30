import Link from "next/link";
import { ArrowRight, Award, BookOpen, CalendarDays, ClipboardList, Library, LogIn, Settings, Users } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";

export function AppHome({ role, name }: { role?: string; name?: string }) {
  const tasks = [
    { href: role ? "/my-courses" : "/courses", title: role ? "หลักสูตรของฉัน" : "ค้นหาหลักสูตร", icon: BookOpen, tone: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
    { href: "/programs", title: "รอบอบรม", icon: CalendarDays, tone: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
    { href: role ? "/certificates" : "/verify", title: role ? "วุฒิบัตรของฉัน" : "ตรวจสอบวุฒิบัตร", icon: Award, tone: "bg-amber-400/20 text-amber-700 dark:text-amber-300" },
    { href: role ? "/me" : "/login", title: role ? "บัญชีของฉัน" : "เข้าสู่ระบบ", icon: role ? Settings : LogIn, tone: "bg-teal-500/15 text-teal-700 dark:text-teal-300" },
  ];
  return (
    <section className="app-launcher">
      <div className="relative overflow-hidden rounded-3xl border-2 border-sky-200/80 bg-gradient-to-b from-sky-200/75 via-sky-50 to-emerald-100/85 p-5 shadow-[0_6px_0_#ccefe0] dark:border-sky-800/70 dark:from-sky-950 dark:via-slate-900 dark:to-emerald-950/70 dark:shadow-[0_6px_0_#091d26]">
        <svg aria-hidden="true" viewBox="0 0 400 110" className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full opacity-90" preserveAspectRatio="none" fill="none">
          <circle cx="348" cy="24" r="18" fill="#FFD43B" />
          <path d="M-10 110 C70 58, 170 72, 250 86 C315 96, 360 60, 410 76 L410 110 Z" fill="#34D399" opacity="0.55" />
          <path d="M-10 110 C100 80, 220 96, 410 84 L410 110 Z" fill="#10B981" opacity="0.5" />
        </svg>
        <div className="relative z-10">
          {!role && <BrandLogo />}
          <h1 className="mt-4 text-2xl font-bold text-sky-950 dark:text-sky-50">{name || "ศูนย์อบรมวิทยาลัย"}</h1>
          <p className="mt-1 text-sm text-sky-900/75 dark:text-sky-200/80">เลือกเมนูที่ต้องการใช้งานได้ทันที</p>
        </div>
      </div>

      <nav aria-label="งานหลัก" className="my-5 grid grid-cols-2 gap-3">
        {tasks.map(({ href, title, icon: Icon, tone }) => (
          <Link
            key={href}
            href={href}
            className="grid min-h-28 content-between gap-3 rounded-2xl border-2 border-emerald-200/80 bg-card p-4 font-semibold shadow-[0_4px_0_#d4f0e4] transition-transform active:translate-y-0.5 dark:border-emerald-900/60 dark:shadow-[0_4px_0_#091d26]"
          >
            <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
              <Icon className="size-5" />
            </span>
            <span>{title}</span>
          </Link>
        ))}
      </nav>

      <nav aria-label="บริการเพิ่มเติม" className="grid divide-y rounded-2xl border-2 border-sky-100 bg-card px-4 dark:border-sky-900/60">
        {[
          { href: "/courses", title: "หลักสูตรทั้งหมด", icon: Library },
          { href: "/announcements", title: "ประกาศของวิทยาลัย", icon: ClipboardList },
          ...(!role ? [{ href: "/register", title: "สมัครสมาชิก", icon: Users }] : []),
          ...(role === "admin" ? [{ href: "/admin/users", title: "จัดการสมาชิก", icon: Users }] : []),
          ...(role === "instructor" || role === "admin" ? [{ href: "/instructor", title: "จัดการรายวิชา", icon: BookOpen }] : []),
        ].map(({ href, title, icon: Icon }) => (
          <Link key={href} href={href} className="flex min-h-12 items-center gap-3 text-sm font-medium">
            <Icon size={17} className="text-emerald-600 dark:text-emerald-400" />
            {title}
            <ArrowRight className="ml-auto text-sky-600 dark:text-sky-400" size={15} />
          </Link>
        ))}
      </nav>

      {!role && (
        <Link className="mt-5 inline-flex min-h-11 items-center text-sm font-medium text-sky-700 underline dark:text-sky-300" href="/?view=website">
          ดูหน้าเว็บไซต์เต็ม
        </Link>
      )}
    </section>
  );
}
