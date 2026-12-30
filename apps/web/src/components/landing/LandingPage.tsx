import { Suspense, cache } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Compass,
  GraduationCap,
  PlayCircle,
  QrCode,
  ShieldCheck,
  Sparkles,
  Sun,
  Trees,
  Users,
} from "lucide-react";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { BRAND_NAME } from "@/components/brand/states";
import { CertificatePreview } from "@/components/certificate/CertificatePreview";
import { VerifyCodeForm } from "@/components/certificate/VerifyCodeForm";
import { CourseCover } from "@/components/course/CourseCard";
import { cohortWhen } from "@/components/programs/ProgramCard";
import { listPublishedCourses, publicStats } from "@/server/courses/courses.service";
import { getCertificateDisplay } from "@/server/system-settings.service";
import { listUpcomingCohorts } from "@/server/programs/programs.service";
import { listPublicAnnouncements } from "@/server/programs/announcements.service";
import { ANNOUNCEMENT_KIND, COHORT_PHASE, formatDateRangeTh, formatDateTh } from "@/lib/format";
import { COURSE_TYPES, COURSE_TYPE_INFO, asCourseType } from "@upskill/core/application";
import { CERTIFICATE_DISPLAY_DEFAULTS, DEFAULT_ISSUER_TH } from "@upskill/core/certificate-patterns";
import { formatStudyDurationTh } from "@upskill/core/study-hours";
import { ClosingCartoonScenery, HeroCartoonScenery, HillWaveDivider } from "./CartoonLandscape";
import { LandingNav } from "./LandingNav";
import styles from "./landing.module.css";

const steps = [
  {
    title: "ลงทะเบียน",
    body: "เลือกหลักสูตรที่สนใจ ตรวจสอบคุณสมบัติ และกรอกใบสมัครตามที่หลักสูตรกำหนด",
    Icon: Compass,
    tone: styles.stepTone0,
  },
  {
    title: "เรียนตามบทเรียน",
    body: "รับชมวิดีโอและสื่อประกอบ พร้อมดูเวลาเรียนสะสมจริงได้ในหน้าหลักสูตร",
    Icon: PlayCircle,
    tone: styles.stepTone1,
  },
  {
    title: "ทำแบบทดสอบ",
    body: "ทำแบบประเมินตามลำดับและเกณฑ์ผ่านที่ผู้สอนกำหนดอย่างโปร่งใส",
    Icon: ClipboardCheck,
    tone: styles.stepTone2,
  },
  {
    title: "รับวุฒิบัตร",
    body: "เมื่อผ่านเกณฑ์ครบถ้วน ดาวน์โหลดวุฒิบัตร PDF พร้อม QR ตรวจสอบได้ทันที",
    Icon: Award,
    tone: styles.stepTone3,
  },
];

const questions = [
  [
    "ตรวจสอบวุฒิบัตรได้อย่างไร",
    "สแกน QR Code บนเอกสาร หรือกรอกรหัสวุฒิบัตรในหน้าตรวจสอบ เพื่อดูข้อมูลผู้ได้รับ หลักสูตร วันที่ออก และสถานะล่าสุด",
  ],
  [
    "ระบบนับเวลาเรียนวิดีโออย่างไร",
    "ระบบบันทึกช่วงวิดีโอที่รับชมตามเงื่อนไขของบทเรียน ช่วงที่กรอข้ามและช่วงที่เปิดซ้ำพร้อมกันหลายแท็บจะไม่นับเวลาเพิ่ม",
  ],
  [
    "ต้องได้คะแนนเท่าไรจึงจะผ่าน",
    "ผู้สอนกำหนดเวลาเรียนขั้นต่ำและเกณฑ์คะแนนของแต่ละหลักสูตร ตรวจสอบรายละเอียดได้ก่อนลงทะเบียน",
  ],
  [
    "ดาวน์โหลดเอกสารได้ที่ไหน",
    "เมื่อผ่านเกณฑ์ของหลักสูตรและระบบออกเอกสารแล้ว ให้เข้าสู่ระบบและเลือกเมนูวุฒิบัตรของฉัน",
  ],
];

/** Local-only visual preview flag (never enabled in production builds). */
function usePreviewMock(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.LANDING_PREVIEW_MOCK === "1";
}

const PREVIEW_STATS = {
  courses: 12,
  lessons: 84,
  courseHours: 48,
  durationSec: 48 * 3600,
  certificates: 320,
  certifiedTraining: 7,
  shortCourses: 5,
};

