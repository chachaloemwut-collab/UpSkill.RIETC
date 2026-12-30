"use client";

import * as React from "react";
import { GraduationCap, Monitor, Presentation, Smartphone } from "lucide-react";
import {
  CopyButton,
  DeleteUndoButton,
  DownloadButton,
  FavoriteButton,
  HoldConfirmButton,
  MorphSubmitButton,
  MotionButton,
  NotifyBellButton,
  QuantityStepper,
  SlideToConfirm,
  motionEffects,
} from "@/components/buttons";
import { AnimatedEmoji, CelebrationSticker, EmojiRating, ReactionPicker, emojiLabels, emojiNames } from "@/components/emoji";
import { NationalIdField, PhoneField, ThaiAddressField, ThaiBirthDateField, ThaiNameField } from "@/components/fields";
import { CountTextarea, OtpField, PasswordStrengthField, SearchExpand, WorkplaceField } from "@/components/forms";
import { FlipCourseCard, PlayPauseButton } from "@/components/media";
import { AnnouncementBanner, CountBadge, PresenceDot, motionToast } from "@/components/notify";
import { ExpandCard, OriginSheet } from "@/components/overlays";
import {
  AcademicIntegrityBanner,
  ChapterOutline,
  HonorCodeGate,
  LessonMobileDock,
  QuickCheckCard,
  ReaderScaleControl,
  ResourceShelf,
  StudyChecklist,
  StudyNotePad,
  VideoStudyStage,
  type ChecklistItem,
  type ReaderScale,
  type StudyChapter,
  type StudyNote,
} from "@/components/study";
import { MotionTable } from "@/components/tables";
import { CountdownTicket, FocusTimer, GoalRing, JourneyArc, RevealText, StatPill, TrendLine, WeekBars, WidgetGrid, WidgetTile } from "@/components/widgets";
import { ThemeToggle } from "@/components/ui";

const DEMO_ROWS = [
  { id: 1, name: "การประดิษฐ์กระทงรักษ์โลก", learners: 128, status: "เปิดรับสมัคร" },
  { id: 2, name: "เทคโนโลยีดิจิทัลเพื่อการเรียนรู้", learners: 94, status: "กำลังอบรม" },
  { id: 3, name: "พลังงานแสงอาทิตย์ชุมชน", learners: 76, status: "เปิดรับสมัคร" },
];

const DEMO_CHAPTERS: StudyChapter[] = [
  { id: "ch-1", order: 1, title: "บทที่ 1 รู้จักวัสดุธรรมชาติที่ย่อยสลายได้", durationSec: 360, watchedPercent: 100, status: "done" },
  { id: "ch-2", order: 2, title: "บทที่ 2 เทคนิคการขึ้นโครงกระทงให้ลอยสมดุล", durationSec: 420, watchedPercent: 64, status: "current" },
  { id: "ch-3", order: 3, title: "บทที่ 3 การตกแต่งและการต่อยอดสร้างรายได้", durationSec: 480, watchedPercent: 0, status: "open" },
  { id: "ch-4", order: 4, title: "บทที่ 4 แบบทดสอบหลังเรียนและขอรับวุฒิบัตร", durationSec: 300, watchedPercent: 0, status: "locked" },
];

const DEMO_CAPTIONS = [
  "ขั้นตอนแรก เลือกใบตองที่สดและเช็ดให้สะอาดก่อนพับกลีบ",
  "จัดวางน้ำหนักฐานกระทงให้สมดุลทั้งสี่ด้านเพื่อไม่ให้เอียงเมื่อลอยน้ำ",
  "ใช้เข็มกลัดไม้ไผ่แทนตะปูหรือลวดเย็บกระดาษเพื่อลดขยะในแหล่งน้ำ",
];

const DEMO_EVENT_DATE = new Date("2027-01-05T09:00:00+07:00");

const DEMO_RESOURCES = [
  { id: "r1", title: "สไลด์สรุปบทที่ 2 การขึ้นโครงกระทงสมดุล", kind: "PDF", sizeLabel: "1.8 MB" },
  { id: "r2", title: "ใบงานฝึกปฏิบัติและรายการวัสดุธรรมชาติ", kind: "PDF", sizeLabel: "640 KB" },
];

