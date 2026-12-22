import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Check, Copy } from "lucide-react";
import { audioEngine } from "../audio/SpatialAudioEngine";

const SCRAMBLE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·";
const CHESS_FILES = ["A", "B", "C", "D", "E", "F", "G", "H"];
// Grandmaster knight/center showcase path when card is idle
const CHESS_DEMO_PATH = [28, 36, 46, 29, 19, 34]; // E5 -> E4 -> G3 -> F5 -> D6 -> C4

const CHAPTER_META = [
  { id: "01", label: "Identity" },
  { id: "02", label: "Manifesto" },
  { id: "03", label: "Academic" },
  { id: "04", label: "Honours" },
  { id: "05", label: "Domains" },
  { id: "06", label: "Systems" },
  { id: "07", label: "Finale" },
];

const SPARK_ANGLES = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324];

/**
 * Architectural 3D-tilting spotlight surface with opaque obsidian fill (prevents sticky
 * bleed-through), cursor-tracking crimson/silver border highlight, specular glare sheen,
 * and optional rotating orbit-beam perimeter tracer for flagship cards.
 */
export function SpotlightCard({
  children,
  className = "",
  tilt = true,
  orbitBorder = false,
  reticle = false,
  active = false,
  cursorLabel,
}) {
  const cardRef = useRef(null);

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);

    if (
      tilt &&
      window.matchMedia("(pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const rx = (y / rect.height - 0.5) * -8.5;
      const ry = (x / rect.width - 0.5) * 8.5;
      gsap.to(el, {
        rotateX: rx,
        rotateY: ry,
        scale: 1.015,
        transformPerspective: 1100,
        duration: 0.36,
        ease: "power2.out",
        overwrite: "auto",
      });
    }
  };

  const handleMouseLeave = () => {
    const el = cardRef.current;
    if (!el || !tilt) return;
    gsap.to(el, {
      rotateX: 0,
      rotateY: 0,
      scale: 1,
      duration: 0.72,
      ease: "elastic.out(1, 0.55)",
      overwrite: "auto",
    });
  };

  const bracketTone = active
    ? "border-[#DC2626]/90"
    : "border-white/25 group-hover:border-[#DC2626]/80";

  return (
    <div
      ref={cardRef}
      data-cursor={cursorLabel || undefined}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`group relative rounded-xl border bg-[#090c12]/80 backdrop-blur-md will-change-transform transition-colors duration-500 ${
        active
          ? "border-[#DC2626]/40 shadow-[0_0_28px_rgba(220,38,38,0.12)]"
          : "border-white/[0.08] hover:border-white/[0.16]"
      } ${className}`}
      style={{
        "--mx": "50%",
        "--my": "50%",
      }}
    >
      {/* Optional corner reticle brackets */}
      {reticle && (
        <>
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-2.5 left-2.5 z-20 h-2.5 w-2.5 border-t border-l transition-colors duration-300 ${bracketTone}`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-2.5 right-2.5 z-20 h-2.5 w-2.5 border-t border-r transition-colors duration-300 ${bracketTone}`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-2.5 left-2.5 z-20 h-2.5 w-2.5 border-b border-l transition-colors duration-300 ${bracketTone}`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute right-2.5 bottom-2.5 z-20 h-2.5 w-2.5 border-r border-b transition-colors duration-300 ${bracketTone}`}
          />
        </>
      )}

      {/* Optional rotating metallic + crimson perimeter beam tracer */}
      {orbitBorder && (
        <div
          aria-hidden="true"
          className="orbit-beam-border pointer-events-none absolute -inset-px rounded-xl"
        />
      )}

      {/* Cursor-tracking radial crimson & silver border highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px rounded-xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(380px circle at var(--mx) var(--my), rgba(220, 38, 38, 0.4), rgba(255, 255, 255, 0.14) 42%, transparent 72%)",
          mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          maskComposite: "exclude",
          WebkitMask:
            "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMaskComposite: "xor",
          padding: "1px",
        }}
      />
      {/* Internal brushed-metallic specular glare sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(460px circle at var(--mx) var(--my), rgba(255, 255, 255, 0.055), rgba(220, 38, 38, 0.015) 36%, transparent 68%)",
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/**
 * Desktop-only spring-physics magnetic attraction wrapper.
 */
export function Magnetic({ children, strength = 0.28, className = "" }) {
  const ref = useRef(null);
  const xTo = useRef(null);
  const yTo = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(pointer: fine)").matches) return;
    xTo.current = gsap.quickTo(el, "x", { duration: 0.38, ease: "power3.out" });
    yTo.current = gsap.quickTo(el, "y", { duration: 0.38, ease: "power3.out" });
  }, []);

  const handleMove = (e) => {
    const el = ref.current;
    if (!el || !xTo.current || !yTo.current) return;
    const rect = el.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width * 0.5);
    const dy = e.clientY - (rect.top + rect.height * 0.5);
    xTo.current(dx * strength);
    yTo.current(dy * strength);
  };

  const handleLeave = () => {
    const el = ref.current;
    if (!el) return;
    gsap.to(el, {
      x: 0,
      y: 0,
      duration: 0.72,
      ease: "elastic.out(1, 0.45)",
      overwrite: "auto",
    });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`inline-block will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Per-character masked 3D reveal slots with optional desktop hover micro-lift.
 */
export function KineticChars({
  text,
  charClassName = "hero-char",
  className = "",
  hoverInteractive = false,
}) {
  return (
    <>
      {text.split("").map((ch, idx) => (
        <span
          key={`${ch}-${idx}`}
          className="inline-block overflow-hidden align-bottom"
        >
          <span
            className={`${charClassName} inline-block will-change-transform ${
              hoverInteractive
                ? "transition-all duration-300 ease-out hover:-translate-y-2 hover:scale-110 hover:text-white hover:[text-shadow:0_0_24px_rgba(220,38,38,0.7)]"
                : ""
            } ${className}`}
          >
            {ch === " " ? "\u00A0" : ch}
          </span>
        </span>
      ))}
    </>
  );
}

/**
 * Luxury Swiss split-flap monochrome decode text component.
 */
export function ScrambleText({
  text,
  className = "",
  delayMs = 560,
  durationMs = 920,
}) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let rafId = null;
    let startTime = null;
    const timeoutId = setTimeout(() => {
      const tick = (now) => {
        if (startTime === null) startTime = now;
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / durationMs);
        const revealCount = Math.floor(t * text.length);

        let next = "";
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (ch === " " || ch === "·" || ch === "-" || i < revealCount) {
            next += ch;
          } else {
            next +=
              SCRAMBLE_GLYPHS[
                (i * 7 + Math.floor(elapsed / 38)) % SCRAMBLE_GLYPHS.length
              ];
          }
        }
        setDisplay(next);

        if (t < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          setDisplay(text);
        }
      };
      rafId = requestAnimationFrame(tick);
    }, delayMs);

    return () => {
      clearTimeout(timeoutId);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [text, delayMs, durationMs]);

  return <span className={className}>{display}</span>;
}

/**
 * Ultra-sleek black widescreen anamorphic cinema letterbox bars gliding in during
 * pinned theatrical stages (Manifesto & Domains).
 */
export function CinemaLetterbox({ active }) {
  return (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed top-0 right-0 left-0 z-[35] h-[10px] bg-black transition-transform duration-700 ease-out sm:h-[18px] ${
          active ? "translate-y-0" : "-translate-y-full"
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed right-0 bottom-0 left-0 z-[35] h-[10px] bg-black transition-transform duration-700 ease-out sm:h-[18px] ${
          active ? "translate-y-0" : "translate-y-full"
        }`}
      />
    </>
  );
}

