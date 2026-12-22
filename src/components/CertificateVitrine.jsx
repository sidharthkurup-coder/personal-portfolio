import { useRef } from "react";
import gsap from "gsap";
import { Maximize2, ShieldCheck } from "lucide-react";
import { audioEngine } from "../audio/SpatialAudioEngine";

/**
 * Museum-grade interactive 3D Certificate Vitrine showcasing Sidharth's official
 * YIP-Shasthrapadham 6.0 State-Level Winner certificate at its exact native
 * 1024x725 landscape ratio (zero cropping, zero distortion), with spring 3D tilt,
 * pointer-tracking specular glass glare, corner reticle brackets, and one-click
 * fullscreen lightbox inspection.
 */
export default function CertificateVitrine({
  image,
  title,
  metaLabel,
  onInspect,
}) {
  const frameRef = useRef(null);

  const handleMouseMove = (e) => {
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = (x / rect.width) * 100;
    const py = (y / rect.height) * 100;
    el.style.setProperty("--cx", `${px.toFixed(1)}%`);
    el.style.setProperty("--cy", `${py.toFixed(1)}%`);

    if (
      window.matchMedia("(pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const rx = (y / rect.height - 0.5) * -12.5;
      const ry = (x / rect.width - 0.5) * 13.5;
      gsap.to(el, {
        rotateX: rx,
        rotateY: ry,
        scale: 1.028,
        transformPerspective: 1300,
        duration: 0.34,
        ease: "power2.out",
        overwrite: "auto",
      });
    }
  };

  const handleMouseLeave = () => {
    const el = frameRef.current;
    if (!el) return;
    gsap.to(el, {
      rotateX: 0,
      rotateY: 0,
      scale: 1,
      duration: 0.82,
      ease: "elastic.out(1, 0.52)",
      overwrite: "auto",
    });
  };

  const handleOpen = (e) => {
    e?.stopPropagation?.();
    audioEngine.playClickSnap();
    onInspect?.();
  };

  return (
    <div className="certificate-vitrine-wrap certificate-float-3d perspective-1200 relative w-full">
      {/* Subtle museum ambient crimson/slate underglow beneath floating vitrine */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 -z-10 rounded-3xl bg-[radial-gradient(ellipse_at_center,rgba(220,38,38,0.16)_0%,rgba(148,163,184,0.08)_44%,transparent_74%)] blur-xl"
      />

      <button
        ref={frameRef}
        type="button"
        data-cursor="INSPECT"
        onClick={handleOpen}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        aria-label={`Inspect ${title} fullscreen`}
        style={{ "--cx": "50%", "--cy": "42%" }}
        className="certificate-vitrine group relative block w-full cursor-pointer rounded-2xl border border-white/[0.14] bg-gradient-to-br from-[#161a24] via-[#0c0f17] to-[#07090d] p-2.5 text-left shadow-[0_30px_80px_rgba(0,0,0,0.88),0_0_40px_rgba(220,38,38,0.12)] transition-colors duration-500 will-change-transform hover:border-[#DC2626]/55 sm:p-4"
      >
        {/* Rotating metallic + crimson perimeter beam */}
        <div
          aria-hidden="true"
          className="orbit-beam-border pointer-events-none absolute -inset-px rounded-2xl opacity-75 transition-opacity duration-500 group-hover:opacity-100"
        />

        {/* Surgical corner reticle brackets */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 left-2 z-20 h-3 w-3 border-t border-l border-white/35 transition-colors duration-300 group-hover:border-[#DC2626]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 right-2 z-20 h-3 w-3 border-t border-r border-white/35 transition-colors duration-300 group-hover:border-[#DC2626]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 left-2 z-20 h-3 w-3 border-b border-l border-white/35 transition-colors duration-300 group-hover:border-[#DC2626]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2 bottom-2 z-20 h-3 w-3 border-r border-b border-white/35 transition-colors duration-300 group-hover:border-[#DC2626]"
        />

        {/* Top museum plaque micro-strip */}
        <div className="mb-2.5 flex items-center justify-between gap-3 px-1">
          <span className="font-mono-tech inline-flex items-center gap-1.5 text-[9px] tracking-[0.22em] text-[#94a3b8] uppercase">
            <ShieldCheck className="h-3 w-3 text-[#DC2626]" />
            {metaLabel}
          </span>
          <span className="font-mono-tech inline-flex items-center gap-1 rounded-full border border-white/[0.1] bg-black/70 px-2.5 py-0.5 text-[8.5px] tracking-[0.2em] text-[#F5F5F7]/85 uppercase transition-colors duration-300 group-hover:border-[#DC2626]/60 group-hover:text-white">
            <span>INSPECT</span>
            <Maximize2 className="h-2.5 w-2.5 text-[#DC2626]" />
          </span>
        </div>

        {/* Exact native 1024x725 landscape framed plate in matte-obsidian (zero crop) */}
        <div className="relative aspect-[1024/725] w-full overflow-hidden rounded-lg bg-[#07090d] p-2 ring-1 ring-white/[0.1] shadow-[inset_0_0_24px_rgba(0,0,0,0.75)] sm:p-3">
          <img
            src={image}
            alt={title}
            loading="lazy"
            decoding="async"
            draggable="false"
            className="h-full w-full rounded object-contain select-none transition-transform duration-700 ease-out group-hover:scale-[1.015]"
          />

          {/* Interactive museum glass holographic glare */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            style={{
              background:
                "radial-gradient(360px circle at var(--cx) var(--cy), rgba(255, 255, 255, 0.24) 0%, rgba(220, 38, 38, 0.06) 36%, transparent 68%)",
              mixBlendMode: "soft-light",
            }}
          />

          {/* Subtle diagonal museum display glass sheen */}
          <div
            aria-hidden="true"
            className="certificate-glass-sweep pointer-events-none absolute -top-1/2 left-0 h-[220%] w-32 rotate-[22deg] bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0"
          />

          {/* Hairline dark glass inner vignette for depth */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(7,9,13,0.16)]"
          />
        </div>
      </button>
    </div>
  );
}
