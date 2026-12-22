"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { WallNumber } from "./numbers";

const SPORT_RGB = { football: [43, 212, 106], basketball: [255, 122, 26], ufc: [255, 59, 71] } as const;
const INK = [230, 234, 238];
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The hero's number wall: every number from the matches, faint. Numbers near the pointer (or a
 * finger dragging) light up, and the nearest one is "spotted": full colour inside a viewfinder.
 * With no pointer, a slow scan wanders the wall. Pauses off screen; no idle scan with reduced motion.
 */
export function NumberWall({ numbers }: { numbers: WallNumber[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvas.current;
    const host = cv?.parentElement;
    if (!cv || !host) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const still = reduced();
    const font = getComputedStyle(document.body).fontFamily;
    let w = 0, h = 0, cells: { x: number; y: number; n: WallNumber }[] = [];
    let target: { x: number; y: number } | null = null;
    const cur = { x: -999, y: -999 };
    let lock: { i: number; at: number } = { i: -1, at: 0 };
    let raf = 0, visible = true, lastMove = -1e9;

    const layout = () => {
      const r = host.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      w = r.width; h = r.height;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cw = w < 640 ? 74 : 96, ch = w < 640 ? 40 : 46;
      cells = [];
      let k = 0;
      for (let y = ch * 0.8; y < h; y += ch)
        for (let x = 10 + ((y / ch) % 2) * (cw / 2); x < w; x += cw) cells.push({ x, y, n: numbers[k++ % numbers.length] });
      draw(performance.now());
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      const R = w < 640 ? 150 : 230;
      let best = -1, bestD = R * 0.55;
      cells.forEach((c, i) => {
        const d = Math.hypot(c.x + 16 - cur.x, c.y - 8 - cur.y);
        if (d < bestD) { bestD = d; best = i; }
      });
      if (best !== lock.i) lock = { i: best, at: now };
      ctx.textBaseline = "alphabetic";
      cells.forEach((c, i) => {
        const d = Math.hypot(c.x + 16 - cur.x, c.y - 8 - cur.y);
        const k = Math.max(0, 1 - d / R) ** 2;
        const rgb = SPORT_RGB[c.n.sport];
        const mixC = INK.map((v, j) => Math.round(v + (rgb[j] - v) * Math.min(1, k * 1.4)));
        const isLock = i === lock.i;
        ctx.font = `${isLock ? 800 : 600} ${isLock ? 22 : 17}px ${font}`;
        ctx.fillStyle = isLock ? `rgb(${rgb.join(",")})` : `rgba(${mixC.join(",")},${0.045 + 0.34 * k})`;
        ctx.fillText(c.n.text, c.x, c.y);
        if (isLock) {
          // Viewfinder corners snap in around the spotted number.
          const tw = ctx.measureText(c.n.text).width, s = still ? 1 : Math.min(1, (now - lock.at) / 160);
          const pad = 10 + (1 - s) * 14, x0 = c.x - pad, y0 = c.y - 22 - pad / 2, x1 = c.x + tw + pad, y1 = c.y + 6 + pad / 2, L = 8;
          ctx.strokeStyle = `rgba(${INK.join(",")},${0.9 * s})`; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x0, y0 + L); ctx.lineTo(x0, y0); ctx.lineTo(x0 + L, y0);
          ctx.moveTo(x1 - L, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + L);
          ctx.moveTo(x1, y1 - L); ctx.lineTo(x1, y1); ctx.lineTo(x1 - L, y1);
          ctx.moveTo(x0 + L, y1); ctx.lineTo(x0, y1); ctx.lineTo(x0, y1 - L);
          ctx.stroke();
        }
      });
    };

    const tick = (now: number) => {
      raf = 0;
      if (!visible) return;
      let goal = target;
      if (!goal && !still && now - lastMove > 2500) {
        // Idle scan: a slow loop across the wall, so it is never dead.
        const t = now / 1000;
        goal = { x: w * (0.5 + 0.42 * Math.sin(t * 0.23)), y: h * (0.5 + 0.38 * Math.sin(t * 0.31 + 1)) };
      }
      if (goal) {
        const e = still ? 1 : 0.16;
        if (cur.x < -900) { cur.x = goal.x; cur.y = goal.y; }
        cur.x += (goal.x - cur.x) * e; cur.y += (goal.y - cur.y) * e;
      } else { cur.x = -999; cur.y = -999; }
      draw(now);
      if (!still || target) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

    const move = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      target = { x: e.clientX - r.left, y: e.clientY - r.top };
      lastMove = performance.now();
      kick();
    };
    const leave = () => { target = null; lastMove = performance.now(); kick(); };

    const ro = new ResizeObserver(layout);
    ro.observe(host);
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick(); });
    io.observe(host);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerdown", move);
    host.addEventListener("pointerleave", leave);
    host.addEventListener("pointercancel", leave);
    document.fonts?.ready.then(layout);
    kick();
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      host.removeEventListener("pointermove", move); host.removeEventListener("pointerdown", move);
      host.removeEventListener("pointerleave", leave); host.removeEventListener("pointercancel", leave);
    };
  }, [numbers]);

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full [mask-image:radial-gradient(ellipse_at_center,black_55%,transparent_100%)]"
    />
  );
}