const PREVIEW_COURSES = [
  {
    id: "preview-1",
    slug: "eco-krathong-craft",
    title: "การประดิษฐ์กระทงรักษ์โลกจากวัสดุธรรมชาติ",
    description: "เรียนรู้การออกแบบและประดิษฐ์กระทงจากวัสดุย่อยสลายได้ อนุรักษ์สิ่งแวดล้อม พร้อมต่อยอดอาชีพชุมชน",
    course_type: "certified_training",
    lesson_count: 8,
    learner_count: 128,
    total_duration_sec: 10800,
    cover_video_id: null,
  },
  {
    id: "preview-2",
    slug: "digital-learning-tools",
    title: "การประยุกต์ใช้เทคโนโลยีดิจิทัลในการจัดการเรียนรู้",
    description: "เสริมทักษะการใช้เครื่องมือดิจิทัลสมัยใหม่เพื่อผลิตสื่อการสอนและการประเมินผลอย่างมีประสิทธิภาพ",
    course_type: "certified_training",
    lesson_count: 6,
    learner_count: 94,
    total_duration_sec: 7200,
    cover_video_id: null,
  },
  {
    id: "preview-3",
    slug: "smart-solar-basics",
    title: "พื้นฐานระบบพลังงานแสงอาทิตย์สำหรับงานช่างชุมชน",
    description: "เข้าใจการเลือกอุปกรณ์ การคำนวณขนาดระบบ และการดูแลบำรุงรักษาโซลาร์เซลล์อย่างปลอดภัย",
    course_type: "short_course",
    lesson_count: 5,
    learner_count: 76,
    total_duration_sec: 5400,
    cover_video_id: null,
  },
];

const PREVIEW_UPCOMING = [
  {
    id: "cohort-preview-1",
    program_slug: "eco-krathong-craft",
    program_title: "อบรมเชิงปฏิบัติการ การประดิษฐ์กระทงรักษ์โลก",
    title: "รุ่นที่ 1 ประจำภาคเรียนที่ 2/2569",
    phase: "open" as const,
    starts_at: new Date(Date.now() + 7 * 86400_000),
    registration_opens_at: new Date(Date.now() - 2 * 86400_000),
    registration_closes_at: new Date(Date.now() + 5 * 86400_000),
  },
];

const PREVIEW_ANNOUNCEMENTS = [
  {
    id: "ann-preview-1",
    slug: "open-registration-2569",
    title: "เปิดรับสมัครหลักสูตรพัฒนาทักษะวิชาชีพ ประจำปีงบประมาณ 2569",
    summary: "ผู้สนใจสามารถเลือกหลักสูตรออนไลน์และรอบอบรมเชิงปฏิบัติการได้ผ่านระบบ UpskillReskill.RIETC",
    kind: "news",
    is_pinned: true,
    publish_at: new Date(),
    event_starts_at: null,
    event_ends_at: null,
    location: "วิทยาลัยเทคนิคนิคมอุตสาหกรรมระยอง",
  },
  {
    id: "ann-preview-2",
    slug: "verify-qr-certificate",
    title: "บริการตรวจสอบวุฒิบัตรดิจิทัลผ่าน QR Code สำหรับหน่วยงาน",
    summary: "นายจ้างและหน่วยงานภายนอกสามารถยืนยันความถูกต้องของวุฒิบัตรได้ทันทีตลอด 24 ชั่วโมง",
    kind: "notice",
    is_pinned: false,
    publish_at: new Date(),
    event_starts_at: null,
    event_ends_at: null,
    location: null,
  },
];

const certificateDisplay = cache(async () =>
  usePreviewMock() ? CERTIFICATE_DISPLAY_DEFAULTS : getCertificateDisplay(),
);
const landingStats = cache(async () =>
  usePreviewMock() ? PREVIEW_STATS : publicStats(),
);
const featuredCourses = cache(async () =>
  usePreviewMock() ? PREVIEW_COURSES : (await listPublishedCourses()).slice(0, 3),
);

async function DocumentSample({ small = false }: { small?: boolean }) {
  const display = await certificateDisplay();
  return (
    <CertificatePreview
      align="center"
      template={small ? "heritage__jade_solid" : "arch__navy_solid"}
      documentType="completion"
      courseTitle={small ? "การพัฒนาทักษะวิชาชีพ" : "การประยุกต์ใช้เทคโนโลยีดิจิทัลในการจัดการเรียนรู้"}
      display={display}
    />
  );
}

