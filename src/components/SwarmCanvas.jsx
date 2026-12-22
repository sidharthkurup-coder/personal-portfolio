import { useEffect, useRef } from "react";

/**
 * Viewport-gated aerospace command canvas inside Chapter 06 Part A:
 * 3D perspective scrolling terrain wireframe, autonomous micro-UAV boids with fading
 * luminescent flight trails, pulsing radar waves, and diamond target-acquisition brackets.
 */
export default function SwarmCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = canvas.clientWidth || 800;
    let height = canvas.clientHeight || 600;
    let isMobile = window.innerWidth < 768;
    let dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    let inView = false;
    let hidden = document.hidden;
    let rafId = null;
    let time = 0;

    const pointer = { x: -9999, y: -9999, active: false };

    const resize = () => {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || 600;
      isMobile = window.innerWidth < 768;
      dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const agentCount = isMobile ? 12 : 22;
    const agents = Array.from({ length: agentCount }, (_, i) => ({
      x: width * (0.2 + Math.random() * 0.6),
      y: height * (0.14 + Math.random() * 0.56),
      vx: (Math.random() - 0.5) * 1.4,
      vy: (Math.random() - 0.5) * 1.4,
      leader: i === 0 || i === Math.floor(agentCount / 2),
      group: i < agentCount / 2 ? 0 : 1,
      trail: [],
    }));

    const onPointerMove = (e) => {
      if (isMobile) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active =
        pointer.x >= -40 &&
        pointer.x <= width + 40 &&
        pointer.y >= -40 &&
        pointer.y <= height + 40;
    };

    const startIfReady = () => {
      if (inView && !hidden && rafId === null) {
        rafId = requestAnimationFrame(step);
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting);
        if (inView) startIfReady();
        else stopLoop();
      },
      { rootMargin: "160px 0px" }
    );
    observer.observe(canvas);

    const onVisibility = () => {
      hidden = document.hidden;
      if (hidden) stopLoop();
      else startIfReady();
    };

    const drawTerrainGrid = () => {
      const horizonY = height * 0.58;
      const vanishX = width * 0.5;
      const vLines = isMobile ? 10 : 18;
      ctx.lineWidth = 0.6;

      // Subtle horizon hairline
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(width, horizonY);
      ctx.strokeStyle = "rgba(220, 38, 38, 0.14)";
      ctx.stroke();

      // Perspective radiating longitudinal lines
      for (let i = -vLines; i <= vLines; i++) {
        const bottomX = vanishX + (i / vLines) * width * 1.15;
        ctx.beginPath();
        ctx.moveTo(vanishX, horizonY);
        ctx.lineTo(bottomX, height);
        ctx.strokeStyle = "rgba(245, 245, 247, 0.032)";
        ctx.stroke();
      }

      // Scrolling horizontal depth bands
      const rows = isMobile ? 6 : 9;
      const scrollOff = (time * 0.85) % 1;
      for (let r = 0; r < rows; r++) {
        const t = (r + scrollOff) / rows;
        const persp = t * t;
        const y = horizonY + persp * (height - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.strokeStyle = `rgba(245, 245, 247, ${(0.015 + persp * 0.045).toFixed(3)})`;
        ctx.stroke();
      }
    };

    const step = () => {
      if (!inView || hidden) {
        rafId = null;
        return;
      }

      time += 0.008;
      ctx.clearRect(0, 0, width, height);

      drawTerrainGrid();

      // Pulsing concentric radar wave circles from right reticle area
      const radarX = isMobile ? width * 0.82 : width * 0.78;
      const radarY = height * 0.24;
      for (let w = 0; w < 2; w++) {
        const ph = (time * 0.45 + w * 0.5) % 1;
        ctx.beginPath();
        ctx.arc(radarX, radarY, 16 + ph * (isMobile ? 160 : 240), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(220, 38, 38, ${((1 - ph) * 0.14).toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      const wp0 = {
        x: width * 0.34 + Math.cos(time * 0.7) * (width * 0.16),
        y: height * 0.36 + Math.sin(time * 0.9) * (height * 0.18),
      };
      const wp1 = {
        x: width * 0.7 + Math.sin(time * 0.55) * (width * 0.15),
        y: height * 0.48 + Math.cos(time * 0.8) * (height * 0.2),
      };

      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        let sepX = 0;
        let sepY = 0;
        let aliX = 0;
        let aliY = 0;
        let cohX = 0;
        let cohY = 0;
        let neighbors = 0;

        for (let j = 0; j < agents.length; j++) {
          if (i === j) continue;
          const b = agents[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          if (d < 130 && d > 0.001) {
            neighbors++;
            aliX += b.vx;
            aliY += b.vy;
            cohX += b.x;
            cohY += b.y;
            if (d < 52) {
              sepX -= (dx / d) * (1 - d / 52);
              sepY -= (dy / d) * (1 - d / 52);
            }
          }
        }

        if (neighbors > 0) {
          aliX = aliX / neighbors - a.vx;
          aliY = aliY / neighbors - a.vy;
          cohX = cohX / neighbors - a.x;
          cohY = cohY / neighbors - a.y;
          a.vx += aliX * 0.025 + cohX * 0.0022 + sepX * 0.18;
          a.vy += aliY * 0.025 + cohY * 0.0022 + sepY * 0.18;
        }

        const wp = a.group === 0 ? wp0 : wp1;
        a.vx += (wp.x - a.x) * 0.00045;
        a.vy += (wp.y - a.y) * 0.00045;

        if (!isMobile && pointer.active) {
          const pdx = a.x - pointer.x;
          const pdy = a.y - pointer.y;
          const pDist = Math.hypot(pdx, pdy);
          if (pDist < 150 && pDist > 1) {
            const push = ((150 - pDist) / 150) * 0.22;
            a.vx += (pdx / pDist) * push;
            a.vy += (pdy / pDist) * push;
          }
        }

        const speed = Math.hypot(a.vx, a.vy);
        const maxSpeed = isMobile ? 1.15 : 1.6;
        const minSpeed = 0.55;
        if (speed > maxSpeed) {
          a.vx = (a.vx / speed) * maxSpeed;
          a.vy = (a.vy / speed) * maxSpeed;
        } else if (speed < minSpeed && speed > 0.001) {
          a.vx = (a.vx / speed) * minSpeed;
          a.vy = (a.vy / speed) * minSpeed;
        }

        a.x += a.vx;
        a.y += a.vy;

        if (a.x < 18) a.vx += 0.12;
        if (a.x > width - 18) a.vx -= 0.12;
        if (a.y < 18) a.vy += 0.12;
        if (a.y > height - 18) a.vy -= 0.12;

        a.trail.push({ x: a.x, y: a.y });
        if (a.trail.length > 8) a.trail.shift();
      }

      // Faint inter-agent swarm telemetry links
      const linkRadius = isMobile ? 115 : 155;
      for (let i = 0; i < agents.length; i++) {
        for (let j = i + 1; j < agents.length; j++) {
          const a = agents[i];
          const b = agents[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < linkRadius) {
            const alpha = (1 - d / linkRadius) * 0.11;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle =
              a.leader || b.leader
                ? `rgba(220, 38, 38, ${(alpha * 1.45).toFixed(3)})`
                : `rgba(245, 245, 247, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.65;
            ctx.stroke();
          }
        }
      }

      // Trails, chevrons, pulsing leader pings & diamond target-acquisition brackets
      const pingPhase = (time * 0.9) % 1;
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];

        if (a.trail.length > 1) {
          for (let k = 1; k < a.trail.length; k++) {
            const tAlpha = (k / a.trail.length) * (a.leader ? 0.35 : 0.18);
            ctx.beginPath();
            ctx.moveTo(a.trail[k - 1].x, a.trail[k - 1].y);
            ctx.lineTo(a.trail[k].x, a.trail[k].y);
            ctx.strokeStyle = a.leader
              ? `rgba(220, 38, 38, ${tAlpha.toFixed(3)})`
              : `rgba(245, 245, 247, ${tAlpha.toFixed(3)})`;
            ctx.lineWidth = a.leader ? 1.1 : 0.7;
            ctx.stroke();
          }
        }

        const ang = Math.atan2(a.vy, a.vx);

        if (a.leader) {
          ctx.beginPath();
          ctx.arc(a.x, a.y, 4 + pingPhase * 20, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(220, 38, 38, ${((1 - pingPhase) * 0.45).toFixed(3)})`;
          ctx.lineWidth = 0.85;
          ctx.stroke();

          // Dynamic diamond target-acquisition bracket rotating slowly
          ctx.save();
          ctx.translate(a.x, a.y);
          ctx.rotate(time * 0.8 + Math.PI / 4);
          ctx.strokeStyle = "rgba(220, 38, 38, 0.5)";
          ctx.lineWidth = 0.85;
          ctx.strokeRect(-9, -9, 18, 18);
          ctx.restore();
        }

        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-4, 3.2);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-4, -3.2);
        ctx.closePath();
        ctx.fillStyle = a.leader ? "rgba(220, 38, 38, 0.82)" : "rgba(245, 245, 247, 0.52)";
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(step);
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stopLoop();
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-95"
    />
  );
}
