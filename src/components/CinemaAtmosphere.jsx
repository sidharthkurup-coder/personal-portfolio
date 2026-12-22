import { useEffect, useRef } from "react";

/**
 * Persistent full-viewport monochrome spatial atmosphere canvas (3 depth strata,
 * scroll-velocity optical warp streaks, and interactive click shockwave ripples).
 * Driven by shared mutable sceneRef with zero React re-renders per frame.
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

    const ripples = [];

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

    // 3 depth strata: 0 = distant fine dust, 1 = mid luminous specks, 2 = soft foreground bokeh
    const count = isMobile ? 48 : 108;
    const particles = Array.from({ length: count }, (_, i) => {
      const layer = i % 10 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
      const depthMul = layer === 2 ? 1.65 : layer === 1 ? 1.05 : 0.6;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28 * depthMul,
        vy: (Math.random() - 0.5) * 0.28 * depthMul,
        layer,
        depthMul,
        size:
          layer === 2
            ? 2.2 + Math.random() * 1.6
            : layer === 1
            ? 1.05 + Math.random() * 0.9
            : 0.55 + Math.random() * 0.6,
        alpha: layer === 2 ? 0.14 : layer === 1 ? 0.28 : 0.2,
        angle: Math.random() * Math.PI * 2,
        radius: 90 + (i % 16) * 24 + Math.random() * 48,
        crimson: i % 12 === 0,
        phase: Math.random() * Math.PI * 2,
      };
    });

    const onPointerDown = (e) => {
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 6,
        alpha: 0.42,
        crimson: ripples.length % 2 === 0,
      });
      if (ripples.length > 6) ripples.shift();
    };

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
      const vel = Math.max(-22, Math.min(22, state.velocity || 0));
      const absVel = Math.abs(vel);

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (ch === 0) {
          p.x += p.vx * 0.55 + Math.sin(time + p.phase) * 0.08;
          p.y += p.vy * 0.45 - 0.08 * p.depthMul;
        } else if (ch === 1) {
          const speed = (0.002 + absVel * 0.0007) * p.depthMul;
          p.angle += speed * (i % 2 === 0 ? 1 : -0.75);
          const targetX = cx + Math.cos(p.angle) * p.radius;
          const targetY = cy + Math.sin(p.angle) * (p.radius * 0.68);
          p.x += (targetX - p.x) * 0.032;
          p.y += (targetY - p.y) * 0.032;
        } else if (ch === 2) {
          p.x += Math.sin(time * 0.7 + p.phase) * 0.12;
          p.y -= (0.32 + absVel * 0.2) * p.depthMul;
        } else if (ch === 3) {
          p.x += Math.sin(time * 0.4 + p.phase) * 0.18 * p.depthMul;
          p.y += Math.cos(time * 0.35 + p.phase) * 0.14 - 0.06;
        } else if (ch === 4) {
          p.x -= (0.6 + absVel * 0.45) * p.depthMul;
          p.y += Math.sin(time + p.phase) * 0.12;
        } else if (ch === 5) {
          p.x += p.vx * 1.1;
          p.y += p.vy * 1.1;
          if (!isMobile && state.pointerActive) {
            const dx = p.x - state.pointerX;
            const dy = p.y - state.pointerY;
            const dist = Math.hypot(dx, dy);
            if (dist < 150 && dist > 1) {
              const force = ((150 - dist) / 150) * 0.5;
              p.x += (dx / dist) * force;
              p.y += (dy / dist) * force;
            }
          }
        } else {
          const tx = cx + Math.sin(time * 0.5 + p.phase) * width * 0.34;
          const ty = height * 0.9;
          p.x += (tx - p.x) * 0.002 + p.vx * 0.35;
          p.y += (ty - p.y) * 0.002 + 0.24 * p.depthMul;
        }

        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        if (p.y > height + 20) p.y = -20;

        const twinkle = 0.72 + Math.sin(time * 1.9 + p.phase) * 0.28;
        const alpha = p.alpha * twinkle * (ch === 3 ? 1.25 : 0.92);
        const colorStr = p.crimson
          ? `rgba(220, 38, 38, ${Math.min(0.45, alpha * 1.05).toFixed(3)})`
          : `rgba(245, 245, 247, ${Math.min(0.38, alpha).toFixed(3)})`;

        // Velocity optical warp streaks when scrolling fast
        if (absVel > 2.2 && p.layer >= 1) {
          const streakLen = Math.min(34, absVel * 1.85 * p.depthMul);
          ctx.beginPath();
          if (ch === 4) {
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x + (vel >= 0 ? streakLen : -streakLen), p.y);
          } else {
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x, p.y - (vel >= 0 ? -streakLen : streakLen));
          }
          ctx.strokeStyle = colorStr;
          ctx.lineWidth = p.layer === 2 ? 1.1 : 0.7;
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.crimson && p.layer < 2 ? p.size * 1.18 : p.size, 0, Math.PI * 2);
          ctx.fillStyle = colorStr;
          ctx.fill();
        }
      }

      // Ch 06: subtle autonomous telemetry connection filaments
      if (ch === 5) {
        const linkDist = isMobile ? 74 : 112;
        const step = isMobile ? 2 : 1;
        for (let i = 0; i < particles.length; i += step) {
          for (let j = i + step; j < particles.length; j += step) {
            const a = particles[i];
            const b = particles[j];
            if (a.layer === 2 || b.layer === 2) continue;
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < linkDist) {
              const op = (1 - d / linkDist) * 0.1;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.strokeStyle =
                a.crimson || b.crimson
                  ? `rgba(220, 38, 38, ${(op * 1.3).toFixed(3)})`
                  : `rgba(245, 245, 247, ${op.toFixed(3)})`;
              ctx.lineWidth = 0.6;
              ctx.stroke();
            }
          }
        }
      }

      // Interactive expanding concentric click shockwave ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += 2.6;
        rp.alpha *= 0.935;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = rp.crimson
          ? `rgba(220, 38, 38, ${rp.alpha.toFixed(3)})`
          : `rgba(245, 245, 247, ${(rp.alpha * 0.8).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(rp.x, rp.y, Math.max(2, rp.radius * 0.56), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(245, 245, 247, ${(rp.alpha * 0.35).toFixed(3)})`;
        ctx.lineWidth = 0.6;
        ctx.stroke();

        if (rp.alpha < 0.012) {
          ripples.splice(i, 1);
        }
      }

      rafId = requestAnimationFrame(render);
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    if (!hidden) {
      rafId = requestAnimationFrame(render);
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [sceneRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[2]"
    />
  );
}
