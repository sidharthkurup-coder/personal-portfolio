import { useEffect, useRef } from "react";

/**
 * Persistent full-viewport monochrome spatial atmosphere canvas driven by a shared mutable
 * sceneRef ({ progress, velocity, chapter, pointerX, pointerY, pointerActive }) with zero
 * React re-renders per frame.
 */
export default function CinemaAtmosphere({ sceneRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let isMobile = width < 768;
    let dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    let rafId = null;
    let hidden = document.hidden;
    let time = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      isMobile = width < 768;
      dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = isMobile ? 42 : 96;
    const particles = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      size: 0.65 + Math.random() * 1.45,
      alpha: 0.14 + Math.random() * 0.34,
      angle: Math.random() * Math.PI * 2,
      radius: 90 + (i % 16) * 24 + Math.random() * 48,
      crimson: i % 13 === 0,
      phase: Math.random() * Math.PI * 2,
    }));

    const onVisibility = () => {
      hidden = document.hidden;
      if (!hidden && rafId === null) {
        rafId = requestAnimationFrame(render);
      }
    };

    const render = () => {
      if (hidden) {
        rafId = null;
        return;
      }

      time += 0.012;
      const state = sceneRef?.current || {
        progress: 0,
        velocity: 0,
        chapter: 0,
        pointerX: width * 0.5,
        pointerY: height * 0.5,
        pointerActive: false,
      };
      const ch = state.chapter || 0;
      const vel = Math.max(-18, Math.min(18, state.velocity || 0));
      const absVel = Math.abs(vel);

      ctx.clearRect(0, 0, width, height);

      // Ch 01: faint directional studio volumetric beam grazing right portrait plane
      if (ch === 0) {
        const beamX = width * 0.72 + (state.pointerActive ? (state.pointerX / width - 0.5) * 32 : 0);
        const beamGrad = ctx.createRadialGradient(
          beamX,
          height * 0.38,
          10,
          beamX,
          height * 0.42,
          Math.max(width, height) * 0.42
        );
        beamGrad.addColorStop(0, "rgba(245, 245, 247, 0.042)");
        beamGrad.addColorStop(0.55, "rgba(220, 38, 38, 0.012)");
        beamGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = beamGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // Ch 07: soft bottom-center horizon glow
      if (ch === 6) {
        const hGrad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.96,
          20,
          width * 0.5,
          height * 0.96,
          Math.max(width, height) * 0.52
        );
        hGrad.addColorStop(0, "rgba(220, 38, 38, 0.055)");
        hGrad.addColorStop(0.5, "rgba(245, 245, 247, 0.015)");
        hGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = hGrad;
        ctx.fillRect(0, 0, width, height);
      }

      const cx = width * 0.5;
      const cy = height * 0.5;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (ch === 0) {
          // Gentle studio dust motes
          p.x += p.vx * 0.55 + Math.sin(time + p.phase) * 0.08;
          p.y += p.vy * 0.45 - 0.08;
        } else if (ch === 1) {
          // Concentric orbital arcs around Manifesto stage center
          const speed = 0.0022 + absVel * 0.0008;
          p.angle += speed * (i % 2 === 0 ? 1 : -0.75);
          const targetX = cx + Math.cos(p.angle) * p.radius;
          const targetY = cy + Math.sin(p.angle) * (p.radius * 0.68);
          p.x += (targetX - p.x) * 0.032;
          p.y += (targetY - p.y) * 0.032;
        } else if (ch === 2) {
          // Architectural vertical drift vectors reacting to scroll velocity
          p.x += Math.sin(time * 0.7 + p.phase) * 0.1;
          p.y -= 0.35 + absVel * 0.16;
        } else if (ch === 3) {
          // Museum spotlight slow-motion dust with subtle shimmer
          p.x += Math.sin(time * 0.4 + p.phase) * 0.16;
          p.y += Math.cos(time * 0.35 + p.phase) * 0.12 - 0.06;
        } else if (ch === 4) {
          // Smooth horizontal laminar streams coupled to scroll velocity
          p.x -= 0.55 + absVel * 0.38;
          p.y += Math.sin(time + p.phase) * 0.12;
        } else if (ch === 5) {
          // Crisp autonomous telemetry drift curving gently around cursor
          p.x += p.vx * 1.15;
          p.y += p.vy * 1.15;
          if (!isMobile && state.pointerActive) {
            const dx = p.x - state.pointerX;
            const dy = p.y - state.pointerY;
            const dist = Math.hypot(dx, dy);
            if (dist < 140 && dist > 1) {
              const force = ((140 - dist) / 140) * 0.45;
              p.x += (dx / dist) * force;
              p.y += (dy / dist) * force;
            }
          }
        } else {
          // Soft radial convergence toward bottom-center horizon glow
          const tx = cx + Math.sin(time * 0.5 + p.phase) * width * 0.32;
          const ty = height * 0.9;
          p.x += (tx - p.x) * 0.002 + p.vx * 0.35;
          p.y += (ty - p.y) * 0.002 + 0.22;
        }

        // Wrap around viewport edges
        if (p.x < -16) p.x = width + 16;
        if (p.x > width + 16) p.x = -16;
        if (p.y < -16) p.y = height + 16;
        if (p.y > height + 16) p.y = -16;

        const twinkle = 0.72 + Math.sin(time * 1.8 + p.phase) * 0.28;
        const alpha = p.alpha * twinkle * (ch === 3 ? 1.25 : 0.85);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.crimson ? p.size * 1.18 : p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.crimson
          ? `rgba(220, 38, 38, ${Math.min(0.42, alpha * 0.95).toFixed(3)})`
          : `rgba(245, 245, 247, ${Math.min(0.36, alpha * 0.65).toFixed(3)})`;
        ctx.fill();

        // Academic vertical micro-streak on velocity
        if (ch === 2 && absVel > 1.2 && i % 3 === 0) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x, p.y + Math.min(26, absVel * 2.2));
          ctx.strokeStyle = "rgba(245, 245, 247, 0.08)";
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }

      // Ch 06: subtle autonomous telemetry connection filaments
      if (ch === 5) {
        const linkDist = isMobile ? 76 : 112;
        const step = isMobile ? 2 : 1;
        for (let i = 0; i < particles.length; i += step) {
          for (let j = i + step; j < particles.length; j += step) {
            const a = particles[i];
            const b = particles[j];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < linkDist) {
              const op = (1 - d / linkDist) * 0.11;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.strokeStyle = a.crimson || b.crimson
                ? `rgba(220, 38, 38, ${(op * 1.35).toFixed(3)})`
                : `rgba(245, 245, 247, ${op.toFixed(3)})`;
              ctx.lineWidth = 0.6;
              ctx.stroke();
            }
          }
        }
      }

      rafId = requestAnimationFrame(render);
    };

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    if (!hidden) {
      rafId = requestAnimationFrame(render);
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [sceneRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1]"
    />
  );
}