/**
 * Minimalist right-edge vertical progress navigation rail (xl+ viewports).
 * Labels render inside dark frosted glass pills on hover only to eliminate overlap.
 */
export function ChapterRail({ activeChapter, onSelectChapter }) {
  return (
    <nav
      aria-label="Chapter navigation"
      className="fixed top-1/2 right-4 z-40 hidden -translate-y-1/2 flex-col items-end gap-3 xl:flex"
    >
      {CHAPTER_META.map((ch, idx) => {
        const active = idx === activeChapter;
        return (
          <button
            key={ch.id}
            type="button"
            data-cursor="JUMP"
            onClick={() => {
              audioEngine.playClickSnap();
              onSelectChapter(idx);
            }}
            aria-label={`Jump to chapter ${ch.id}: ${ch.label}`}
            aria-current={active ? "location" : undefined}
            className="group flex cursor-pointer items-center gap-2.5 rounded-full py-0.5"
          >
            <span className="font-mono-tech translate-x-1 rounded-full border border-white/[0.12] bg-black/90 px-2.5 py-0.5 text-[9px] tracking-[0.2em] text-[#F5F5F7] uppercase opacity-0 backdrop-blur-md transition-all duration-250 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
              {ch.id} · {ch.label}
            </span>
            <span
              className={`block rounded-full transition-all duration-300 ${
                active
                  ? "h-[2px] w-7 bg-[#DC2626] shadow-[0_0_10px_rgba(220,38,38,0.85)]"
                  : "h-[1.5px] w-3 bg-white/25 group-hover:w-5 group-hover:bg-white/65"
              }`}
            />
          </button>
        );
      })}
    </nav>
  );
}

/**
 * Interactive email copy button with 10-particle radial crimson/silver spark burst.
 */
