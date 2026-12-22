import { useEffect, useRef } from "react";
import { audioEngine } from "../audio/SpatialAudioEngine";

/**
 * Viewport-gated 3D-projected wireframe geodesic meridian sphere + tilted crimson
 * equatorial ring rendered behind Chapter 02 Manifesto, synced to manifestoProgressRef.
 */
export default function ManifestoOrbCanvas({ progressRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = canvas.clientWidth || 640;
    let height = canvas.clientHeight || 640;
    let isMobile = window.innerWidth < 768;
    let dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    let inView = false;
    let hidden = document.hidden;
    let rafId = null;
    let idleTime = 0;
    let pulseActive = false;
    let pulseRadius = 0;
    let pulseAlpha = 0;
    let climaxArmed = true;

    const resize = () => {
      width = canvas.clientWidth || 640;
      height = canvas.clientHeight || 640;
      isMobile = window.innerWidth < 768;
      dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const startIfReady = () => {
      if (inView && !hidden && rafId === null) {
        rafId = requestAnimationFrame(draw);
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
      { rootMargin: "140px 0px" }
    );
    observer.observe(canvas);

    const onVisibility = () => {
      hidden = document.hidden;
      if (hidden) stopLoop();
      else startIfReady();
    };

    // 3D rotation helper
    const project = (x, y, z, rotY, rotX, scale, cx, cy) => {
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;

      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;

      const persp = 3.2 / (3.2 - z2 * 0.72);
      return {
        px: cx + x1 * scale * persp,
        py: cy + y2 * scale * persp,
        z: z2,
      };
    };

    const draw = () => {
      if (!inView || hidden) {
        rafId = null;
        return;
      }

      idleTime += 0.008;
      const prog = Math.max(0, Math.min(1, progressRef?.current ?? 0));
      const energy = audioEngine.getEnergy();

      // Trigger one-shot shockwave pulse at Manifesto climax
      if (prog >= 0.64 && climaxArmed) {
        climaxArmed = false;
        pulseActive = true;
        pulseRadius = 0.28;
        pulseAlpha = 0.68;
      } else if (prog < 0.45) {
        climaxArmed = true;
      }

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const baseR = Math.min(width, height) * 0.34;
      const expand = 0.68 + prog * 0.5 + energy * 0.05;
      const r = baseR * expand;
      const rotY = idleTime * 0.45 + prog * Math.PI * 1.45;
      const rotX = 0.38 - prog * 0.28 + Math.sin(idleTime * 0.35) * 0.08;

      const fade = 0.22 + Math.sin(prog * Math.PI) * 0.22;

      // Latitude rings
      const lats = isMobile ? [-0.6, -0.3, 0, 0.3, 0.6] : [-0.72, -0.42, -0.15, 0.15, 0.42, 0.72];
      const segs = isMobile ? 36 : 48;
      ctx.lineWidth = 0.7;

      for (let li = 0; li < lats.length; li++) {
        const lat = lats[li];
        const ringR = Math.sqrt(Math.max(0, 1 - lat * lat));
        ctx.beginPath();
        for (let s = 0; s <= segs; s++) {
          const theta = (s / segs) * Math.PI * 2;
          const pt = project(Math.cos(theta) * ringR, lat, Math.sin(theta) * ringR, rotY, rotX, r, cx, cy);
          if (s === 0) ctx.moveTo(pt.px, pt.py);
          else ctx.lineTo(pt.px, pt.py);
        }
        ctx.strokeStyle = `rgba(245, 245, 247, ${(fade * 0.26).toFixed(3)})`;
        ctx.stroke();
      }

      // Meridian longitudes
      const lonCount = isMobile ? 6 : 8;
      for (let m = 0; m < lonCount; m++) {
        const phi = (m / lonCount) * Math.PI;
        ctx.beginPath();
        for (let s = 0; s <= segs; s++) {
          const theta = (s / segs) * Math.PI * 2;
          const x = Math.cos(theta) * Math.cos(phi);
          const y = Math.sin(theta);
          const z = Math.cos(theta) * Math.sin(phi);
          const pt = project(x, y, z, rotY, rotX, r, cx, cy);
          if (s === 0) ctx.moveTo(pt.px, pt.py);
          else ctx.lineTo(pt.px, pt.py);
        }
        ctx.strokeStyle = `rgba(245, 245, 247, ${(fade * 0.22).toFixed(3)})`;
        ctx.stroke();
      }

      // Tilted crimson equatorial telemetry ring that aligns level near 'build it.'
      const eqTilt = (1 - Math.min(1, prog / 0.68)) * 0.55;
      ctx.beginPath();
      for (let s = 0; s <= segs; s++) {
        const theta = (s / segs) * Math.PI * 2;
        const x = Math.cos(theta) * 1.18;
        const z = Math.sin(theta) * 1.18;
        const y = Math.sin(theta) * eqTilt;
        const pt = project(x, y, z, rotY * 1.15, rotX * 0.65, r, cx, cy);
        if (s === 0) ctx.moveTo(pt.px, pt.py);
        else ctx.lineTo(pt.px, pt.py);
      }
      ctx.strokeStyle = `rgba(220, 38, 38, ${(0.22 + prog * 0.34).toFixed(3)})`;
      ctx.lineWidth = 1.15;
      ctx.stroke();

      // Orbiting bright crimson telemetry node on equatorial ring
      const nodeTheta = idleTime * 1.8 + prog * Math.PI * 3.0;
      const nPt = project(
        Math.cos(nodeTheta) * 1.18,
        Math.sin(nodeTheta) * eqTilt,
        Math.sin(nodeTheta) * 1.18,
        rotY * 1.15,
        rotX * 0.65,
        r,
        cx,
        cy
      );
      ctx.beginPath();
      ctx.arc(nPt.px, nPt.py, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(220, 38, 38, 0.9)";
      ctx.fill();

      // Radial climax shockwave ring
      if (pulseActive) {
        pulseRadius += 0.032;
        pulseAlpha *= 0.935;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(width, height) * pulseRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(220, 38, 38, ${pulseAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (pulseAlpha < 0.015) {
          pulseActive = false;
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stopLoop();
      observer.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [progressRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
    />
  );
}
