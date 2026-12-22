/**
 * Bespoke animated minimalist monochrome + crimson SVG schematics for Chapters 06 & 07.
 * All motion uses lightweight CSS keyframes / SMIL-free transforms honoring reduced-motion.
 */

export function AutonomousSchematic({ index }) {
  if (index === 0) {
    // UAVs: Precision rotating quad-rotor & flight-attitude horizon reticle
    return (
      <svg
        viewBox="0 0 64 44"
        className="h-9 w-14 shrink-0 text-[#F5F5F7]/70"
        aria-hidden="true"
      >
        <circle cx="32" cy="22" r="14" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.9" strokeDasharray="3 3" />
        <line x1="10" y1="22" x2="23" y2="22" stroke="rgba(245,245,247,0.45)" strokeWidth="1" />
        <line x1="41" y1="22" x2="54" y2="22" stroke="rgba(245,245,247,0.45)" strokeWidth="1" />
        <g className="animate-slow-orbit" style={{ transformOrigin: "32px 22px" }}>
          <line x1="21" y1="11" x2="43" y2="33" stroke="rgba(245,245,247,0.28)" strokeWidth="1" />
          <line x1="43" y1="11" x2="21" y2="33" stroke="rgba(245,245,247,0.28)" strokeWidth="1" />
          <circle cx="21" cy="11" r="3" fill="none" stroke="rgba(245,245,247,0.55)" strokeWidth="0.9" />
          <circle cx="43" cy="11" r="3" fill="none" stroke="rgba(220,38,38,0.85)" strokeWidth="0.9" />
          <circle cx="21" cy="33" r="3" fill="none" stroke="rgba(245,245,247,0.55)" strokeWidth="0.9" />
          <circle cx="43" cy="33" r="3" fill="none" stroke="rgba(245,245,247,0.55)" strokeWidth="0.9" />
        </g>
        <circle cx="32" cy="22" r="2" fill="#DC2626" />
      </svg>
    );
  }

  if (index === 1) {
    // Swarm: Hexagonal 6-node decentralized mesh with pulsing crimson sync links
    const nodes = [
      [32, 6],
      [48, 14],
      [48, 30],
      [32, 38],
      [16, 30],
      [16, 14],
    ];
    return (
      <svg viewBox="0 0 64 44" className="h-9 w-14 shrink-0" aria-hidden="true">
        <polygon
          points={nodes.map(([x, y]) => `${x},${y}`).join(" ")}
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="0.8"
        />
        {nodes.map(([x, y], i) => (
          <line
            key={`l-${i}`}
            x1="32"
            y1="22"
            x2={x}
            y2={y}
            stroke={i % 2 === 0 ? "rgba(220,38,38,0.52)" : "rgba(245,245,247,0.22)"}
            strokeWidth="0.85"
            className="schematic-pulse-line"
            style={{ animationDelay: `${i * 0.28}s` }}
          />
        ))}
        {nodes.map(([x, y], i) => (
          <circle
            key={`n-${i}`}
            cx={x}
            cy={y}
            r="2.1"
            fill={i === 0 ? "#DC2626" : "rgba(245,245,247,0.75)"}
          />
        ))}
        <circle cx="32" cy="22" r="2.6" fill="#DC2626" />
      </svg>
    );
  }

  if (index === 2) {
    // Embedded: Smoothly scrolling oscilloscope / hardware PWM telemetry wave
    return (
      <svg viewBox="0 0 64 44" className="h-9 w-14 shrink-0 overflow-hidden" aria-hidden="true">
        <line x1="2" y1="22" x2="62" y2="22" stroke="rgba(255,255,255,0.1)" strokeWidth="0.7" strokeDasharray="2 3" />
        <g className="schematic-wave-shift">
          <path
            d="M 0 22 L 8 22 L 10 10 L 18 10 L 20 32 L 28 32 L 30 22 L 40 22 L 42 10 L 50 10 L 52 32 L 60 32 L 62 22 L 72 22 L 74 10 L 82 10 L 84 32 L 92 32 L 94 22 L 104 22"
            fill="none"
            stroke="rgba(245,245,247,0.68)"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M 0 22 Q 8 6 16 22 T 32 22 T 48 22 T 64 22 T 80 22 T 96 22"
            fill="none"
            stroke="rgba(220,38,38,0.65)"
            strokeWidth="0.9"
          />
        </g>
      </svg>
    );
  }

  // Defence / iDEX: Sweeping radar sector cone with crimson target lock blips
  return (
    <svg viewBox="0 0 64 44" className="h-9 w-14 shrink-0" aria-hidden="true">
      <circle cx="32" cy="22" r="18" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.8" />
      <circle cx="32" cy="22" r="11" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="0.7" strokeDasharray="2 3" />
      <line x1="12" y1="22" x2="52" y2="22" stroke="rgba(255,255,255,0.08)" strokeWidth="0.7" />
      <line x1="32" y1="2" x2="32" y2="42" stroke="rgba(255,255,255,0.08)" strokeWidth="0.7" />
      <g className="radar-sector-sweep" style={{ transformOrigin: "32px 22px" }}>
        <path
          d="M 32 22 L 32 4 A 18 18 0 0 1 48 13 Z"
          fill="rgba(220,38,38,0.22)"
        />
        <line x1="32" y1="22" x2="48" y2="13" stroke="rgba(220,38,38,0.85)" strokeWidth="1" />
      </g>
      <circle cx="40" cy="14" r="1.8" fill="#DC2626" className="schematic-pulse-line" />
      <circle cx="24" cy="28" r="1.4" fill="rgba(245,245,247,0.75)" />
      <circle cx="32" cy="22" r="1.6" fill="#F5F5F7" />
    </svg>
  );
}

