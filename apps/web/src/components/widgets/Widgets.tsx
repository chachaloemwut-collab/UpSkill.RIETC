"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { useInView } from "@/components/ui/motion";
import { haptic, spring, springs } from "@/components/buttons/physics";
import { useSprings } from "@/components/buttons/shared";
import { Ticker } from "./Ticker";
import "./widgets.css";

/* ---------- Tile ---------- */
export interface WidgetTileProps {
  title?: string;
  /** Dark tiles for the one or two things that should catch the eye. */
  tone?: "light" | "dark" | "accent";
  /** Width in grid columns (1–4) and height in rows (1–2). */
  cols?: 1 | 2 | 3 | 4;
  rows?: 1 | 2;
  children: React.ReactNode;
  className?: string;
}

/** A dashboard tile. Tiles rise into place one after another the first time the grid scrolls into view. */
export function WidgetTile({ title, tone = "light", cols = 1, rows = 1, children, className }: WidgetTileProps) {
  return (
    <section className={cn("wt", className)} data-tone={tone} style={{ gridColumn: `span ${cols}`, gridRow: `span ${rows}` }} aria-label={title}>
      {title && <h3 className="wt-title">{title}</h3>}
      {children}
    </section>
  );
}

/** Grid for tiles: 4 columns on wide screens, 2 on phones. */
export function WidgetGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useInView(ref);
  return (
    <div ref={ref} className={cn("wg", className)} data-seen={seen || undefined}>
      {React.Children.map(children, (c, i) => <div className="wg-cell" style={{ "--i": i } as React.CSSProperties}>{c}</div>)}
    </div>
  );
}

/* ---------- Goal ring ---------- */
export interface GoalRingProps {
  value: number;
  goal: number;
  label: string;
  unit?: string;
  className?: string;
}

/**
 * วงเป้าหมาย (เช่น นาทีที่เรียนวันนี้): the ring fills on a spring with a little overshoot, the number turns like a
 * meter, and when the goal is reached the ring closes with a pulse and turns to the success color.
 */
export function GoalRing({ value, goal, label, unit, className }: GoalRingProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useInView(ref);
  const arc = React.useRef<SVGCircleElement>(null);
  const shown = React.useRef(0);
  const springs$ = useSprings();
  const target = seen ? Math.min(1, value / Math.max(1, goal)) : 0;
  React.useEffect(() => {
    const el = arc.current;
    if (!el) return;
    springs$.run("p", shown.current, target, (p) => {
      shown.current = p;
      el.style.strokeDashoffset = String(100 - Math.max(0, p) * 100);
    }, springs.snappy);
  }, [target, springs$]);
  const done = value >= goal;
  return (
    <div ref={ref} className={cn("gr", className)} data-done={done || undefined}>
      <svg viewBox="0 0 100 100" aria-hidden className="gr-svg">
        <circle cx="50" cy="50" r="42" className="gr-track" />
        <circle ref={arc} cx="50" cy="50" r="42" className="gr-arc" pathLength={100} />
      </svg>
      <div className="gr-center">
        <Ticker value={seen ? value : 0} className="gr-value" />
        <span className="gr-label">{unit ? `${label} (${unit})` : label}</span>
        <span className="gr-goal">เป้า {goal.toLocaleString("th-TH")}</span>
      </div>
    </div>
  );
}

/* ---------- Focus timer ---------- */
/**
 * จับเวลาอ่านหนังสือ: the ring empties as the time runs down, the seconds hand-sweep is smooth (not ticking), and
 * at the end the ring fills back with a bounce and the page title shows that time is up. Space starts and pauses.
 */
