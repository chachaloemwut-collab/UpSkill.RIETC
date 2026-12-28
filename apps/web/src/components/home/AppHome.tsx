import Link from "next/link";
import { ArrowRight, BookOpen, ClipboardList, Library, Users } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { AnimatedEmoji, type EmojiName } from "@/components/emoji";
import { RevealText } from "@/components/widgets";
import "./app-home.css";

/**
 * The phone home (and the installed app's home): a friendly greeting card with a few emoji floating around it, then
 * the four main jobs as big tiles, each with its own animated emoji that plays when touched. Link names stay plain
 * text (the emoji are decoration), so screen readers and tests read "หลักสูตรของฉัน" and so on.
 */
export function AppHome({ role, name }: { role?: string; name?: string }) {
  const tasks: { href: string; title: string; hint: string; emoji: EmojiName }[] = [
    { href: role ? "/my-courses" : "/courses", title: role ? "หลักสูตรของฉัน" : "ค้นหาหลักสูตร", hint: role ? "เรียนต่อจากที่ค้างไว้" : "เลือกทักษะที่อยากเรียน", emoji: "book" },
    { href: "/programs", title: "รอบอบรม", hint: "รุ่นที่เปิดรับสมัคร", emoji: "rocket" },
    { href: role ? "/certificates" : "/verify", title: role ? "วุฒิบัตรของฉัน" : "ตรวจสอบวุฒิบัตร", hint: role ? "ดาวน์โหลดได้ทันที" : "สแกนหรือกรอกรหัส", emoji: "trophy" },
    { href: role ? "/me" : "/login", title: role ? "บัญชีของฉัน" : "เข้าสู่ระบบ", hint: role ? "ข้อมูลและความปลอดภัย" : "มีบัญชีอยู่แล้ว", emoji: "smile" },
  ];
  const greeting = name ? `สวัสดี ${name}` : "สวัสดี มาเรียนทักษะใหม่กัน";
  return <section className="app-launcher">
    <div className="ah-hello">
      <span aria-hidden className="ah-float ah-float-1"><AnimatedEmoji name="bulb" size={34} play="loop" label="" /></span>
      <span aria-hidden className="ah-float ah-float-2"><AnimatedEmoji name="star" size={26} play="loop" label="" /></span>
      <span aria-hidden className="ah-float ah-float-3"><AnimatedEmoji name="party" size={30} play="loop" label="" /></span>
      {!role && <BrandLogo />}
      <RevealText as="h1" text={greeting} className="ah-title" />
      <p className="ah-sub">{role ? "วันนี้อยากเรียนอะไรดี" : "เรียนตามบทเรียน ทำแบบทดสอบ แล้วรับวุฒิบัตรจากวิทยาลัย"}</p>
      {!role && <Link href="/register" className="ah-cta">สร้างบัญชีผู้เรียน <ArrowRight size={16} aria-hidden /></Link>}
    </div>
    <nav aria-label="งานหลัก" className="ah-tiles">{tasks.map(({ href, title, hint, emoji }, i) =>
      <Link key={href} href={href} className="ah-tile" style={{ "--i": i } as React.CSSProperties}>
        <span className="ah-tile-emoji" aria-hidden><AnimatedEmoji name={emoji} size={40} play="hover" label="" /></span>
        <span className="ah-tile-title">{title}</span>
        <span className="ah-tile-hint">{hint}</span>
      </Link>)}</nav>
    <nav aria-label="บริการเพิ่มเติม" className="ah-more">
      {[
        { href: "/courses", title: "หลักสูตรทั้งหมด", icon: Library },
        { href: "/announcements", title: "ประกาศของวิทยาลัย", icon: ClipboardList },
        ...(!role ? [{ href: "/register", title: "สมัครสมาชิก", icon: Users }] : []),
        ...(role === "admin" ? [{ href: "/admin/users", title: "จัดการสมาชิก", icon: Users }] : []),
        ...(role === "instructor" || role === "admin" ? [{ href: "/instructor", title: "จัดการรายวิชา", icon: BookOpen }] : []),
      ].map(({href, title, icon: Icon}) => <Link key={href} href={href} className="ah-more-link"><Icon size={17} aria-hidden/>{title}<ArrowRight className="ml-auto" size={15} aria-hidden/></Link>)}
    </nav>
    {!role && <Link className="mt-5 inline-flex min-h-11 items-center text-sm text-primary underline" href="/?view=website">ดูหน้าเว็บไซต์เต็ม</Link>}
  </section>;
}