export function TrioEmblem({ index }) {
  if (index === 0) {
    // Outdoor: Layered animated topographic mountain ridge contour lines
    return (
      <svg viewBox="0 0 48 28" className="h-6 w-10 shrink-0" aria-hidden="true">
        <path
          d="M 2 24 L 13 8 L 21 18 L 29 5 L 40 20 L 46 24"
          fill="none"
          stroke="rgba(245,245,247,0.58)"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 6 24 L 15 13 L 23 20 L 31 11 L 42 24"
          fill="none"
          stroke="rgba(220,38,38,0.65)"
          strokeWidth="0.9"
          strokeLinecap="round"
          className="schematic-pulse-line"
        />
      </svg>
    );
  }

  if (index === 1) {
    // Tech Exploration: Orbiting minimalist neural-atom signal rings
    return (
      <svg viewBox="0 0 40 28" className="h-6 w-9 shrink-0" aria-hidden="true">
        <g style={{ transformOrigin: "20px 14px" }} className="animate-slow-orbit">
          <ellipse cx="20" cy="14" rx="13" ry="5.5" fill="none" stroke="rgba(245,245,247,0.42)" strokeWidth="0.9" />
          <circle cx="33" cy="14" r="1.6" fill="#DC2626" />
        </g>
        <g style={{ transformOrigin: "20px 14px" }} className="animate-slow-orbit-reverse">
          <ellipse cx="20" cy="14" rx="13" ry="5.5" transform="rotate(60 20 14)" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.85" />
        </g>
        <circle cx="20" cy="14" r="2.2" fill="#F5F5F7" />
      </svg>
    );
  }

  // Fitness: Sleek animated biometric pulse waveform
  return (
    <svg viewBox="0 0 48 28" className="h-6 w-10 shrink-0 overflow-hidden" aria-hidden="true">
      <path
        d="M 2 16 L 12 16 L 16 7 L 21 23 L 25 11 L 29 16 L 46 16"
        fill="none"
        stroke="rgba(220,38,38,0.85)"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="biometric-trace"
      />
    </svg>
  );
}
