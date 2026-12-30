"use client";

import * as React from "react";
import { BookmarkPlus, CheckCircle2, Eye, FastForward, Lock, RotateCcw, RotateCw, ShieldCheck, Subtitles } from "lucide-react";
import { PlayPauseButton } from "@/components/media";
import { haptic, shakeX } from "@/components/buttons/physics";
import { cn } from "@/lib/utils";
import "./study.css";

export function formatVideoTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`;
}

/* ---------- WatchIntegrityPill ---------- */
export interface WatchIntegrityPillProps {
  watchedSec: number;
  durationSec: number;
  requiredPercent?: number;
  active?: boolean;
  className?: string;
}

/** Shows real-time verified watch-time progress against the course minimum requirement. */
export function WatchIntegrityPill({
  watchedSec,
  durationSec,
  requiredPercent = 90,
  active = false,
  className,
}: WatchIntegrityPillProps) {
  const pct = durationSec > 0 ? Math.min(100, Math.round((watchedSec / durationSec) * 100)) : 0;
  const passed = pct >= requiredPercent;
  const remainingSec = Math.max(0, Math.ceil((durationSec * requiredPercent) / 100 - watchedSec));

  return (
    <div className={cn("stu-integrity", className)} data-passed={passed} role="status" aria-live="polite">
      <div className="flex items-center gap-2 min-w-0">
        {passed ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[hsl(var(--success))]" aria-hidden />
        ) : (
          <span className="stu-dot" data-live={active} aria-hidden />
        )}
        <span className="font-medium truncate">
          {passed
            ? `ผ่านเกณฑ์เวลาเรียนแล้ว (${pct}%)`
            : active
              ? `กำลังบันทึกเวลาเรียนจริง · ${pct}% / ${requiredPercent}%`
              : `พักการรับชม · บันทึกแล้ว ${pct}% / ${requiredPercent}%`}
        </span>
      </div>
      <span className="flex items-center gap-1 text-xs text-muted-foreground tabular-nums shrink-0">
        <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden />
        {passed ? "พร้อมทำแบบทดสอบ" : `เหลืออีก ${formatVideoTime(remainingSec)}`}
      </span>
    </div>
  );
}

/* ---------- AuthorPreviewBanner ---------- */
export interface AuthorPreviewBannerProps {
  checkpointSec?: number;
  onJumpCheckpoint?: () => void;
  onResetPreview?: () => void;
  className?: string;
}

/** Clear non-issuing banner shown when an instructor/author previews and tests a course freely. */
export function AuthorPreviewBanner({ checkpointSec, onJumpCheckpoint, onResetPreview, className }: AuthorPreviewBannerProps) {
  return (
    <div className={cn("stu-author-bar", className)} role="status" aria-live="polite">
      <div className="flex items-center gap-2 min-w-0">
        <Eye className="h-4 w-4 shrink-0 text-[hsl(var(--warning))]" aria-hidden />
        <span className="font-medium">
          โหมดทดลองสำหรับผู้สอน · กรอวิดีโอและลองตอบได้อิสระ (ไม่บันทึกเวลาเรียนและไม่ออกวุฒิบัตรจริง)
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        {checkpointSec !== undefined && onJumpCheckpoint && (
          <button
            type="button"
            className="stu-ts-chip"
            onClick={() => {
              haptic(8);
              onJumpCheckpoint();
            }}
          >
            <FastForward className="h-3.5 w-3.5" aria-hidden /> ไปจุดคำถาม ({formatVideoTime(checkpointSec)})
          </button>
        )}
        {onResetPreview && (
          <button
            type="button"
            className="stu-tag-pill"
            onClick={() => {
              haptic(8);
              onResetPreview();
            }}
          >
            เริ่มทดลองใหม่
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- StudySeekBar ---------- */
export interface SeekMarker {
  sec: number;
  label?: string;
}

export interface StudySeekBarProps {
  currentSec: number;
  durationSec: number;
  verifiedSec?: number;
  allowSeekForward?: boolean;
  markers?: SeekMarker[];
  onSeek: (sec: number) => void;
  onBlockedSeek?: () => void;
  className?: string;
}

/** Mobile-touchable timeline showing total length, verified watched range, bookmark markers, and anti-skip guard. */
export function StudySeekBar({
  currentSec,
  durationSec,
  verifiedSec = currentSec,
  allowSeekForward = false,
  markers = [],
  onSeek,
  onBlockedSeek,
  className,
}: StudySeekBarProps) {
  const trackRef = React.useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const [hoverSec, setHoverSec] = React.useState<number | null>(null);

  const safeDuration = Math.max(1, durationSec);
  const shownSec = dragging && hoverSec !== null ? hoverSec : currentSec;
  const pct = Math.min(100, Math.max(0, (shownSec / safeDuration) * 100));
  const verifiedPct = Math.min(100, Math.max(0, (verifiedSec / safeDuration) * 100));

  const secFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return currentSec;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    return Math.round(ratio * safeDuration);
  };

  const commitSeek = (target: number) => {
    const maxAllowed = allowSeekForward ? safeDuration : Math.max(verifiedSec, currentSec);
    if (target > maxAllowed + 1) {
      if (trackRef.current) shakeX(trackRef.current, 6);
      haptic(18);
      onBlockedSeek?.();
      onSeek(maxAllowed);
      return;
    }
    onSeek(Math.max(0, Math.min(safeDuration, target)));
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label="แถบเวลาวิดีโอ"
      aria-valuemin={0}
      aria-valuemax={Math.round(safeDuration)}
      aria-valuenow={Math.round(currentSec)}
      aria-valuetext={`${formatVideoTime(currentSec)} จาก ${formatVideoTime(safeDuration)}`}
      data-dragging={dragging}
      className={cn("stu-seek", className)}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        const s = secFromClientX(e.clientX);
        setHoverSec(s);
      }}
      onPointerMove={(e) => {
        const s = secFromClientX(e.clientX);
        setHoverSec(s);
      }}
      onPointerUp={(e) => {
        if (!dragging) return;
        setDragging(false);
        commitSeek(secFromClientX(e.clientX));
      }}
      onPointerLeave={() => {
        if (!dragging) setHoverSec(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          commitSeek(currentSec - 10);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          commitSeek(currentSec + 10);
        }
      }}
    >
      <div className="stu-seek-track">
        <div className="stu-seek-verified" style={{ width: `${verifiedPct}%` }} />
        <div className="stu-seek-played" style={{ width: `${pct}%` }} />
        {markers.map((m, i) => (
          <span
            key={`${m.sec}-${i}`}
            className="stu-seek-marker"
            style={{ left: `${Math.min(100, Math.max(0, (m.sec / safeDuration) * 100))}%` }}
            title={m.label ?? formatVideoTime(m.sec)}
          />
        ))}
        <div className="stu-seek-thumb" style={{ left: `${pct}%` }} />
        {hoverSec !== null && (
          <span className="stu-seek-tip" style={{ left: `${Math.min(94, Math.max(6, (hoverSec / safeDuration) * 100))}%` }}>
            {formatVideoTime(hoverSec)}
          </span>
        )}
      </div>
    </div>
  );
}

/* ---------- SpeedSelector ---------- */
export const STUDY_SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;

export interface SpeedSelectorProps {
  value: number;
  onChange: (rate: number) => void;
  maxAllowed?: number;
  className?: string;
}

export function SpeedSelector({ value, onChange, maxAllowed = 1.5, className }: SpeedSelectorProps) {
  return (
    <div className={cn("stu-speed", className)} role="group" aria-label="ความเร็ววิดีโอ">
      {STUDY_SPEEDS.map((rate) => {
        const locked = rate > maxAllowed;
        return (
          <button
            key={rate}
            type="button"
            className="stu-speed-btn"
            aria-pressed={value === rate}
            disabled={locked}
            title={locked ? `จำกัดสูงสุด ${maxAllowed}× เพื่อนับเวลาเรียนจริง` : `ความเร็ว ${rate}×`}
            onClick={() => {
              haptic(8);
              onChange(rate);
            }}
          >
            {rate}×
          </button>
        );
      })}
    </div>
  );
}

/* ---------- VideoStudyStage (all-in-one responsive mobile + desktop player shell) ---------- */
export interface VideoStudyStageProps {
  title: string;
  subtitle?: string;
  durationSec: number;
  currentSec: number;
  verifiedSec: number;
  playing: boolean;
  rate: number;
  captionsOn: boolean;
  captionText?: string;
  allowSeekForward?: boolean;
  /** Instructor/author course preview: unlocks free seeking, 2x speed, and hides real certificate tracking. */
  previewMode?: boolean;
  checkpointSec?: number;
  markers?: SeekMarker[];
  onPlayingChange: (playing: boolean) => void;
  onSeek: (sec: number) => void;
  onRateChange: (rate: number) => void;
  onCaptionsChange: (on: boolean) => void;
  onBookmark?: (sec: number) => void;
  onBlockedSeek?: () => void;
  onResetPreview?: () => void;
  children?: React.ReactNode;
  className?: string;
}

/**
 * Mobile-first online video study deck: double-tap left/right to skip ±10s, anti-skip verified seek bar
 * (automatically unlocked in instructor previewMode), speed selector, captions overlay, bookmark button,
 * and verified watch-time pill or author preview banner.
 */
export function VideoStudyStage({
  title,
  subtitle,
  durationSec,
  currentSec,
  verifiedSec,
  playing,
  rate,
  captionsOn,
  captionText,
  allowSeekForward = false,
  previewMode = false,
  checkpointSec,
  markers = [],
  onPlayingChange,
  onSeek,
  onRateChange,
  onCaptionsChange,
  onBookmark,
  onBlockedSeek,
  onResetPreview,
  children,
  className,
}: VideoStudyStageProps) {
  const canSeekFreely = previewMode || allowSeekForward;
  const [tapHint, setTapHint] = React.useState<{ side: "left" | "right" | "lock"; key: number } | null>(null);
  const lastTapRef = React.useRef<{ side: "left" | "right"; at: number }>({ side: "left", at: 0 });
  const hintTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const flashHint = (side: "left" | "right" | "lock") => {
    setTapHint({ side, key: Date.now() });
    if (hintTimer.current) clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setTapHint(null), 700);
  };

  React.useEffect(() => () => {
    if (hintTimer.current) clearTimeout(hintTimer.current);
  }, []);

  const skipBy = (delta: number) => {
    const target = Math.max(0, Math.min(durationSec, currentSec + delta));
    const maxAllowed = canSeekFreely ? durationSec : Math.max(verifiedSec, currentSec);
    if (delta > 0 && target > maxAllowed + 1) {
      haptic(18);
      flashHint("lock");
      onBlockedSeek?.();
      return;
    }
    haptic(8);
    flashHint(delta < 0 ? "left" : "right");
    onSeek(target);
  };

  const handleEdgeTap = (side: "left" | "right") => {
    const now = Date.now();
    if (lastTapRef.current.side === side && now - lastTapRef.current.at < 320) {
      skipBy(side === "left" ? -10 : 10);
      lastTapRef.current.at = 0;
    } else {
      lastTapRef.current = { side, at: now };
    }
  };

  const allMarkers = React.useMemo(
    () => [
      ...(checkpointSec !== undefined ? [{ sec: checkpointSec, label: `จุดคำถามระหว่างเรียน (${formatVideoTime(checkpointSec)})` }] : []),
      ...markers,
    ],
    [checkpointSec, markers],
  );

  return (
    <div className={cn("stu-stage", className)}>
      <div className="stu-viewport">
        {children ?? (
          <div className="flex h-full flex-col justify-between p-4 sm:p-6">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-white/75">{subtitle ?? "วิดีโอบทเรียนออนไลน์"}</p>
                <h3 className="truncate text-sm font-semibold text-white sm:text-base">{title}</h3>
              </div>
              {previewMode ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/90 px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs">
                  <Eye className="h-3 w-3" aria-hidden /> โหมดครู · กรอได้อิสระ
                </span>
              ) : !canSeekFreely ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur">
                  <Lock className="h-3 w-3" aria-hidden /> กันกรอข้าม
                </span>
              ) : null}
            </div>
            <div />
          </div>
        )}

        <div className="stu-tap-zones">
          <button
            type="button"
            className="stu-tap-zone"
            aria-label="แตะสองครั้งเพื่อย้อนหลัง 10 วินาที"
            onClick={() => handleEdgeTap("left")}
          >
            {tapHint?.side === "left" && (
              <span key={tapHint.key} className="stu-ripple">
                <RotateCcw className="h-4 w-4" aria-hidden /> -10 วิ
              </span>
            )}
          </button>

          <div className="stu-tap-zone">
            <PlayPauseButton
              playing={playing}
              onPlayingChange={onPlayingChange}
              progress={durationSec > 0 ? currentSec / durationSec : 0}
              size={58}
            />
          </div>

          <button
            type="button"
            className="stu-tap-zone"
            aria-label="แตะสองครั้งเพื่อเดินหน้า 10 วินาที"
            onClick={() => handleEdgeTap("right")}
          >
            {tapHint?.side === "right" && (
              <span key={tapHint.key} className="stu-ripple">
                +10 วิ <RotateCw className="h-4 w-4" aria-hidden />
              </span>
            )}
            {tapHint?.side === "lock" && (
              <span key={tapHint.key} className="stu-ripple">
                <Lock className="h-3.5 w-3.5" aria-hidden /> กรอข้ามไม่ได้
              </span>
            )}
          </button>
        </div>

        {captionsOn && captionText && (
          <div className="stu-caption-box">
            <p className="stu-caption-pill">{captionText}</p>
          </div>
        )}
      </div>

      <div className="stu-deck">
        <StudySeekBar
          currentSec={currentSec}
          durationSec={durationSec}
          verifiedSec={previewMode ? durationSec : verifiedSec}
          allowSeekForward={canSeekFreely}
          markers={allMarkers}
          onSeek={onSeek}
          onBlockedSeek={onBlockedSeek}
        />

        <div className="stu-controls-row">
          <button type="button" className="stu-icon-btn" onClick={() => skipBy(-10)} aria-label="ย้อนหลัง 10 วินาที">
            <RotateCcw className="h-4 w-4" aria-hidden /> <span>-10</span>
          </button>
          <button type="button" className="stu-icon-btn" onClick={() => skipBy(10)} aria-label="เดินหน้า 10 วินาที">
            <span>+10</span> <RotateCw className="h-4 w-4" aria-hidden />
          </button>

          <span className="stu-time">
            {formatVideoTime(currentSec)} / {formatVideoTime(durationSec)}
          </span>

          <div className="flex-1" />

          <SpeedSelector value={rate} onChange={onRateChange} maxAllowed={canSeekFreely ? 2 : 1.5} />

          <button
            type="button"
            className="stu-icon-btn"
            data-active={captionsOn}
            aria-pressed={captionsOn}
            onClick={() => {
              haptic(8);
              onCaptionsChange(!captionsOn);
            }}
            aria-label="เปิดหรือปิดคำบรรยาย"
          >
            <Subtitles className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">คำบรรยาย</span>
          </button>

          {onBookmark && (
            <button
              type="button"
              className="stu-icon-btn"
              onClick={() => {
                haptic(10);
                onBookmark(currentSec);
              }}
              aria-label="บันทึกเวลาเรียนตอนนี้"
            >
              <BookmarkPlus className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">จดเวลา</span>
            </button>
          )}
        </div>

        {previewMode ? (
          <AuthorPreviewBanner
            checkpointSec={checkpointSec}
            onJumpCheckpoint={checkpointSec !== undefined ? () => onSeek(checkpointSec) : undefined}
            onResetPreview={onResetPreview}
          />
        ) : (
          <WatchIntegrityPill watchedSec={verifiedSec} durationSec={durationSec} active={playing} />
        )}
      </div>
    </div>
  );
}
