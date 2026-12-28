// A small damped-spring simulator, so buttons move like objects with weight instead of on fixed curves.
// Mass, stiffness and damping are the real physical knobs: a heavier mass or lower damping swings further and
// settles later. Under prefers-reduced-motion every spring jumps straight to its target.

export interface SpringOptions {
  /** Pull toward the target (higher = snappier). */
  stiffness?: number;
  /** Friction (lower = more wobble). */
  damping?: number;
  /** Weight of the moving thing (higher = slower, swings further). */
  mass?: number;
  /** Starting speed in units per second, e.g. a flick or a kick. */
  velocity?: number;
  /** Stop once both distance and speed are below this. */
  precision?: number;
}

export interface SpringHandle {
  stop: () => void;
  done: Promise<void>;
}

export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Presets tuned for buttons. */
export const springs = {
  /** Firm, no visible overshoot: widths, fills, tracks. */
  firm: { stiffness: 320, damping: 32, mass: 1 },
  /** Lands with a small overshoot: knobs, morphs. */
  snappy: { stiffness: 380, damping: 22, mass: 1 },
  /** Playful overshoot: pops, hearts, badges. */
  bouncy: { stiffness: 420, damping: 12, mass: 1 },
  /** Heavy and swinging: bells, pendulums. */
  swing: { stiffness: 160, damping: 5, mass: 1.4 },
} satisfies Record<string, SpringOptions>;

/**
 * Animates a number from `from` to `to` with a damped spring, calling `onUpdate` every frame.
 * Returns a handle to stop it early; `done` resolves when it settles or is stopped.
 */
export function spring(from: number, to: number, onUpdate: (value: number, velocity: number) => void, options: SpringOptions = {}): SpringHandle {
  const { stiffness = 320, damping = 26, mass = 1, velocity = 0, precision = 0.01 } = options;
  let x = from;
  let v = velocity;
  let frame = 0;
  let stopped = false;
  let resolve: () => void = () => {};
  const done = new Promise<void>((r) => (resolve = r));

  if (reducedMotion() || typeof requestAnimationFrame === "undefined") {
    onUpdate(to, 0);
    resolve();
    return { stop: () => {}, done };
  }

  let last = performance.now();
  const step = (now: number) => {
    if (stopped) return;
    // Integrate in small fixed steps so the motion is the same at 60 Hz and 120 Hz.
    let dt = Math.min(0.064, (now - last) / 1000);
    last = now;
    while (dt > 0) {
      const h = Math.min(dt, 1 / 240);
      const force = -stiffness * (x - to) - damping * v;
      v += (force / mass) * h;
      x += v * h;
      dt -= h;
    }
    if (Math.abs(x - to) < precision && Math.abs(v) < precision * 10) {
      onUpdate(to, 0);
      resolve();
      return;
    }
    onUpdate(x, v);
    frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return {
    stop: () => {
      stopped = true;
      cancelAnimationFrame(frame);
      resolve();
    },
    done,
  };
}

/** Keeps one running spring per key, stopping the previous one when a new one starts (e.g. "width", "x"). */
export function springGroup() {
  const running = new Map<string, SpringHandle>();
  return {
    run(key: string, from: number, to: number, onUpdate: (value: number, velocity: number) => void, options?: SpringOptions) {
      running.get(key)?.stop();
      const handle = spring(from, to, onUpdate, options);
      running.set(key, handle);
      return handle.done;
    },
    stopAll() {
      running.forEach((h) => h.stop());
      running.clear();
    },
  };
}

/** A damped side-to-side shake driven by a spring kick, for "that didn't work". */
export function shakeX(el: HTMLElement | null, strength = 380) {
  if (!el) return Promise.resolve();
  return spring(0, 0, (x) => (el.style.translate = `${x}px 0`), { stiffness: 700, damping: 10, velocity: strength, precision: 0.2 }).done.then(() => {
    el.style.translate = "";
  });
}

/** Short haptic tap where the device supports it. */
export function haptic(ms = 10) {
  if (typeof navigator !== "undefined") navigator.vibrate?.(ms);
}
