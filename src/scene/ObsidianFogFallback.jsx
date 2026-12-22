/**
 * Zero-dependency 2D radial-fog obsidian backdrop used as the instant FCP skeleton
 * while AtmosphericStage lazy-loads, and as the static fallback for
 * prefers-reduced-motion or WebGL unavailability/context loss.
 */
export default function ObsidianFogFallback() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#07090d]"
    >
      {/* Cool-slate ambient top hemisphere wash */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 72% 58% at 50% 34%, rgba(148, 163, 184, 0.14) 0%, rgba(15, 23, 42, 0.24) 44%, rgba(7, 9, 13, 0) 78%)",
        }}
      />
      {/* Subtle surgical crimson core glow */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 52% 48%, rgba(220, 38, 38, 0.11) 0%, rgba(220, 38, 38, 0.03) 26%, transparent 56%)",
        }}
      />
      {/* Subtle cyan/slate side bounce */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 46% 42% at 14% 62%, rgba(56, 189, 248, 0.07) 0%, transparent 72%)",
        }}
      />
      {/* Fine architectural perspective floor grid */}
      <div
        className="absolute inset-x-0 bottom-0 h-[44vh] opacity-25"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)",
          backgroundSize: "52px 52px",
          maskImage:
            "linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.28) 55%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.28) 55%, transparent 100%)",
          transform: "perspective(520px) rotateX(62deg)",
          transformOrigin: "50% 100%",
        }}
      />
      {/* Cinematic edge vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 75% at 50% 50%, transparent 35%, rgba(7, 9, 13, 0.85) 100%)",
        }}
      />
    </div>
  );
}