/** Children rise in one after another when they scroll into view (fade only with reduced motion). */
export function Reveal({ children, className, as: Tag = "div" }: { children: ReactNode; className?: string; as?: "div" | "ol" | "ul" }) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { setInView(true); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref as never} data-in={inView || undefined} className={`reveal ${className ?? ""}`}>
      {children}
    </Tag>
  );
}

const KEY_MATCH: Record<string, (e: KeyboardEvent) => boolean> = {
  Space: (e) => e.key === " ",
  "1": (e) => e.key === "1", "2": (e) => e.key === "2", "3": (e) => e.key === "3",
  S: (e) => e.key.toLowerCase() === "s" && !e.metaKey && !e.ctrlKey,
  M: (e) => e.key.toLowerCase() === "m" && !e.metaKey && !e.ctrlKey,
  "⌘": (e) => e.metaKey || e.ctrlKey,
  K: (e) => e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey),
};

/** The shortcut list. Hover a row to press its keys; press a real key and its row lights up. */
export function KeyRows({ rows }: { rows: readonly { keys: readonly string[]; label: string }[] }) {
  const [down, setDown] = useState<Set<string>>(new Set());
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, [contenteditable]")) return;
      const hit = Object.keys(KEY_MATCH).filter((k) => KEY_MATCH[k](e));
      if (hit.length) setDown(new Set(hit));
    };
    const off = () => setDown(new Set());
    addEventListener("keydown", on);
    addEventListener("keyup", off);
    addEventListener("blur", off);
    return () => { removeEventListener("keydown", on); removeEventListener("keyup", off); removeEventListener("blur", off); };
  }, []);
  return (
    <dl className="flex flex-col">
      {rows.map((k) => {
        const lit = k.keys.some((key) => down.has(key));
        return (
          <div key={k.label} data-lit={lit || undefined} className="key-row group grid grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-4 border-b border-hairline py-4 first:pt-0">
            <dt className="flex gap-1.5">
              {k.keys.map((key) => (
                <kbd key={key} data-down={down.has(key) || undefined} className="keycap semi-condensed min-w-8 rounded-sm border border-hairline bg-rack px-2 py-1 text-center text-sm font-bold">
                  {key}
                </kbd>
              ))}
            </dt>
            <dd className="text-pretty transition-colors duration-150 group-hover:text-ink group-data-lit:text-ink">{k.label}</dd>
          </div>
        );
      })}
    </dl>
  );
}

/**
 * A link card with a glow in its sport's colour that follows the pointer, and a slight tilt
 * toward it. Tilt is off with reduced motion; the glow stays (it moves only when you do).
 */
export function SpotlightLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const onMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const el = ref.current;
    if (!el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
    if (!reduced()) el.style.transform = `perspective(900px) rotateX(${((r.height / 2 - y) / r.height) * 4}deg) rotateY(${((x - r.width / 2) / r.width) * 5}deg) translateY(-2px)`;
  };
  const onLeave = () => { if (ref.current) ref.current.style.transform = ""; };
  return (
    <Link ref={ref} href={href} onPointerMove={onMove} onPointerLeave={onLeave} className={`spotlight ${className ?? ""}`} style={{ "--mx": "50%", "--my": "50%" } as CSSProperties}>
      {children}
    </Link>
  );
}