export function CopyBurstButton({ copied, onCopy }) {
  const [burstKey, setBurstKey] = useState(0);

  const handleClick = () => {
    setBurstKey((k) => k + 1);
    onCopy();
    audioEngine.playClickSnap();
  };

  return (
    <button
      type="button"
      data-cursor="COPY"
      onClick={handleClick}
      aria-label="Copy email address"
      className="relative inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-white/[0.12] bg-[#111111] px-2.5 py-1 font-mono-tech text-[10px] tracking-[0.14em] text-[#86868B] transition-all duration-300 hover:border-[#DC2626]/45 hover:text-[#F5F5F7]"
    >
      {burstKey > 0 && (
        <span
          key={burstKey}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2"
        >
          {SPARK_ANGLES.map((deg, idx) => (
            <span
              key={deg}
              className={`copy-spark ${
                idx % 2 === 0 ? "bg-[#DC2626]" : "bg-[#F5F5F7]"
              }`}
              style={{
                "--spark-angle": `${deg}deg`,
                "--spark-dist": `${22 + (idx % 3) * 8}px`,
              }}
            />
          ))}
        </span>
      )}

      {copied ? (
        <>
          <Check className="h-3 w-3 text-[#DC2626]" />
          <span className="text-[#F5F5F7]">COPIED</span>
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" />
          <span>COPY</span>
        </>
      )}
    </button>
  );
}

/**
 * Interactive 8x8 geometric architectural chess board card with autonomous grandmaster
 * preview pulse when idle, instant hover takeover, knight/diagonal echoes, and tactile ticks.
 */
export function ChessMatrixCard({ title, subtitle, description }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [demoStep, setDemoStep] = useState(0);

  useEffect(() => {
    if (hoveredIdx !== null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = setInterval(() => {
      setDemoStep((s) => (s + 1) % CHESS_DEMO_PATH.length);
    }, 1450);

    return () => clearInterval(timer);
  }, [hoveredIdx]);

  const activeIdx = hoveredIdx !== null ? hoveredIdx : CHESS_DEMO_PATH[demoStep];
  const activeRow = Math.floor(activeIdx / 8);
  const activeCol = activeIdx % 8;
  const isUserHover = hoveredIdx !== null;
  const coordLabel = isUserHover
    ? `${CHESS_FILES[activeCol]}${8 - activeRow} // ACTIVE`
    : `${CHESS_FILES[activeCol]}${8 - activeRow} · STRATEGY`;

  const isEcho = (idx) => {
    if (idx === activeIdx) return null;
    const r = Math.floor(idx / 8);
    const c = idx % 8;
    const dr = Math.abs(r - activeRow);
    const dc = Math.abs(c - activeCol);
    if ((dr === 2 && dc === 1) || (dr === 1 && dc === 2)) return "knight";
    if (dr === dc && dr <= 3) return "diag";
    return null;
  };

  return (
    <SpotlightCard className="chess-card overflow-hidden p-8 sm:p-11">
      {/* Interactive 8x8 Architectural Chess Board Matrix */}
      <div
        aria-hidden="true"
        onMouseLeave={() => setHoveredIdx(null)}
        className="absolute inset-0 grid grid-cols-8 grid-rows-8"
      >
        {Array.from({ length: 64 }, (_, idx) => {
          const r = Math.floor(idx / 8);
          const c = idx % 8;
          const isDark = (r + c) % 2 === 1;
          const isActive = idx === activeIdx;
          const echo = isEcho(idx);
          return (
            <div
              key={idx}
              onMouseEnter={() => {
                setHoveredIdx(idx);
                audioEngine.playHoverTick();
              }}
              className={`border-[0.5px] border-white/[0.035] transition-colors duration-300 ${
                isActive
                  ? isUserHover
                    ? "bg-white/[0.15] shadow-[inset_0_0_0_1px_rgba(220,38,38,0.55)]"
                    : "bg-white/[0.065] shadow-[inset_0_0_0_1px_rgba(220,38,38,0.3)]"
                  : echo === "knight"
                  ? isUserHover
                    ? "bg-[#DC2626]/[0.12]"
                    : "bg-[#DC2626]/[0.055]"
                  : echo === "diag"
                  ? isUserHover
                    ? "bg-white/[0.05]"
                    : "bg-white/[0.024]"
                  : isDark
                  ? "bg-white/[0.015]"
                  : "bg-transparent"
              }`}
            />
          );
        })}
      </div>

      {/* Algebraic coordinate bottom micro-rail */}
      <div
        aria-hidden="true"
        className="font-mono-tech pointer-events-none absolute right-6 bottom-3 z-10 hidden gap-3.5 text-[8px] tracking-[0.2em] text-white/20 transition-colors duration-500 group-hover:text-white/40 sm:flex"
      >
        {CHESS_FILES.map((file) => (
          <span key={file}>{file}</span>
        ))}
      </div>

      <div className="pointer-events-none relative z-10">
        <div className="flex items-center justify-between gap-4">
          <span className="font-mono-tech text-[10px] tracking-[0.26em] text-[#86868B]">
            DISCIPLINE // 01
          </span>
          <span
            className={`font-mono-tech text-[9px] tracking-[0.22em] transition-colors duration-300 ${
              isUserHover ? "text-[#DC2626]" : "text-[#86868B]/75"
            }`}
          >
            {coordLabel}
          </span>
        </div>
        <h3 className="font-display mt-5 text-2xl font-bold tracking-[-0.02em] text-[#F5F5F7] sm:text-3xl">
          {title} <span className="font-normal text-[#86868B]">— {subtitle}</span>
        </h3>
        <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#86868B] sm:text-base">
          {description}
        </p>
      </div>
    </SpotlightCard>
  );
}