export default function ClaudeUiShowcasePage() {
  const [mobilePreview, setMobilePreview] = React.useState(false);

  // Set 12 online learning simulation state
  const [studyPlaying, setStudyPlaying] = React.useState(false);
  const [currentSec, setCurrentSec] = React.useState(154);
  const [verifiedSec, setVerifiedSec] = React.useState(268);
  const [rate, setRate] = React.useState(1);
  const [captionsOn, setCaptionsOn] = React.useState(true);
  const [viewRole, setViewRole] = React.useState<"learner" | "author">("author");
  const isAuthorPreview = viewRole === "author";
  const [chapterId, setChapterId] = React.useState("ch-2");
  const [outlineSheetOpen, setOutlineSheetOpen] = React.useState(false);
  const [readerScale, setReaderScale] = React.useState<ReaderScale>("normal");
  const [honorAccepted, setHonorAccepted] = React.useState(false);
  const [notes, setNotes] = React.useState<StudyNote[]>([
    { id: "n1", sec: 72, tag: "สำคัญ", text: "ฐานกระทงควรมีความหนาอย่างน้อย 4 ซม. เพื่อพยุงน้ำหนักดอกไม้" },
    { id: "n2", sec: 148, tag: "ทบทวน", text: "เปลี่ยนจากตะปูเหล็กเป็นไม้กลัดธรรมชาติทั้งหมด" },
  ]);
  const [checklist, setChecklist] = React.useState<ChecklistItem[]>([
    { id: "c1", label: "ดูวิดีโอบทเรียนครบอย่างน้อย 90%", hint: "ระบบนับเวลาเรียนจริงอัตโนมัติ", done: true },
    { id: "c2", label: "จดโน้ตประเด็นสำคัญอย่างน้อย 1 รายการ", hint: "บันทึกแล้ว 2 รายการ", done: true },
    { id: "c3", label: "ตอบคำถามทบทวนระหว่างเรียน", hint: "ช่วยเตรียมความพร้อมก่อนสอบ", done: false },
    { id: "c4", label: "ตรวจสอบชื่อ-นามสกุลสำหรับพิมพ์บนวุฒิบัตร", hint: "ตรวจได้ที่หน้าบัญชีของฉัน", done: false },
  ]);

  const activeChapter = DEMO_CHAPTERS.find((c) => c.id === chapterId) ?? DEMO_CHAPTERS[1]!;
  const activeIdx = DEMO_CHAPTERS.findIndex((c) => c.id === activeChapter.id);

  React.useEffect(() => {
    if (!studyPlaying) return;
    const id = setInterval(() => {
      setCurrentSec((s) => {
        const next = Math.min(activeChapter.durationSec, s + rate);
        if (!isAuthorPreview) setVerifiedSec((v) => Math.max(v, next));
        if (next >= activeChapter.durationSec) setStudyPlaying(false);
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [studyPlaying, rate, activeChapter.durationSec, isAuthorPreview]);

  // Existing sets state
  const [stickerKey, setStickerKey] = React.useState(0);
  const [playing, setPlaying] = React.useState(false);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const sheetBtnRef = React.useRef<HTMLButtonElement | null>(null);
  const [rows, setRows] = React.useState(DEMO_ROWS);
  const [badgeCount, setBadgeCount] = React.useState(5);

  const captionText = DEMO_CAPTIONS[Math.floor(currentSec / 12) % DEMO_CAPTIONS.length];
  const scaleClass = readerScale === "xlarge" ? "text-lg" : readerScale === "large" ? "text-base" : "text-sm";

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
          <div>
            <p className="text-xs font-medium text-primary">UpSkill UI Kit · ชุด 1–12 (สไตล์เดียวกันทั้งหมด)</p>
            <h1 className="text-base font-bold sm:text-lg">ชุดคอมโพเนนต์การเรียนออนไลน์ วิดีโอ และเครื่องมือผู้เข้าอบรม</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <nav className="hidden gap-1.5 text-xs lg:flex">
              <a href="#study" className="rounded-full bg-primary/15 px-3 py-1.5 font-semibold text-primary">ชุด 12 เรียนออนไลน์</a>
              <a href="#buttons" className="rounded-full bg-muted px-3 py-1.5 hover:bg-accent">ปุ่มสปริง</a>
              <a href="#emoji" className="rounded-full bg-muted px-3 py-1.5 hover:bg-accent">อีโมจิ</a>
              <a href="#widgets" className="rounded-full bg-muted px-3 py-1.5 hover:bg-accent">วิดเจ็ต</a>
              <a href="#forms" className="rounded-full bg-muted px-3 py-1.5 hover:bg-accent">ฟอร์มไทย</a>
            </nav>
            <button
              type="button"
              onClick={() => setMobilePreview((v) => !v)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border bg-card px-3 text-xs font-semibold hover:bg-accent"
            >
              {mobilePreview ? <Monitor className="h-3.5 w-3.5" aria-hidden /> : <Smartphone className="h-3.5 w-3.5" aria-hidden />}
              {mobilePreview ? "ดูเต็มจอเดสก์ท็อป" : "จำลองจอมือถือ 390px"}
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-10 px-4 py-8 sm:px-5">
        {/* NEW Set 12: Online Learning, Video Controls & Mobile-First Trainee Tools */}
        <section
          id="study"
          className={`mx-auto grid w-full gap-5 rounded-2xl border bg-card p-4 shadow-xs transition-all sm:p-6 ${
            mobilePreview ? "max-w-[390px] ring-4 ring-primary/20" : ""
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-primary">ใหม่ · ชุด 12 (components/study/)</span>
              <h2 className="text-xl font-bold">การดูวิดีโอเรียนออนไลน์ &amp; เครื่องมือผู้เข้าอบรม (รองรับมือถือเต็มรูปแบบ)</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                กดเล่นเพื่อดูเวลาเรียนจริงเดินหน้า · แตะสองครั้งซ้าย/ขวาข้าม ±10 วิ · ลองลากข้ามไปข้างหน้าดูระบบกันกรอข้าม · กดเวลาในโน้ตเพื่อข้ามกลับทันที
              </p>
            </div>
            <div className="stu-mode-switch" role="group" aria-label="สลับมุมมองการใช้งาน">
              <button
                type="button"
                className="stu-mode-btn"
                aria-pressed={viewRole === "learner"}
                onClick={() => {
                  setViewRole("learner");
                  if (rate > 1.5) setRate(1);
                  if (chapterId === "ch-4") setChapterId("ch-2");
                }}
              >
                <GraduationCap className="h-3.5 w-3.5" aria-hidden /> มุมมองผู้เรียน
              </button>
              <button
                type="button"
                className="stu-mode-btn"
                data-tone="author"
                aria-pressed={viewRole === "author"}
                onClick={() => setViewRole("author")}
              >
                <Presentation className="h-3.5 w-3.5" aria-hidden /> มุมมองครูผู้สร้าง
              </button>
            </div>
          </div>

          <div className={`grid gap-5 ${mobilePreview ? "grid-cols-1" : "lg:grid-cols-[1.45fr_1fr]"}`}>
            <div className="grid content-start gap-5">
              {!isAuthorPreview && <AcademicIntegrityBanner mode="lesson" />}
              <VideoStudyStage
                title={activeChapter.title}
                subtitle="หลักสูตรการประดิษฐ์กระทงรักษ์โลก"
                durationSec={activeChapter.durationSec}
                currentSec={currentSec}
                verifiedSec={verifiedSec}
                playing={studyPlaying}
                rate={rate}
                captionsOn={captionsOn}
                captionText={captionText}
                previewMode={isAuthorPreview}
                checkpointSec={210}
                markers={notes.map((n) => ({ sec: n.sec, label: n.text }))}
                onPlayingChange={setStudyPlaying}
                onSeek={setCurrentSec}
                onRateChange={setRate}
                onCaptionsChange={setCaptionsOn}
                onResetPreview={() => {
                  setStudyPlaying(false);
                  setCurrentSec(0);
                  motionToast({ title: "รีเซ็ตตำแหน่งทดลองดูแล้ว (ไม่กระทบข้อมูลผู้เรียน)" });
                }}
                onBlockedSeek={() =>
                  motionToast({
                    title: "ยังไม่สามารถกรอข้ามไปข้างหน้าได้",
                    description: "รับชมตามลำดับเพื่อให้ระบบบันทึกเวลาเรียนจริงครบตามเกณฑ์",
                    tone: "warning",
                  })
                }
                onBookmark={(sec) => {
                  setNotes((prev) => [
                    { id: `bm-${Date.now()}`, sec: Math.floor(sec), tag: "สำคัญ", text: `บุ๊กมาร์กจุดสำคัญของ ${activeChapter.title}` },
                    ...prev,
                  ]);
                  motionToast({ title: "ปักหมุดเวลาเรียนแล้ว", tone: "success" });
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/30 p-3">
                <ReaderScaleControl value={readerScale} onChange={setReaderScale} />
                <span className="text-xs text-muted-foreground">ปรับขนาดข้อความประกอบการเรียน</span>
              </div>

              <article className={`rounded-xl border bg-background p-4 leading-relaxed ${scaleClass}`}>
                <h3 className="font-semibold">สรุปเนื้อหาประจำบท</h3>
                <p className="mt-1.5 text-muted-foreground">
                  การสร้างกระทงที่เป็นมิตรต่อสิ่งแวดล้อมเริ่มจากการคัดเลือกวัสดุธรรมชาติที่ย่อยสลายได้ง่าย เช่น หยวกกล้วย ใบตอง และไม้กลัดไผ่
                  ผู้เข้าอบรมควรจัดสมดุลฐานให้กระจายน้ำหนักเท่ากันทุกมุมก่อนตกแต่งกลีบ
                </p>
              </article>

              <StudyNotePad
                currentSec={currentSec}
                notes={notes}
                onAdd={(note) => {
                  setNotes((prev) => [{ ...note, id: `n-${Date.now()}` }, ...prev]);
                  motionToast({ title: "บันทึกโน้ตพร้อมเวลาวิดีโอแล้ว", tone: "success" });
                }}
                onRemove={(id) => setNotes((prev) => prev.filter((n) => n.id !== id))}
                onJump={(sec) => {
                  setCurrentSec(sec);
                  motionToast({ title: "ข้ามไปยังเวลาที่จดไว้แล้ว" });
                }}
              />

              <LessonMobileDock
                centerLabel={`บทที่ ${activeChapter.order}/${DEMO_CHAPTERS.length} · ดูสารบัญ`}
                canPrev={activeIdx > 0}
                canNext={
                  activeIdx < DEMO_CHAPTERS.length - 1 &&
                  (isAuthorPreview || DEMO_CHAPTERS[activeIdx + 1]?.status !== "locked")
                }
                onPrev={() => {
                  const prev = DEMO_CHAPTERS[activeIdx - 1];
                  if (prev) setChapterId(prev.id);
                }}
                onNext={() => {
                  const next = DEMO_CHAPTERS[activeIdx + 1];
                  if (next && (isAuthorPreview || next.status !== "locked")) setChapterId(next.id);
                }}
                onOpenOutline={() => setOutlineSheetOpen(true)}
              />
            </div>

            <div className="grid content-start gap-5">
              <ChapterOutline
                chapters={DEMO_CHAPTERS}
                currentId={chapterId}
                previewMode={isAuthorPreview}
                onSelect={(id) => {
                  setChapterId(id);
                  setCurrentSec(0);
                  motionToast({ title: isAuthorPreview ? "ข้ามไปตรวจบทเรียนแล้ว (โหมดครู)" : "เปลี่ยนบทเรียนแล้ว" });
                }}
              />

              <QuickCheckCard
                question="วัสดุใดเหมาะสมที่สุดสำหรับยึดกลีบกระทงเพื่อลดขยะในแหล่งน้ำ?"
                choices={[
                  { id: "a", label: "เข็มหมุดโลหะหรือลวดเย็บกระดาษ" },
                  { id: "b", label: "ไม้กลัดจากไม้ไผ่หรือก้านมะพร้าว" },
                  { id: "c", label: "กาวร้อนสังเคราะห์" },
                ]}
                correctId="b"
                explanation="ไม้กลัดจากธรรมชาติย่อยสลายได้เองและไม่เป็นอันตรายต่อสัตว์น้ำหรือเจ้าหน้าที่จัดเก็บ"
                previewMode={isAuthorPreview}
                onResult={(ok) => {
                  if (ok && !isAuthorPreview) {
                    setChecklist((prev) => prev.map((c) => (c.id === "c3" ? { ...c, done: true } : c)));
                  }
                }}
              />

              {!isAuthorPreview && (
                <HonorCodeGate
                  checked={honorAccepted}
                  onCheckedChange={setHonorAccepted}
                  assessmentKind="post"
                />
              )}

              <StudyChecklist
                items={checklist}
                onToggle={(id) => setChecklist((prev) => prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item)))}
              />

              <ResourceShelf
                resources={DEMO_RESOURCES}
                onDownload={(r) => motionToast({ title: `เริ่มดาวน์โหลด ${r.title}`, description: `${r.kind} · ${r.sizeLabel}`, tone: "success" })}
              />
            </div>
          </div>

          <OriginSheet
            open={outlineSheetOpen}
            onOpenChange={setOutlineSheetOpen}
            title="สารบัญบทเรียนทั้งหมด"
            description="แตะเพื่อสลับบทเรียน หรือปัดลงเพื่อปิดบนมือถือ"
          >
            <ChapterOutline
              chapters={DEMO_CHAPTERS}
              currentId={chapterId}
              previewMode={isAuthorPreview}
              onSelect={(id) => {
                setChapterId(id);
                setCurrentSec(0);
                setOutlineSheetOpen(false);
              }}
            />
          </OriginSheet>
        </section>

        {/* 1. Buttons & Physics */}
        <section id="buttons" className="grid gap-5 rounded-2xl border bg-card p-6 shadow-xs">
          <div>
            <span className="text-xs font-semibold text-primary">ชุด 1 · PR #116, #126–#132</span>
            <h2 className="text-xl font-bold">ปุ่มฟิสิกส์สปริง &amp; ปุ่มเล่าเรื่อง</h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <MorphSubmitButton
              onAction={async () => {
                await new Promise((r) => setTimeout(r, 900));
              }}
            >
              กดส่งงาน (หดเป็นวง)
            </MorphSubmitButton>

            <DownloadButton
              onDownload={async (report) => {
                for (let p = 0.1; p <= 1; p += 0.15) {
                  report(Math.min(1, p));
                  await new Promise((r) => setTimeout(r, 150));
                }
              }}
            >
              ดาวน์โหลดวุฒิบัตร
            </DownloadButton>

            <DeleteUndoButton
              onDelete={async () => {
                motionToast({ title: "ลบรายการตัวอย่างแล้ว", tone: "warning" });
              }}
            >
              ลบแบบเลิกทำได้
            </DeleteUndoButton>

            <HoldConfirmButton
              onConfirm={async () => {
                motionToast({ title: "กดค้างยืนยันสำเร็จ!", tone: "success" });
              }}
            >
              กดค้างเพื่อยืนยัน
            </HoldConfirmButton>

            <CopyButton text="UR-2026-DEMO-9999">คัดลอกรหัสวุฒิบัตร</CopyButton>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <FavoriteButton count={42} />
            <NotifyBellButton />
            <QuantityStepper defaultValue={2} label="จำนวนที่นั่ง" />
            <div className="w-72 max-w-full">
              <SlideToConfirm
                resetMs={2200}
                onConfirm={async () => {
                  motionToast({ title: "เลื่อนยืนยันสำเร็จ!", tone: "success" });
                }}
              >
                เลื่อนเพื่อยืนยันการส่ง
              </SlideToConfirm>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">MotionButton — 9 เอฟเฟกต์ (ลองชี้เมาส์หรือกด)</p>
            <div className="flex flex-wrap gap-2">
              {motionEffects.map((effect) => (
                <MotionButton key={effect} effect={effect} variant="outline" size="sm">
                  {effect}
                </MotionButton>
              ))}
            </div>
          </div>
        </section>

        {/* 2. Animated Emoji & Stickers */}
        <section id="emoji" className="grid gap-5 rounded-2xl border bg-card p-6 shadow-xs">
          <div>
            <span className="text-xs font-semibold text-primary">ชุด 4 &amp; 9 · PR #119, #135</span>
            <h2 className="text-xl font-bold">อีโมจิขยับได้ 19 ตัว + รีแอคชัน + สติกเกอร์เรียนจบ</h2>
          </div>

          <div className="grid grid-cols-4 gap-3 sm:grid-cols-7 md:grid-cols-10">
            {emojiNames.map((name) => (
              <div key={name} className="flex flex-col items-center gap-1 rounded-xl border bg-muted/30 p-2.5 text-center">
                <AnimatedEmoji name={name} size={40} play="hover" />
                <span className="text-[11px] text-muted-foreground">{emojiLabels[name]}</span>
              </div>
            ))}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="grid content-start gap-4 rounded-xl border bg-muted/20 p-4">
              <p className="text-sm font-semibold">ReactionPicker &amp; EmojiRating (ลองกดเลือก)</p>
              <ReactionPicker count={18} />
              <EmojiRating label="ให้คะแนนความพึงพอใจบทเรียนนี้" />
            </div>

            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border bg-muted/20 p-4">
              <CelebrationSticker title="เรียนจบหลักสูตรแล้ว!" subtitle="พร้อมดาวน์โหลดวุฒิบัตร" replayKey={stickerKey} />
              <button
                type="button"
                onClick={() => setStickerKey((k) => k + 1)}
                className="rounded-full border bg-background px-4 py-1.5 text-xs font-semibold hover:bg-accent"
              >
                เล่นเอฟเฟกต์สติกเกอร์ซ้ำ
              </button>
            </div>
          </div>
        </section>

        {/* 3. Dashboard Widgets */}
        <section id="widgets" className="grid gap-5 rounded-2xl border bg-card p-6 shadow-xs">
          <div>
            <span className="text-xs font-semibold text-primary">ชุด 7 · PR #122, #128, #134</span>
            <h2 className="text-xl font-bold">แดชบอร์ด &amp; วิดเจ็ตสรุปการเรียน</h2>
            <RevealText text="การเรียนรู้ที่เห็นความก้าวหน้าชัดเจนทุกวัน" as="p" className="mt-1 text-sm text-muted-foreground" />
          </div>

          <div className="flex flex-wrap gap-3">
            <StatPill label="คอร์สที่ลงทะเบียน" value={6} />
            <StatPill label="เรียนจบแล้ว" value={4} />
            <StatPill label="วุฒิบัตรที่ได้รับ" value={4} />
          </div>

          <WidgetGrid>
            <WidgetTile title="เป้าหมายชั่วโมงเรียนสัปดาห์นี้">
              <GoalRing value={4.5} goal={6} label="ชั่วโมง" unit="ชม." />
            </WidgetTile>
            <WidgetTile title="ความคืบหน้าบทเรียน">
              <JourneyArc done={6} total={8} from="บทที่ 1" to="วุฒิบัตร" />
            </WidgetTile>
            <WidgetTile title="จับเวลาโฟกัสเรียน">
              <FocusTimer minutes={25} />
            </WidgetTile>
            <WidgetTile title="เวลาเรียนรายวัน (นาที)" cols={2}>
              <WeekBars values={[20, 35, 15, 50, 40, 65, 45]} labels={["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"]} unit=" นาที" label="เวลาเรียนรายสัปดาห์" />
            </WidgetTile>
            <WidgetTile title="แนวโน้มคะแนนแบบทดสอบ">
              <TrendLine points={[68, 74, 79, 85, 92]} labels={["ครั้ง 1", "ครั้ง 2", "ครั้ง 3", "ครั้ง 4", "ครั้ง 5"]} label="คะแนน (%)" />
            </WidgetTile>
            <WidgetTile title="รอบอบรมที่ใกล้เปิด" cols={2}>
              <CountdownTicket
                title="อบรมเชิงปฏิบัติการ การประดิษฐ์กระทงรักษ์โลก"
                when={DEMO_EVENT_DATE}
                place="วิทยาลัยเทคนิคนิคมอุตสาหกรรมระยอง"
                note="เปิดรับลงทะเบียนออนไลน์แล้ว"
              />
            </WidgetTile>
          </WidgetGrid>
        </section>

        {/* 4. Media, Overlays & Notifications */}
        <section id="media" className="grid gap-5 rounded-2xl border bg-card p-6 shadow-xs">
          <div>
            <span className="text-xs font-semibold text-primary">ชุด 6, 9, 10 · PR #121, #124, #135, #136</span>
            <h2 className="text-xl font-bold">สื่อ การ์ดพลิก หน้าต่างซ้อนจากปุ่ม และการแจ้งเตือน</h2>
          </div>

          <AnnouncementBanner id="demo-banner-1" tone="info" remember={false}>
            นี่คือแถบประกาศแบบปิดได้ (`AnnouncementBanner`) จากชุดการแจ้งเตือน
          </AnnouncementBanner>

          <div className="grid gap-6 md:grid-cols-3">
            <FlipCourseCard
              title="การ์ดคอร์สพลิกได้"
              front={
                <div className="flex h-full flex-col justify-between p-5">
                  <span className="inline-block w-fit rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-primary">คลิกเพื่อพลิกดูด้านหลัง</span>
                  <div>
                    <h3 className="text-base font-bold">การประดิษฐ์กระทงรักษ์โลก</h3>
                    <p className="mt-1 text-xs text-muted-foreground">8 บทเรียน · 3 ชั่วโมง · วุฒิบัตร</p>
                  </div>
                </div>
              }
              back={
                <div className="flex h-full flex-col justify-between p-5">
                  <p className="text-sm font-semibold">รายละเอียดหลักสูตร</p>
                  <p className="text-xs text-muted-foreground">เรียนรู้ตั้งแต่การคัดแยกวัสดุธรรมชาติ การขึ้นโครง จนถึงการต่อยอดเป็นอาชีพชุมชน พร้อมแบบทดสอบรับวุฒิบัตร</p>
                  <span className="text-xs font-semibold text-primary">คลิกอีกครั้งเพื่อพลิกกลับ</span>
                </div>
              }
            />

            <div className="flex flex-col items-center justify-center gap-4 rounded-xl border bg-muted/20 p-5">
              <p className="text-sm font-semibold">ปุ่มเล่น/หยุดเปลี่ยนรูปทรง</p>
              <PlayPauseButton playing={playing} onPlayingChange={setPlaying} progress={0.62} />
              <span className="text-xs text-muted-foreground">{playing ? "กำลังเล่น..." : "หยุดชั่วคราว (กดเล่นได้)"}</span>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-xl border bg-muted/20 p-5">
              <div className="flex flex-wrap items-center gap-3">
                <CountBadge count={badgeCount} label="การแจ้งเตือน">
                  <button
                    type="button"
                    onClick={() => setBadgeCount((c) => c + 1)}
                    className="rounded-lg border bg-background px-3 py-1.5 text-xs font-medium"
                  >
                    แจ้งเตือน (+1)
                  </button>
                </CountBadge>
                <PresenceDot status="online">
                  <span className="rounded-lg border bg-background px-3 py-1.5 text-xs">ออนไลน์</span>
                </PresenceDot>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => motionToast({ title: "บันทึกข้อมูลสำเร็จ", description: "ระบบใช้ MotionToaster ใหม่ทั้งเว็บแล้ว", tone: "success" })}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  ยิง Toast สำเร็จ
                </button>
                <button
                  ref={sheetBtnRef}
                  type="button"
                  onClick={() => setSheetOpen(true)}
                  className="rounded-lg border bg-background px-3 py-1.5 text-xs font-semibold hover:bg-accent"
                >
                  เปิด OriginSheet จากปุ่มนี้
                </button>
              </div>

              <ExpandCard
                title="การ์ดขยายดูรายละเอียด (ExpandCard)"
                description="คลิกเพื่อขยายอ่านรายละเอียดเพิ่มเติม"
                detail={<p className="text-sm text-muted-foreground">หน้าต่างนี้ขยายออกมาจากการ์ดด้วยสปริง และกด Escape หรือแตะด้านนอกเพื่อย่อกลับลงที่เดิมครับ</p>}
              >
                <p className="text-sm font-semibold">คลิกการ์ดนี้เพื่อขยาย →</p>
              </ExpandCard>
            </div>
          </div>

          <OriginSheet
            open={sheetOpen}
            onOpenChange={setSheetOpen}
            originRef={sheetBtnRef}
            title="หน้าต่างที่โตออกมาจากปุ่ม (OriginSheet)"
            description="บนจอคอมจะขยายออกมาจากปุ่มที่กด ส่วนบนมือถือจะเป็น Bottom Sheet ที่ปัดลงเพื่อปิดได้"
          >
            <p className="text-sm text-muted-foreground">ลองปิดด้วยปุ่มกากบาทหรือกดปุ่ม Escape ดูการหดกลับไปที่ปุ่มต้นทางครับ</p>
          </OriginSheet>
        </section>

        {/* 5. Smart Thai Fields & Forms */}
        <section id="forms" className="grid gap-5 rounded-2xl border bg-card p-6 shadow-xs">
          <div>
            <span className="text-xs font-semibold text-primary">ชุด 2, 5, 11 · PR #117, #120, #130, #137</span>
            <h2 className="text-xl font-bold">ช่องกรอกข้อมูลคนไทย &amp; ฟอร์มประกอบอัจฉริยะ</h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="grid gap-4">
              <ThaiNameField lang="th" />
              <div className="grid gap-4 sm:grid-cols-2">
                <NationalIdField />
                <PhoneField />
              </div>
              <ThaiBirthDateField />
            </div>
            <div className="grid gap-4">
              <ThaiAddressField title="ที่อยู่ (ลองพิมพ์รหัสไปรษณีย์ เช่น 21150)" />
              <PasswordStrengthField label="รหัสผ่านใหม่ (กติกา 12 ตัวอักษร)" />
              <OtpField label="ช่องกรอกรหัสยืนยัน 6 หลัก (เด้งทีละหลัก)" />
              <div className="flex flex-wrap items-center gap-4">
                <SearchExpand onSearch={(q) => q && motionToast({ title: `ค้นหา: ${q}` })} />
              </div>
              <CountTextarea label="หมายเหตุเพิ่มเติม (วงนับตัวอักษร)" max={120} placeholder="ลองพิมพ์ข้อความดูวงกลมนับตัวอักษร..." />
            </div>
          </div>

          <WorkplaceField />
        </section>

        {/* 6. MotionTable */}
        <section id="table" className="grid gap-5 rounded-2xl border bg-card p-6 shadow-xs">
          <div>
            <span className="text-xs font-semibold text-primary">ชุด 3 &amp; 8 · PR #118, #123, #133</span>
            <h2 className="text-xl font-bold">MotionTable (ตารางเคลื่อนไหว ลากเรียง &amp; เลือกหลายแถวได้)</h2>
          </div>
          <MotionTable
            rows={rows}
            rowKey={(r) => r.id}
            caption="รายการหลักสูตรตัวอย่าง"
            selectable
            onReorder={(keys) =>
              setRows((prev) => keys.map((k) => prev.find((r) => r.id === k)!).filter(Boolean))
            }
            columns={[
              { key: "name", header: "ชื่อหลักสูตร", render: (r) => <span className="font-medium">{r.name}</span> },
              { key: "learners", header: "ผู้เรียน", render: (r) => `${r.learners} คน` },
              { key: "status", header: "สถานะ", render: (r) => r.status },
            ]}
          />
        </section>
      </main>
    </div>
  );
}
