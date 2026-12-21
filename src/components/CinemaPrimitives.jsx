import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { acoustics } from "../utils/acoustics";

const SCRAMBLE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·";
const CHESS_FILES = ["A", "B", "C", "D", "E", "F", "G", "H"];
const CHAPTER_META = [
  { id: "01", label: "Identity" },
  { id: "02", label: "Manifesto" },
  { id: "03", label: "Academic" },
  { id: "04", label: "Honours" },
  { id: "05", label: "Domains" },
  { id: "06", label: "Systems" },
  { id: "07", label: "Finale" },
];

/**
 * Architectural 3D-tilting spotlight surface with cursor-tracking crimson/white border highlight,
 * internal brushed-metallic specular glare sheen, and subtle stereo-panned hover acoustics.
 */
export function SpotlightCard({
  children,
  className = "",
  tilt = true,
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

    if (tilt && window.matchMedia("(pointer: fine)").matches) {
      const rx = (y / rect.height - 0.5) * -5.5;
      const ry = (x / rect.width - 0.5) * 5.5;
      gsap.to(el, {
        rotateX: rx,
        rotateY: ry,
        transformPerspective: 1000,
        duration: 0.4,
        ease: "power2.out",
        overwrite: "auto",
      });
    }
  };

  const handleMouseEnter = (e) => {
    const pan =
      typeof window !== "undefined"
        ? (e.clientX / window.innerWidth - 0.5) * 0.65
        : 0;
    acoustics.playHover(pan);
  };

  const handleMouseLeave = () => {
    const el = cardRef.current;
    if (!el || !tilt) return;
    gsap.to(el, {
      rotateX: 0,
      rotateY: 0,
      duration: 0.72,
      ease: "elastic.out(1, 0.55)",
      overwrite: "auto",
    });
  };

  return (
    <div
      ref={cardRef}
      data-cursor={cursorLabel || undefined}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`group relative rounded-xl border border-white/[0.075] bg-[#0A0A0A] will-change-transform transition-colors duration-500 hover:border-white/[0.16] ${className}`}
      style={{
        "--mx": "50%",
        "--my": "50%",
      }}
    >
      {/* Cursor-tracking radial crimson & silver border highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px rounded-xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(380px circle at var(--mx) var(--my), rgba(220, 38, 38, 0.38), rgba(255, 255, 255, 0.14) 42%, transparent 72%)",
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
                ? "transition-transform duration-300 ease-out hover:-translate-y-1"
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
            next += SCRAMBLE_GLYPHS[(i * 7 + Math.floor(elapsed / 38)) % SCRAMBLE_GLYPHS.length];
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
 * Minimalist right-edge vertical progress navigation rail (xl+ viewports).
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
              acoustics.playClick();
              onSelectChapter(idx);
            }}
            onMouseEnter={() => acoustics.playHover(0.55)}
            aria-label={`Jump to chapter ${ch.id}: ${ch.label}`}
            aria-current={active ? "location" : undefined}
            className="group flex cursor-pointer items-center gap-2.5 py-0.5 focus:outline-none"
          >
            <span className="font-mono-tech translate-x-1 rounded-full border border-white/[0.12] bg-black/90 px-2.5 py-0.5 text-[9px] tracking-[0.2em] text-[#F5F5F7] uppercase opacity-0 backdrop-blur-md transition-all duration-250 group-hover:translate-x-0 group-hover:opacity-100">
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
 * Interactive 8x8 geometric architectural chess board card with diagonal/knight-move
 * echoes, live algebraic coordinate telemetry, and carved ebony hover acoustics.
 */
export function ChessMatrixCard({ title, subtitle, description }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const hoveredRow = hoveredIdx !== null ? Math.floor(hoveredIdx / 8) : -1;
  const hoveredCol = hoveredIdx !== null ? hoveredIdx % 8 : -1;
  const coordLabel =
    hoveredIdx !== null
      ? `${CHESS_FILES[hoveredCol]}${8 - hoveredRow} // ACTIVE`
      : "STRATEGY MATRIX";

  const isEcho = (idx) => {
    if (hoveredIdx === null || idx === hoveredIdx) return null;
    const r = Math.floor(idx / 8);
    const c = idx % 8;
    const dr = Math.abs(r - hoveredRow);
    const dc = Math.abs(c - hoveredCol);
    // Knight move echo
    if ((dr === 2 && dc === 1) || (dr === 1 && dc === 2)) return "knight";
    // Diagonal bishop echo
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
          const isActive = idx === hoveredIdx;
          const echo = isEcho(idx);
          return (
            <div
              key={idx}
              onMouseEnter={() => {
                setHoveredIdx(idx);
                acoustics.playChessHover(idx);
              }}
              className={`border-[0.5px] border-white/[0.035] transition-colors duration-200 ${
                isActive
                  ? "bg-white/[0.13]"
                  : echo === "knight"
                  ? "bg-[#DC2626]/[0.11]"
                  : echo === "diag"
                  ? "bg-white/[0.048]"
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
              hoveredIdx !== null ? "text-[#DC2626]" : "text-[#86868B]/65"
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
