"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { haptic } from "@/components/buttons/physics";
import "./widgets.css";

/* The browser's speech recognition, where it exists (Chrome, Edge, Safari). Typed loosely: it is not in lib.dom. */
interface RecognitionResult { isFinal: boolean; 0: { transcript: string } }
interface RecognitionEvent { resultIndex: number; results: ArrayLike<RecognitionResult> }
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type RecognitionCtor = new () => Recognition;
const getRecognition = (): RecognitionCtor | undefined => {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
const noop = () => () => {};

export interface VoiceInputProps {
  /** Called with the final text when the person stops talking or presses the button again. */
  onText: (text: string) => void;
  lang?: string;
  label?: string;
  className?: string;
}

/**
 * พูดแทนพิมพ์: a round mic button. While listening, a soft glow around it swells and shrinks with the voice (read
 * from the microphone's level), and the words appear under it one by one as they are recognised, settling from a
 * blur into place. Press again, or pause talking, to finish; `onText` gets the result to put into a field.
 *
 * The browser asks for the microphone the first time. In Chrome the speech is turned into text on Google's
 * servers, so the page that uses this should say so (PDPA). Where the browser cannot do it, the button says so and
 * stays off.
 */
export function VoiceInput({ onText, lang = "th-TH", label = "พูดเพื่อพิมพ์", className }: VoiceInputProps) {
  const supported = React.useSyncExternalStore(noop, () => Boolean(getRecognition()), () => true);
  const [state, setState] = React.useState<"idle" | "listening" | "error">("idle");
  const [words, setWords] = React.useState<{ text: string; final: boolean }[]>([]);
  const [problem, setProblem] = React.useState("");
  const rec = React.useRef<Recognition | null>(null);
  const audio = React.useRef<{ stream: MediaStream; ctx: AudioContext; frame: number } | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const finalText = React.useRef("");

  const stopLevel = () => {
    const a = audio.current;
    audio.current = null;
    if (!a) return;
    cancelAnimationFrame(a.frame);
    a.stream.getTracks().forEach((t) => t.stop());
    void a.ctx.close();
    root.current?.style.setProperty("--level", "0");
  };
  React.useEffect(() => () => {
    rec.current?.abort();
    const a = audio.current;
    audio.current = null;
    if (a) {
      cancelAnimationFrame(a.frame);
      a.stream.getTracks().forEach((t) => t.stop());
      void a.ctx.close();
    }
  }, []);

  const startLevel = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const an = ctx.createAnalyser();
      an.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.frequencyBinCount);
      let smooth = 0;
      const loop = () => {
        an.getByteTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += ((v - 128) / 128) ** 2;
        const rms = Math.sqrt(sum / buf.length);
        smooth += (Math.min(1, rms * 4) - smooth) * 0.25;
        root.current?.style.setProperty("--level", smooth.toFixed(3));
        if (audio.current) audio.current.frame = requestAnimationFrame(loop);
      };
      audio.current = { stream, ctx, frame: requestAnimationFrame(loop) };
    } catch {
      /* the level glow is only decoration; recognition still runs */
    }
  };

  const start = () => {
    const Ctor = getRecognition();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = lang;
    r.interimResults = true;
    r.continuous = false;
    finalText.current = "";
    setWords([]);
    setProblem("");
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (!res) continue;
        if (res.isFinal) finalText.current += res[0].transcript;
        else interim += res[0].transcript;
      }
      const split = (t: string, final: boolean) => t.split(/\s+/).filter(Boolean).map((text) => ({ text, final }));
      setWords([...split(finalText.current, true), ...split(interim, false)]);
    };
    r.onerror = (e) => {
      setState("error");
      setProblem(e.error === "not-allowed" ? "ยังไม่ได้อนุญาตให้ใช้ไมโครโฟน" : e.error === "no-speech" ? "ไม่ได้ยินเสียง ลองพูดอีกครั้ง" : "ฟังเสียงไม่สำเร็จ ลองอีกครั้ง");
    };
    r.onend = () => {
      stopLevel();
      rec.current = null;
      setState((s) => (s === "error" ? s : "idle"));
      const text = finalText.current.trim();
      if (text) onText(text);
    };
    rec.current = r;
    r.start();
    void startLevel();
    haptic(10);
    setState("listening");
  };

  if (!supported) {
    return (
      <div className={cn("vi", className)} data-state="off">
        <button type="button" className="vi-btn" disabled aria-describedby="vi-off">
          <MicIcon />
        </button>
        <p id="vi-off" className="vi-msg">เบราว์เซอร์นี้ยังแปลงเสียงเป็นข้อความไม่ได้</p>
      </div>
    );
  }
  return (
    <div ref={root} className={cn("vi", className)} data-state={state}>
      <button
        type="button"
        className="vi-btn"
        aria-label={state === "listening" ? "หยุดฟัง" : label}
        aria-pressed={state === "listening"}
        onClick={() => (state === "listening" ? rec.current?.stop() : start())}
      >
        <span className="vi-glow" aria-hidden />
        <MicIcon />
      </button>
      <p className="vi-words" aria-live="polite">
        {words.length ? words.map((w, i) => <span key={`${i}-${w.text}`} className="vi-word" data-final={w.final || undefined} style={{ "--i": i } as React.CSSProperties}>{w.text} </span>) : <span className="vi-hint">{state === "listening" ? "กำลังฟัง…" : problem || label}</span>}
      </p>
    </div>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </svg>
  );
}