export function FocusTimer({ minutes = 25, onDone, className }: { minutes?: number; onDone?: () => void; className?: string }) {
  const total = minutes * 60_000;
  const [state, setState] = React.useState<"idle" | "running" | "paused" | "done">("idle");
  const [left, setLeft] = React.useState(total);
  const endAt = React.useRef(0);
  const ring = React.useRef<SVGCircleElement>(null);
  const done = React.useRef(onDone);
  React.useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  React.useEffect(() => {
    if (state !== "running") return;
    let frame = 0;
    let lastShown = -1;
    const tick = () => {
      const ms = Math.max(0, endAt.current - Date.now());
      ring.current?.style.setProperty("stroke-dashoffset", String(100 - (ms / total) * 100));
      const s = Math.ceil(ms / 1000);
      if (s !== lastShown) {
        lastShown = s;
        setLeft(ms);
      }
      if (ms <= 0) {
        setState("done");
        haptic(60);
        done.current?.();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [state, total]);

  const toggle = () => {
    if (state === "running") {
      setState("paused");
      setLeft(Math.max(0, endAt.current - Date.now()));
    } else {
      const from = state === "done" ? total : left;
      if (state === "done") setLeft(total);
      endAt.current = Date.now() + from;
      setState("running");
    }
  };
  const reset = () => {
    setState("idle");
    setLeft(total);
    ring.current?.style.setProperty("stroke-dashoffset", "0");
  };
  const s = Math.ceil(left / 1000);
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return (
    <div className={cn("ft", className)} data-state={state}>
      <svg viewBox="0 0 100 100" aria-hidden className="ft-svg">
        <circle cx="50" cy="50" r="44" className="ft-track" />
        <circle ref={ring} cx="50" cy="50" r="44" className="ft-arc" pathLength={100} />
      </svg>
      <div className="ft-center">
        <span className="ft-time" role="timer" aria-live="off" aria-label={`เหลือ ${Math.floor(s / 60)} นาที ${s % 60} วินาที`}>{mm}:{ss}</span>
        <span className="ft-label">{state === "done" ? "ครบเวลาแล้ว" : state === "running" ? "กำลังอ่าน" : state === "paused" ? "พักไว้" : "จับเวลาอ่าน"}</span>
      </div>
      <div className="ft-actions">
        <button type="button" className="ft-btn" onClick={toggle} aria-label={state === "running" ? "พัก" : "เริ่ม"}>
          <svg viewBox="0 0 24 24" aria-hidden fill="currentColor">{state === "running" ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5.5v13l10.5-6.5z" />}</svg>
        </button>
        {state !== "idle" && (
          <button type="button" className="ft-btn ft-reset" onClick={reset} aria-label="เริ่มใหม่">
            <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" /></svg>
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- Sparkline ---------- */
export interface TrendLineProps {
  points: number[];
  label: string;
  /** Names for each point (e.g. dates), read on hover. */
  labels?: string[];
  format?: (n: number) => string;
  className?: string;
}

const linePath = (pts: number[], w: number, h: number, pad = 6) => {
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  return pts.map((v, i) => [pad + (i / Math.max(1, pts.length - 1)) * (w - pad * 2), pad + (1 - (v - min) / span) * (h - pad * 2)] as const);
};

/**
 * เส้นแนวโน้ม (เช่น คะแนนสอบย่อย): the line draws itself from left to right, the latest point pulses, and a badge
 * says how much it moved from the first point. Dragging or hovering slides a marker along the line and shows that
 * point's value; arrow keys do the same.
 */
export function TrendLine({ points, label, labels, format = (n) => n.toLocaleString("th-TH"), className }: TrendLineProps) {
  const W = 220, H = 80;
  const xy = linePath(points, W, H);
  const d = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const last = xy.at(-1) ?? [0, 0];
  const first = points[0] ?? 0;
  const latest = points.at(-1) ?? 0;
  const delta = latest - first;
  const [at, setAt] = React.useState<number | null>(null);
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useInView(ref);
  const pick = (clientX: number, el: Element) => {
    const r = el.getBoundingClientRect();
    setAt(Math.round(((clientX - r.left) / r.width) * (points.length - 1)));
  };
  const i = at === null ? null : Math.max(0, Math.min(points.length - 1, at));
  const p = i === null ? null : xy[i];
  const gid = React.useId().replace(/:/g, "");
  return (
    <div ref={ref} className={cn("tl", className)} data-seen={seen || undefined}>
      <div className="tl-head">
        <span className="tl-label">{label}</span>
        <span className="tl-delta" data-dir={delta > 0 ? "up" : delta < 0 ? "down" : "flat"}>{delta > 0 ? "+" : ""}{format(delta)}</span>
      </div>
      <Ticker value={i === null ? latest : (points[i] ?? 0)} format={format} className="tl-value" />
      {i !== null && labels?.[i] && <span className="tl-when">{labels[i]}</span>}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="tl-svg"
        role="slider"
        tabIndex={0}
        aria-label={`${label} รายจุด`}
        aria-valuemin={0}
        aria-valuemax={points.length - 1}
        aria-valuenow={i ?? points.length - 1}
        aria-valuetext={`${labels?.[i ?? points.length - 1] ?? ""} ${format(points[i ?? points.length - 1] ?? 0)}`}
        onPointerMove={(e) => pick(e.clientX, e.currentTarget)}
        onPointerDown={(e) => pick(e.clientX, e.currentTarget)}
        onPointerLeave={() => setAt(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            setAt(Math.max(0, Math.min(points.length - 1, (i ?? points.length - 1) + (e.key === "ArrowRight" ? 1 : -1))));
          }
        }}
        onBlur={() => setAt(null)}
      >
        <defs>
          <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="currentColor" stopOpacity="0.25" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${d} L${last[0]},${H} L${xy[0]?.[0] ?? 0},${H} Z`} fill={`url(#${gid})`} className="tl-area" />
        <path d={d} className="tl-line" pathLength={1} />
        <circle cx={last[0]} cy={last[1]} r="3.5" className="tl-dot" />
        <circle cx={last[0]} cy={last[1]} r="3.5" className="tl-ping" />
        {p && (
          <g className="tl-mark">
            <line x1={p[0]} x2={p[0]} y1={0} y2={H} />
            <circle cx={p[0]} cy={p[1]} r="4.5" />
          </g>
        )}
      </svg>
    </div>
  );
}

/* ---------- Week bars ---------- */
export interface WeekBarsProps {
  values: number[];
  labels: string[];
  /** Bar to stand out (usually today). */
  highlight?: number;
  unit?: string;
  label: string;
  className?: string;
}

/**
 * แท่งรายสัปดาห์: bars grow from the floor one after another with a small overshoot; the highlighted bar is filled
 * and carries its value in a tag. Hover or focus any bar to read it. The total turns like a meter.
 */
export function WeekBars({ values, labels, highlight = values.length - 1, unit = "", label, className }: WeekBarsProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useInView(ref);
  const max = Math.max(1, ...values);
  const total = values.reduce((a, b) => a + b, 0);
  return (
    <div ref={ref} className={cn("wb", className)} data-seen={seen || undefined}>
      <div className="wb-head">
        <Ticker value={seen ? total : 0} className="wb-total" />
        <span className="wb-label">{label}{unit && ` (${unit})`}</span>
      </div>
      <ol className="wb-bars">
        {values.map((v, i) => (
          <li key={i} className="wb-col" data-hi={i === highlight || undefined} style={{ "--h": v / max, "--i": i } as React.CSSProperties}>
            <span className="wb-bar" tabIndex={0} aria-label={`${labels[i] ?? ""} ${v.toLocaleString("th-TH")} ${unit}`}>
              <span className="wb-tag" aria-hidden>{v.toLocaleString("th-TH")}</span>
            </span>
            <span className="wb-day" aria-hidden>{labels[i]}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ---------- Course journey ---------- */
export interface JourneyArcProps {
  done: number;
  total: number;
  from?: string;
  to?: string;
  className?: string;
}

/**
 * เส้นทางหลักสูตร: a dotted arc from the first lesson to the certificate. A small book glides along it to where the
 * learner is, tilting with the curve, and the part already travelled fills in. Under it: how many lessons are left.
 */
export function JourneyArc({ done, total, from = "บทแรก", to = "เกียรติบัตร", className }: JourneyArcProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useInView(ref);
  const path = React.useRef<SVGPathElement>(null);
  const trail = React.useRef<SVGPathElement>(null);
  const icon = React.useRef<SVGGElement>(null);
  const pos = React.useRef(0);
  const springs$ = useSprings();
  const target = seen ? Math.min(1, done / Math.max(1, total)) : 0;
  React.useEffect(() => {
    const p = path.current;
    const g = icon.current;
    const t = trail.current;
    if (!p || !g || !t) return;
    const len = p.getTotalLength();
    springs$.run("j", pos.current, target, (f) => {
      pos.current = f;
      const k = Math.max(0, Math.min(1, f));
      const a = p.getPointAtLength(k * len);
      const b = p.getPointAtLength(Math.min(len, k * len + 1));
      const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      g.setAttribute("transform", `translate(${a.x} ${a.y}) rotate(${angle})`);
      t.style.strokeDashoffset = String(1 - k);
    }, { stiffness: 90, damping: 16, mass: 1 });
  }, [target, springs$]);
  const left = Math.max(0, total - done);
  return (
    <div ref={ref} className={cn("ja", className)}>
      <svg viewBox="0 0 300 90" className="ja-svg" aria-hidden>
        <path ref={path} d="M16 74 Q150 -6 284 74" className="ja-dots" />
        <path ref={trail} d="M16 74 Q150 -6 284 74" className="ja-trail" pathLength={1} />
        <circle cx="284" cy="74" r="5" className="ja-end" />
        <g ref={icon} className="ja-icon">
          <g transform="translate(-9 -9)">
            <rect width="18" height="18" rx="5" />
            <path d="M5 5.5h3.5v7H5zM9.5 5.5H13v7H9.5" />
          </g>
        </g>
      </svg>
      <div className="ja-ends">
        <span>{from}</span>
        <span className="ja-left" role="status">{left === 0 ? "เรียนครบแล้ว" : `เหลืออีก ${left} บท`}</span>
        <span>{to}</span>
      </div>
    </div>
  );
}

/* ---------- School day arc ---------- */
export interface Period {
  name: string;
  /** "08:30" */
  start: string;
  end: string;
}
export interface DayArcProps {
  periods: Period[];
  /** For a fixed demo time; otherwise the clock is used and moves by itself. */
  now?: Date;
  className?: string;
}
const toMin = (t: string) => {
  const [h = "0", m = "0"] = t.split(":");
  return Number(h) * 60 + Number(m);
};

/**
 * วันเรียน: the school day as a hill from the first period to the last. A sun dot climbs it as the day goes on
 * and the current period is named under it with how many minutes are left; before school and after school say so.
 * It keeps itself up to date once a minute.
 */
export function DayArc({ periods, now, className }: DayArcProps) {
  const [clock, setClock] = React.useState(() => now ?? new Date(0));
  const [ticking, setTicking] = React.useState(false);
  React.useEffect(() => {
    if (now) return;
    const tick = () => {
      setClock(new Date());
      setTicking(true);
    };
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [now]);
  const t = now ?? clock;
  const m = t.getHours() * 60 + t.getMinutes();
  const startM = toMin(periods[0]?.start ?? "08:00");
  const endM = toMin(periods.at(-1)?.end ?? "16:00");
  const f = Math.max(0, Math.min(1, (m - startM) / Math.max(1, endM - startM)));
  const W = 300, H = 90;
  const x = 14 + f * (W - 28);
  const y = H - 14 - Math.sin(f * Math.PI) * (H - 30);
  const curve = Array.from({ length: 41 }, (_, i) => {
    const g = i / 40;
    return `${i ? "L" : "M"}${(14 + g * (W - 28)).toFixed(1)},${(H - 14 - Math.sin(g * Math.PI) * (H - 30)).toFixed(1)}`;
  }).join(" ");
  const cur = periods.find((p) => m >= toMin(p.start) && m < toMin(p.end));
  const next = periods.find((p) => toMin(p.start) > m);
  const ready = Boolean(now) || ticking;
  const status = !ready ? "" : m < startM ? `ยังไม่เข้าเรียน · คาบแรก ${periods[0]?.start ?? ""}` : m >= endM ? "เลิกเรียนแล้ว" : cur ? `${cur.name} · เหลือ ${toMin(cur.end) - m} นาที` : next ? `พัก · ต่อไป ${next.name} ${next.start}` : "";
  return (
    <div className={cn("da", className)} data-ready={ready || undefined}>
      <svg viewBox={`0 0 ${W} ${H}`} className="da-svg" aria-hidden>
        <line x1="8" x2={W - 8} y1={H - 14} y2={H - 14} className="da-ground" />
        <path d={curve} className="da-curve" />
        {periods.map((p) => {
          const g = (toMin(p.start) - startM) / Math.max(1, endM - startM);
          return <line key={p.name + p.start} x1={14 + g * (W - 28)} x2={14 + g * (W - 28)} y1={H - 18} y2={H - 10} className="da-tick" />;
        })}
        <circle cx={x} cy={y} r="7" className="da-sun" />
      </svg>
      <div className="da-ends">
        <span>{periods[0]?.start}</span>
        <span className="da-now" role="status">{status}</span>
        <span>{periods.at(-1)?.end}</span>
      </div>
    </div>
  );
}

/* ---------- Countdown ticket ---------- */
export interface CountdownTicketProps {
  title: string;
  when: Date;
  place?: string;
  note?: string;
  className?: string;
}
const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * ตั๋วนับถอยหลัง (สอบ อบรม ส่งงาน): a ticket with a torn edge; days, hours and minutes turn like a meter. In the last
 * hour the ticket starts a slow glow, and once the time has come it stamps "ถึงเวลาแล้ว" across itself.
 */
export function CountdownTicket({ title, when, place, note, className }: CountdownTicketProps) {
  const [now, setNow] = React.useState(0);
  React.useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  const ms = now ? when.getTime() - now : Number.NaN;
  const over = ms <= 0;
  const s = Math.max(0, Math.floor((Number.isNaN(ms) ? 0 : ms) / 1000));
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const dateText = when.toLocaleString("th-TH", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <article className={cn("ct", className)} data-soon={(!over && s < 3600) || undefined} data-over={(now > 0 && over) || undefined}>
      <div className="ct-top">
        <span className="ct-kicker">นับถอยหลัง</span>
        <h3 className="ct-title">{title}</h3>
        <span className="ct-when">{dateText}{place ? ` · ${place}` : ""}</span>
      </div>
      <div className="ct-tear" aria-hidden />
      <div className="ct-bottom" role="timer" aria-label={now ? (over ? "ถึงเวลาแล้ว" : `อีก ${days} วัน ${hours} ชั่วโมง ${mins} นาที`) : undefined}>
        {[["วัน", days], ["ชม.", hours], ["นาที", mins], ["วิ", secs]].map(([u, v]) => (
          <span key={u as string} className="ct-unit">
            <Ticker value={v as number} format={(n) => (u === "วัน" ? String(n) : pad2(n))} className="ct-num" />
            <span className="ct-u">{u}</span>
          </span>
        ))}
        {note && <span className="ct-note">{note}</span>}
      </div>
      <span className="ct-stamp" aria-hidden>ถึงเวลาแล้ว</span>
    </article>
  );
}

/* ---------- Activity heat grid ---------- */
export interface HeatGridProps {
  /** One entry per day, oldest first. */
  days: { date: string; count: number }[];
  label: string;
  unit?: string;
  className?: string;
}

/**
 * ตารางความถี่ (เช่น วันที่เข้าเรียน): one square per day in week columns, darker for more. The squares fade in in a
 * diagonal wave, and focusing or hovering one says its date and count. A legend shows the five shades.
 */
export function HeatGrid({ days, label, unit = "ครั้ง", className }: HeatGridProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useInView(ref);
  const max = Math.max(1, ...days.map((d) => d.count));
  const [hover, setHover] = React.useState<number | null>(null);
  const level = (c: number) => (c <= 0 ? 0 : Math.min(4, Math.ceil((c / max) * 4)));
  const h = hover === null ? null : days[hover];
  return (
    <div ref={ref} className={cn("hg", className)} data-seen={seen || undefined}>
      <div className="hg-head">
        <span className="hg-label">{label}</span>
        <span className="hg-read" aria-live="polite">{h ? `${h.date}: ${h.count} ${unit}` : `${days.filter((d) => d.count > 0).length} จาก ${days.length} วัน`}</span>
      </div>
      <div className="hg-grid" role="grid" aria-label={label}>
        {days.map((d, i) => (
          <span
            key={d.date}
            role="gridcell"
            tabIndex={i === days.length - 1 ? 0 : -1}
            className="hg-cell"
            data-l={level(d.count)}
            aria-label={`${d.date} ${d.count} ${unit}`}
            style={{ "--x": Math.floor(i / 7), "--y": i % 7 } as React.CSSProperties}
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            onKeyDown={(e) => {
              const step = ({ ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 } as Record<string, number>)[e.key];
              if (!step) return;
              e.preventDefault();
              const cells = e.currentTarget.parentElement?.children;
              (cells?.[Math.max(0, Math.min(days.length - 1, i + step))] as HTMLElement | undefined)?.focus();
            }}
          />
        ))}
      </div>
      <div className="hg-legend" aria-hidden>
        <span>น้อย</span>
        {[0, 1, 2, 3, 4].map((l) => <i key={l} className="hg-cell" data-l={l} />)}
        <span>มาก</span>
      </div>
    </div>
  );
}

/* ---------- Stat pill ---------- */
/** A label and a number side by side; the number turns like a meter when it changes and the pill gives a small pop. */
export function StatPill({ label, value, format, className }: { label: string; value: number; format?: (n: number) => string; className?: string }) {
  const el = React.useRef<HTMLSpanElement>(null);
  const prev = React.useRef(value);
  React.useEffect(() => {
    if (prev.current === value) return;
    prev.current = value;
    const node = el.current;
    if (node) spring(0.92, 1, (s) => (node.style.scale = String(s)), { ...springs.bouncy, velocity: 3 });
  }, [value]);
  return (
    <span ref={el} className={cn("sp", className)}>
      <span className="sp-label">{label}</span>
      <Ticker value={value} {...(format ? { format } : {})} className="sp-value" />
    </span>
  );
}
