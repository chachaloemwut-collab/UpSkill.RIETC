"use client";
import * as React from "react";
import { TITLES_EN, TITLES_TH } from "@upskill/core/profile";
import { cn } from "@/lib/utils";
import { springs } from "@/components/buttons/physics";
import { useSprings } from "@/components/buttons/shared";
import { MotionInput } from "./MotionInput";
import "./fields.css";

const THAI = /^[฀-๿][฀-๿ .'-]*$/;
const LATIN = /^[A-Za-z][A-Za-z .'-]*$/;
const COMMON = { th: ["นาย", "นาง", "นางสาว", "เด็กชาย", "เด็กหญิง"], en: ["Mr.", "Mrs.", "Ms.", "Miss", "Master"] } as const;
/** Thai title → the usual English one, so the English name can be prefilled. */
export const TITLE_TH_TO_EN: Record<string, string> = { "นาย": "Mr.", "นาง": "Mrs.", "นางสาว": "Miss", "เด็กชาย": "Master", "เด็กหญิง": "Miss", "ดร.": "Dr.", "ผศ.": "Asst. Prof.", "รศ.": "Assoc. Prof.", "ศ.": "Prof." };

export interface NameValue { title: string; first: string; last: string }
export interface ThaiNameFieldProps {
  /** "th" checks Thai letters and uses titleTh/firstNameTh/lastNameTh; "en" checks English letters and the En names. */
  lang?: "th" | "en";
  value?: NameValue;
  defaultValue?: Partial<NameValue>;
  onValueChange?: (v: NameValue) => void;
  errors?: Partial<Record<keyof NameValue, string>>;
  /** Read-only, e.g. once the name is printed on a certificate. */
  locked?: boolean;
  /** Show how the name will look on the certificate as it is typed. */
  preview?: boolean;
  className?: string;
}

/**
 * ชื่อ-นามสกุล: titles are chips with a pill that slides to the one picked ("อื่น ๆ" opens a field for any other
 * title). If someone types English letters into the Thai name, a hint says the keyboard is probably still in
 * English. The card underneath shows the name as it will be printed on the certificate, filling in as they type.
 * Renders the same input names as ProfileFields, so it drops into the existing forms.
 */
export function ThaiNameField({ lang = "th", value, defaultValue, onValueChange, errors = {}, locked, preview = true, className }: ThaiNameFieldProps) {
  const [inner, setInner] = React.useState<NameValue>({ title: "", first: "", last: "", ...defaultValue });
  const v = value ?? inner;
  const set = (patch: Partial<NameValue>) => {
    const next = { ...v, ...patch };
    if (!value) setInner(next);
    onValueChange?.(next);
  };
  const common = COMMON[lang] as readonly string[];
  const all = (lang === "th" ? TITLES_TH : TITLES_EN) as readonly string[];
  const [other, setOther] = React.useState(() => !!v.title && !common.includes(v.title));
  const names = lang === "th" ? { title: "titleTh", first: "firstNameTh", last: "lastNameTh" } : { title: "titleEn", first: "firstNameEn", last: "lastNameEn" };
  const letters = lang === "th" ? THAI : LATIN;
  const wrongKeyboard = (s: string) => !!s && !letters.test(s.trim()) && (lang === "th" ? LATIN.test(s.trim()) : THAI.test(s.trim()));
  const hint = (s: string) => (wrongKeyboard(s) ? (lang === "th" ? "ดูเหมือนแป้นพิมพ์ยังเป็นภาษาอังกฤษ" : "Looks like the keyboard is still in Thai") : undefined);

  const chips = React.useRef<HTMLDivElement>(null);
  const pill = React.useRef<HTMLSpanElement>(null);
  const springs$ = useSprings();
  const pos = React.useRef({ x: 0, w: 0 });
  const active = other ? "__other" : v.title;
  React.useLayoutEffect(() => {
    const box = chips.current;
    const p = pill.current;
    const target = box?.querySelector<HTMLElement>(`[data-chip="${CSS.escape(active)}"]`);
    if (!box || !p) return;
    if (!target) {
      p.style.opacity = "0";
      return;
    }
    const to = { x: target.offsetLeft, w: target.offsetWidth };
    const from = pos.current.w ? pos.current : to;
    p.style.opacity = "1";
    // The chips wrap on narrow phones, so the pill also moves to the chip's row
    p.style.top = `${target.offsetTop}px`;
    p.style.height = `${target.offsetHeight}px`;
    springs$.run("x", from.x, to.x, (x) => { pos.current.x = x; p.style.translate = `${x}px 0`; }, springs.snappy);
    springs$.run("w", from.w, to.w, (w) => { pos.current.w = w; p.style.width = `${w}px`; }, springs.snappy);
  }, [active, springs$]);

  const full = lang === "th" ? `${v.title}${v.first}${v.last ? ` ${v.last}` : ""}` : [v.title, v.first, v.last].filter(Boolean).join(" ");
  const complete = !!(v.title && v.first && v.last) && letters.test(v.first.trim()) && letters.test(v.last.trim());

  return (
    <div className={cn("nf", className)}>
      <input type="hidden" name={names.title} value={v.title} />
      <div role="radiogroup" aria-label={lang === "th" ? "คำนำหน้า" : "Title"} className="nf-chips" ref={chips}>
        <span aria-hidden ref={pill} className="nf-pill" />
        {common.map((t) => (
          <button key={t} type="button" role="radio" aria-checked={!other && v.title === t} data-chip={t} disabled={locked} className="nf-chip" onClick={() => { setOther(false); set({ title: t }); }}>
            {t}
          </button>
        ))}
        <button type="button" role="radio" aria-checked={other} data-chip="__other" disabled={locked} className="nf-chip" onClick={() => { setOther(true); if (common.includes(v.title)) set({ title: "" }); }}>
          {lang === "th" ? "อื่น ๆ" : "Other"}
        </button>
      </div>
      {errors.title && <p className="mf-msg nf-title-error text-destructive">{errors.title}</p>}
      <div className="nf-other" data-open={other || undefined}>
        <div className="nf-other-inner">
          <MotionInput label={lang === "th" ? "คำนำหน้าอื่น" : "Other title"} list={`${names.title}-list`} value={other ? v.title : ""} onChange={(e) => set({ title: e.currentTarget.value })} readOnly={locked} maxLength={40} tabIndex={other ? 0 : -1} />
          <datalist id={`${names.title}-list`}>{all.filter((t) => !common.includes(t)).map((t) => <option key={t} value={t} />)}</datalist>
        </div>
      </div>
      <div className="nf-names">
        <MotionInput name={names.first} label={lang === "th" ? "ชื่อ" : "First name"} value={v.first} onChange={(e) => set({ first: e.currentTarget.value })} error={errors.first} hint={hint(v.first)} valid={!!v.first && letters.test(v.first.trim())} readOnly={locked} maxLength={100} required autoComplete={lang === "en" ? "given-name" : "off"} />
        <MotionInput name={names.last} label={lang === "th" ? "นามสกุล" : "Last name"} value={v.last} onChange={(e) => set({ last: e.currentTarget.value })} error={errors.last} hint={hint(v.last)} valid={!!v.last && letters.test(v.last.trim())} readOnly={locked} maxLength={100} required autoComplete={lang === "en" ? "family-name" : "off"} />
      </div>
      {preview && (
        <div className="nf-preview" data-complete={complete || undefined} aria-live="polite">
          <span className="nf-preview-label">{lang === "th" ? "ชื่อที่จะพิมพ์บนวุฒิบัตร" : "Name on the certificate"}</span>
          <span className="nf-preview-name">{full || (lang === "th" ? "คำนำหน้า ชื่อ นามสกุล" : "Title First Last")}</span>
        </div>
      )}
    </div>
  );
}