function More({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link className={styles.more} href={href}>
      {children}
      <ArrowRight size={15} aria-hidden />
    </Link>
  );
}

function FooterLinks({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <nav aria-label={title}>
      <h3>{title}</h3>
      {links.map(([href, label]) => (
        <Link key={href} href={href}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function LandingPage() {
  return (
    <div className={styles.page}>
      <Suspense fallback={<LandingNav hasEvents={false} />}>
        <EventNav />
      </Suspense>
      <main>
        {/* ---------- Sunny Cartoon Sky + Mountain + Trees Hero ---------- */}
        <section className={styles.hero} aria-labelledby="home-title">
          <HeroCartoonScenery />
          <div className={styles.heroGrid}>
            <div>
              <p className={styles.collegePill}>
                <span className={styles.collegeDot} aria-hidden="true" />
                {DEFAULT_ISSUER_TH}
              </p>
              <h1 id="home-title" className={styles.masthead} lang="en">
                Upskill.
                <br />
                <span>Reskill.</span>
              </h1>
              <p className={styles.intro}>เรียนรู้ทักษะอาชีพใหม่ สนุก ง่าย พร้อมวุฒิบัตรรับรอง</p>
              <p className={styles.lead}>
                เลือกหลักสูตรของวิทยาลัย เรียนออนไลน์ตามจังหวะของคุณ ติดตามเวลาเรียนจริง และดาวน์โหลดวุฒิบัตรที่ตรวจสอบได้ในที่เดียว
              </p>
              <div className={styles.actions}>
                <Link href="/courses" className={styles.primaryBtn}>
                  ดูหลักสูตรทั้งหมด <ArrowRight size={17} aria-hidden />
                </Link>
                <Link href="/verify" className={styles.secondaryBtn}>
                  <QrCode size={17} aria-hidden /> ตรวจสอบเอกสาร
                </Link>
              </div>
              <Suspense fallback={<LoadingSkeleton rows={1} label="กำลังโหลดสถิติ" />}>
                <LandingNumbers />
              </Suspense>
            </div>

            <figure className={styles.document}>
              <span className={styles.certBadge}>
                <Sparkles size={14} aria-hidden /> วุฒิบัตรดิจิทัล · ตรวจ QR ได้จริง
              </span>
              <div className={styles.mount}>
                <Suspense fallback={<LoadingSkeleton rows={2} label="กำลังโหลดตัวอย่างวุฒิบัตร" />}>
                  <DocumentSample />
                </Suspense>
              </div>
              <figcaption>
                <span>ตัวอย่างวุฒิบัตรของวิทยาลัย</span>
                <span>A4 · PDF</span>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* ---------- 4 Playful Learning Steps ---------- */}
        <section id="how" className={styles.container}>
          <div className={styles.sectionHeaderCenter}>
            <span className={styles.sectionEyebrow}>
              <Sun size={14} aria-hidden /> เริ่มเรียนง่ายใน 4 ขั้นตอน
            </span>
            <h2 className={styles.center}>ขั้นตอนการเรียนและรับวุฒิบัตร</h2>
            <p className={styles.sectionSubtitle}>เส้นทางการพัฒนาทักษะที่ชัดเจน ตั้งแต่เลือกหลักสูตรจนถึงวันรับวุฒิบัตร</p>
          </div>
          <ol className={styles.steps}>
            {steps.map(({ title, body, Icon, tone }, i) => (
              <li key={title}>
                <div className={styles.stepTop}>
                  <span className={`${styles.stepIcon} ${tone}`} aria-hidden="true">
                    <Icon size={22} />
                  </span>
                  <span className={styles.stepNum} aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ---------- Featured Published Courses ---------- */}
        <Suspense fallback={<LoadingSkeleton label="กำลังโหลดหลักสูตรแนะนำ" />}>
          <FeaturedCoursesSection />
        </Suspense>

        {/* ---------- Trust & Study Records Bento ---------- */}
        <section className={styles.container} aria-labelledby="study-records">
          <div className={styles.sectionHeaderCenter}>
            <span className={`${styles.sectionEyebrow} ${styles.eyebrowSky}`}>
              <ShieldCheck size={14} aria-hidden /> มาตรฐานการเรียนรู้และทะเบียนเอกสาร
            </span>
            <h2 id="study-records" className={styles.center}>
              การบันทึกผลและการรับรอง
            </h2>
            <p className={styles.sectionSubtitle}>
              โปร่งใสทุกชั่วโมงเรียน พร้อมระบบยืนยันตัวตนเอกสารสำหรับผู้เรียนและหน่วยงาน
            </p>
          </div>
          <div className={styles.records}>
            <article className={`${styles.recordWide} ${styles.recordHighlight}`}>
              <div>
                <span className={styles.recordIcon} aria-hidden="true">
                  <QrCode size={21} />
                </span>
                <h3>ตรวจสอบวุฒิบัตรจากทะเบียน</h3>
                <p>รหัสประจำฉบับและ QR Code เชื่อมไปยังข้อมูลที่วิทยาลัยรับรอง เพื่อเทียบชื่อ หลักสูตร และสถานะของเอกสาร</p>
              </div>
              <div aria-hidden="true" className={styles.miniDocument}>
                <Suspense fallback={<LoadingSkeleton rows={1} />}>
                  <DocumentSample small />
                </Suspense>
              </div>
            </article>
            <article>
              <span className={styles.recordIcon} aria-hidden="true">
                <Clock size={21} />
              </span>
              <h3>เวลาเรียนที่บันทึก</h3>
              <p>ระบบนับช่วงที่รับชมวิดีโอตามเงื่อนไขของบทเรียน และตัดช่วงเวลาที่ซ้ำกันออก</p>
            </article>
            <article>
              <span className={styles.recordIcon} aria-hidden="true">
                <CheckCircle2 size={21} />
              </span>
              <h3>ความก้าวหน้าของผู้เรียน</h3>
              <p>ตรวจสอบบทเรียนที่เรียนจบ ผลประเมิน และรายการที่ต้องทำต่อได้ในหน้าหลักสูตร</p>
            </article>
            <article className={styles.recordWide}>
              <div>
                <span className={styles.recordIcon} aria-hidden="true">
                  <GraduationCap size={21} />
                </span>
                <h3>เกณฑ์การสำเร็จหลักสูตร</h3>
                <p>ผู้สอนระบุลำดับบทเรียนและเกณฑ์ประเมินไว้ในรายละเอียดหลักสูตร ผู้เรียนเปิดทบทวนเงื่อนไขได้ตั้งแต่ก่อนสมัคร</p>
              </div>
            </article>
          </div>
        </section>

        {/* ---------- Training Modes Band ---------- */}
        <Suspense fallback={<LoadingSkeleton label="กำลังโหลดรูปแบบการอบรม" />}>
          <CourseTypes />
        </Suspense>

        {/* ---------- Upcoming Cohorts & College Announcements ---------- */}
        <Suspense fallback={<LoadingSkeleton label="กำลังโหลดประกาศและรอบอบรม" />}>
          <Events />
        </Suspense>

        {/* ---------- Verify Document & FAQ ---------- */}
        <section id="verify" className={styles.support}>
          <div className={styles.supportGrid}>
            <div className={styles.verifyPanel}>
              <span className={`${styles.sectionEyebrow} ${styles.eyebrowSky}`}>
                <QrCode size={14} aria-hidden /> สำหรับหน่วยงานและผู้เรียน
              </span>
              <h2>ตรวจสอบวุฒิบัตร</h2>
              <p>กรอกรหัสที่พิมพ์บนเอกสาร เพื่อดูข้อมูลผู้ได้รับและสถานะล่าสุดจากทะเบียน</p>
              <VerifyCodeForm autoFocus={false} />
            </div>
            <div>
              <span className={`${styles.sectionEyebrow} ${styles.eyebrowSun}`}>
                <Sparkles size={14} aria-hidden /> ข้อมูลที่ควรรู้
              </span>
              <h2>คำถามก่อนเริ่มเรียน</h2>
              <div className={styles.faq}>
                {questions.map(([q, a]) => (
                  <details key={q}>
                    <summary>
                      {q}
                      <ChevronDown size={18} aria-hidden />
                    </summary>
                    <p>{a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Cartoon Sunrise Closing CTA ---------- */}
        <div className={styles.closingWrap}>
          <section className={styles.closing}>
            <ClosingCartoonScenery />
            <div className={styles.closingInner}>
              <span className={styles.sectionEyebrow}>
                <Trees size={14} aria-hidden /> เติบโตทักษะใหม่ไปกับวิทยาลัย
              </span>
              <h2>สมัครเข้าอบรมกับวิทยาลัย</h2>
              <p>สร้างบัญชีผู้เรียนเพื่อเลือกหลักสูตรที่เหมาะกับคุณ และสะสมวุฒิบัตรรับรองทักษะวิชาชีพ</p>
              <div className={styles.actions}>
                <Link href="/register" className={styles.primaryBtn}>
                  สร้างบัญชีผู้เรียน <ArrowRight size={17} aria-hidden />
                </Link>
                <Link href="/courses" className={styles.secondaryBtn}>
                  ดูหลักสูตรทั้งหมด
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerGrid}>
          <div>
            <BrandLogo />
            <p>
              {DEFAULT_ISSUER_TH}
              <br />
              ระบบอบรมเพื่อพัฒนาทักษะวิชาชีพ
            </p>
          </div>
          <FooterLinks
            title="การอบรม"
            links={[
              ["/courses", "หลักสูตรทั้งหมด"],
              ["/programs", "หลักสูตรอบรม"],
              ["/announcements", "ประกาศและข่าวสาร"],
            ]}
          />
          <FooterLinks
            title="บัญชีและเอกสาร"
            links={[
              ["/login", "เข้าสู่ระบบ"],
              ["/register", "สมัครสมาชิก"],
              ["/verify", "ตรวจสอบเอกสาร"],
              ["/privacy", "นโยบายความเป็นส่วนตัว"],
            ]}
          />
        </div>
        <p className={styles.copyright}>
          © {new Date().getFullYear()} {BRAND_NAME}
        </p>
      </footer>
    </div>
  );
}

async function LandingNumbers() {
  const stats = await landingStats();
  const numbers = [
    ["หลักสูตรที่เผยแพร่", stats.courses],
    ["บทเรียนวิดีโอ", stats.lessons],
    ["ชั่วโมงหลักสูตรรวม", stats.courseHours],
    ["เอกสารที่ออกแล้ว", stats.certificates],
  ] as const;
  return (
    <dl className={styles.numbers}>
      {numbers.map(([label, value]) => (
        <div key={label} className={styles.statChip}>
          <dt>{label}</dt>
          <dd>{value.toLocaleString("th-TH")}</dd>
        </div>
      ))}
    </dl>
  );
}

async function FeaturedCoursesSection() {
  const courses = await featuredCourses();
  if (!courses.length) return null;
  return (
    <>
      <HillWaveDivider tone="sky" />
      <section className={styles.skyBand} aria-labelledby="featured-courses-title">
        <div className={styles.container}>
          <div className={styles.headingRow}>
            <div>
              <span className={`${styles.sectionEyebrow} ${styles.eyebrowSky}`}>
                <BookOpen size={14} aria-hidden /> คลังความรู้เปิดรับสมัคร
              </span>
              <h2 id="featured-courses-title">หลักสูตรที่น่าสนใจ</h2>
            </div>
            <More href="/courses">ดูหลักสูตรทั้งหมด</More>
          </div>
          <div className={styles.featuredGrid}>
            {courses.map((c) => {
              const typeInfo = COURSE_TYPE_INFO[asCourseType(c.course_type)];
              return (
                <Link key={c.id} href={`/courses/${c.slug}`} className={`group ${styles.courseCard}`}>
                  <div className={styles.courseThumb}>
                    <span className={styles.courseThumbBadge}>{typeInfo.short}</span>
                    <CourseCover videoId={c.cover_video_id} title={c.title} className="h-full w-full" />
                  </div>
                  <div className={styles.courseBody}>
                    <h3 className={styles.courseTitle}>{c.title}</h3>
                    {c.description && <p className={styles.courseDesc}>{c.description}</p>}
                    <div className={styles.courseMeta}>
                      <span>
                        <PlayCircle size={13} aria-hidden /> {c.lesson_count} บทเรียน
                      </span>
                      {c.total_duration_sec > 0 && (
                        <span>
                          <Clock size={13} aria-hidden /> {formatStudyDurationTh(c.total_duration_sec)}
                        </span>
                      )}
                      {c.learner_count > 0 && (
                        <span>
                          <Users size={13} aria-hidden /> {c.learner_count.toLocaleString("th-TH")} ผู้เรียน
                        </span>
                      )}
                    </div>
                    <span className={styles.courseCta}>
                      ดูรายละเอียดหลักสูตร <ArrowRight size={15} aria-hidden />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
      <HillWaveDivider flip tone="sky" />
    </>
  );
}

async function CourseTypes() {
  const stats = await landingStats();
  const counts = { certified_training: stats.certifiedTraining, short_course: stats.shortCourses };
  return (
    <>
      <HillWaveDivider tone="meadow" />
      <section id="courses" className={styles.band}>
        <div className={styles.container}>
          <div className={styles.headingRow}>
            <div>
              <span className={styles.sectionEyebrow}>
                <Trees size={14} aria-hidden /> เส้นทางการเรียนของวิทยาลัย
              </span>
              <h2>เลือกรูปแบบการอบรม</h2>
            </div>
            {stats.courses > 0 && <More href="/courses">ทั้งหมด {stats.courses} หลักสูตร</More>}
          </div>
          {stats.courses ? (
            <div className={styles.catalogue}>
              {COURSE_TYPES.map((type, idx) => (
                <Link href={`/courses?type=${type}`} key={type}>
                  <span className={`${styles.catalogueBadge} ${idx === 0 ? styles.catSky : styles.catLeaf}`}>
                    <Award size={14} aria-hidden /> {COURSE_TYPE_INFO[type].short}
                  </span>
                  <h3>{COURSE_TYPE_INFO[type].label}</h3>
                  <p>{COURSE_TYPE_INFO[type].description}</p>
                  <span>
                    {counts[type] ? `ดู ${counts[type]} หลักสูตร` : "ยังไม่มีหลักสูตรที่เปิด"} <ArrowRight size={16} aria-hidden />
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className={styles.empty}>ยังไม่มีหลักสูตรที่เผยแพร่</p>
          )}
        </div>
      </section>
      <HillWaveDivider flip tone="meadow" />
    </>
  );
}

const landingEvents = cache(async () => {
  if (usePreviewMock()) {
    return {
      upcoming: PREVIEW_UPCOMING,
      announcements: PREVIEW_ANNOUNCEMENTS,
      hasEvents: true,
    };
  }
  const [upcoming, announcements] = await Promise.all([listUpcomingCohorts(3), listPublicAnnouncements({ limit: 3 })]);
  return { upcoming, announcements, hasEvents: upcoming.length > 0 || announcements.length > 0 };
});

async function EventNav() {
  const { hasEvents } = await landingEvents();
  return <LandingNav hasEvents={hasEvents} />;
}

async function Events() {
  const { upcoming, announcements, hasEvents } = await landingEvents();
  if (!hasEvents) return null;
  return (
    <section id="events" className={styles.container}>
      {!!upcoming.length && (
        <div>
          <div className={styles.headingRow}>
            <div>
              <span className={styles.sectionEyebrow}>
                <CalendarDays size={14} aria-hidden /> รอบอบรมเปิดรับสมัคร
              </span>
              <h2>กิจกรรมที่กำลังจะเกิดขึ้น</h2>
            </div>
            <More href="/programs">หลักสูตรอบรมทั้งหมด</More>
          </div>
          <div className={styles.notices}>
            {upcoming.map((c) => (
              <Link href={`/programs/${c.program_slug}`} key={c.id}>
                <span className={styles.date}>
                  {formatDateTh(c.starts_at)} · {COHORT_PHASE[c.phase]?.label}
                </span>
                <h3>{c.program_title}</h3>
                <p>{c.title}</p>
                <small>
                  {cohortWhen({
                    phase: c.phase,
                    registrationOpensAt: c.registration_opens_at,
                    registrationClosesAt: c.registration_closes_at,
                    startsAt: c.starts_at,
                  })}
                </small>
              </Link>
            ))}
          </div>
        </div>
      )}
      {!!announcements.length && (
        <div>
          <div className={styles.headingRow}>
            <div>
              <span className={`${styles.sectionEyebrow} ${styles.eyebrowSky}`}>
                <Sparkles size={14} aria-hidden /> ข่าวสารจากวิทยาลัย
              </span>
              <h2>ประกาศและข่าวสาร</h2>
            </div>
            <More href="/announcements">ประกาศทั้งหมด</More>
          </div>
          <div className={styles.notices}>
            {announcements.map((a) => (
              <Link href={`/announcements/${a.slug}`} key={a.id}>
                <span className={styles.date}>
                  {formatDateTh(a.publish_at)} · {ANNOUNCEMENT_KIND[a.kind] ?? a.kind}
                  {a.is_pinned && " · ปักหมุด"}
                </span>
                <h3>{a.title}</h3>
                {a.summary && <p>{a.summary}</p>}
                {a.event_starts_at && <small>{formatDateRangeTh(a.event_starts_at, a.event_ends_at)}</small>}
                {a.location && <small>{a.location}</small>}
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
