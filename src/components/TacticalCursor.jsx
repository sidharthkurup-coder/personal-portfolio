import { memo, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { audioEngine } from "../audio/SpatialAudioEngine";

const INTERACTIVE_SELECTOR = "a, button, [role='button'], [data-cursor]";

/**
 * Non-overlapping tactical precision reticle cursor for desktop fine pointers.
 * - Mounted via createPortal(document.body) at z-[9990] outside transformed wrappers.
 * - Tracks pointer coordinates via direct left/top writes in rAF (zero GSAP/compositor
 *   conflicts, zero per-frame React re-renders, zero inline JSX style resets).
 * - Morphs cleanly from a crimson precision dot to a square reticle on interactive targets,
 *   and renders contextual badges (JUMP, AUDIO, COPY, OPEN, TOP) offset (+22px, +22px)
 *   below-right so they NEVER overlap hovered text or chapter tooltips.
 * - Fires tactile hover ticks and click snaps through SpatialAudioEngine.
 */
function TacticalCursor() {
  const [enabled] = useState(() => {
    if (typeof window === "undefined") return false;
    const isCoarse = window.matchMedia("(pointer: coarse)").matches;
    const isFine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return isFine && !isCoarse && !reduced;
  });

  const [cursorState, setCursorState] = useState({
    visible: false,
    interactive: false,
    label: "",
    pressed: false,
  });

  const dotRef = useRef(null);
  const reticleRef = useRef(null);
  const badgeRef = useRef(null);
  const coordsRef = useRef({ tx: -100, ty: -100, rx: -100, ry: -100 });
  const rafRef = useRef(null);
  const lastInteractiveRef = useRef(null);
  const stateRef = useRef({
    visible: false,
    interactive: false,
    label: "",
    pressed: false,
  });

  useEffect(() => {
    if (!enabled) return;

    const placeElements = () => {
      const c = coordsRef.current;
      if (dotRef.current) {
        dotRef.current.style.left = `${c.tx - 4}px`;
        dotRef.current.style.top = `${c.ty - 4}px`;
      }
      if (reticleRef.current) {
        reticleRef.current.style.left = `${c.rx - 14}px`;
        reticleRef.current.style.top = `${c.ry - 14}px`;
      }
      if (badgeRef.current) {
        const bx = Math.min(c.rx + 22, Math.max(8, window.innerWidth - 78));
        const by = Math.min(c.ry + 22, Math.max(8, window.innerHeight - 28));
        badgeRef.current.style.left = `${bx}px`;
        badgeRef.current.style.top = `${by}px`;
      }
    };

    const commitState = (patch) => {
      const prev = stateRef.current;
      const next = { ...prev, ...patch };
      if (
        prev.visible === next.visible &&
        prev.interactive === next.interactive &&
        prev.label === next.label &&
        prev.pressed === next.pressed
      ) {
        return;
      }
      stateRef.current = next;
      setCursorState(next);
    };

    const applyPositions = () => {
      const c = coordsRef.current;
      c.rx += (c.tx - c.rx) * 0.35;
      c.ry += (c.ty - c.ry) * 0.35;
      placeElements();

      const dist = Math.abs(c.tx - c.rx) + Math.abs(c.ty - c.ry);
      if (dist > 0.25 && stateRef.current.visible) {
        rafRef.current = requestAnimationFrame(applyPositions);
      } else {
        c.rx = c.tx;
        c.ry = c.ty;
        placeElements();
        rafRef.current = null;
      }
    };

    const scheduleFrame = () => {
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(applyPositions);
      }
    };

    const syncTarget = (target) => {
      const interactiveEl = target?.closest?.(INTERACTIVE_SELECTOR) || null;
      const labeledEl = target?.closest?.("[data-cursor]") || null;
      const label = labeledEl?.getAttribute("data-cursor")?.trim() || "";

      if (interactiveEl && interactiveEl !== lastInteractiveRef.current) {
        lastInteractiveRef.current = interactiveEl;
        audioEngine.playHoverTick();
      } else if (!interactiveEl) {
        lastInteractiveRef.current = null;
      }

      commitState({
        visible: true,
        interactive: Boolean(interactiveEl),
        label,
      });
    };

    const onPointerMove = (e) => {
      if (e.pointerType === "touch") return;
      const c = coordsRef.current;
      if (!stateRef.current.visible) {
        c.rx = e.clientX;
        c.ry = e.clientY;
      }
      c.tx = e.clientX;
      c.ty = e.clientY;
      syncTarget(e.target);
      placeElements();
      scheduleFrame();
    };

    const onPointerOver = (e) => {
      if (e.pointerType === "touch") return;
      const c = coordsRef.current;
      if (Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
        c.tx = e.clientX;
        c.ty = e.clientY;
      }
      syncTarget(e.target);
      placeElements();
      scheduleFrame();
    };

    const onPointerDown = (e) => {
      if (e.pointerType === "touch") return;
      audioEngine.playClickSnap();
      commitState({ pressed: true });
    };

    const onPointerUp = (e) => {
      if (e.pointerType === "touch") return;
      commitState({ pressed: false });
    };

    const onPointerLeave = () => {
      lastInteractiveRef.current = null;
      commitState({ visible: false, interactive: false, label: "", pressed: false });
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    placeElements();

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerover", onPointerOver, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerover", onPointerOver);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("mouseleave", onPointerLeave);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [enabled]);

  // Keep DOM positions aligned whenever discrete visibility/label states toggle
  useEffect(() => {
    if (!enabled) return;
    const c = coordsRef.current;
    if (dotRef.current) {
      dotRef.current.style.left = `${c.tx - 4}px`;
      dotRef.current.style.top = `${c.ty - 4}px`;
    }
    if (reticleRef.current) {
      reticleRef.current.style.left = `${c.rx - 14}px`;
      reticleRef.current.style.top = `${c.ry - 14}px`;
    }
    if (badgeRef.current) {
      const bx = Math.min(c.rx + 22, Math.max(8, window.innerWidth - 78));
      const by = Math.min(c.ry + 22, Math.max(8, window.innerHeight - 28));
      badgeRef.current.style.left = `${bx}px`;
      badgeRef.current.style.top = `${by}px`;
    }
  }, [enabled, cursorState]);

  if (!enabled || typeof document === "undefined") return null;

  const { visible, interactive, label, pressed } = cursorState;

  return createPortal(
    <>
      <div
        ref={dotRef}
        aria-hidden="true"
        className={`pointer-events-none fixed z-[9990] h-2 w-2 rounded-full bg-red-500 shadow-[0_0_10px_rgba(220,38,38,0.65)] ${
          visible && !interactive ? "hidden lg:block" : "hidden"
        }`}
      />
      <div
        ref={reticleRef}
        aria-hidden="true"
        className={`pointer-events-none fixed z-[9990] h-7 w-7 items-center justify-center rounded-[2px] border border-red-500/80 bg-red-500/5 transition-transform duration-150 ${
          visible && interactive ? "hidden lg:flex" : "hidden"
        } ${pressed ? "scale-90" : "scale-100"}`}
      >
        <span className="h-1 w-1 rounded-full bg-red-500/85" />
      </div>
      <div
        ref={badgeRef}
        aria-hidden="true"
        className={`font-mono-tech pointer-events-none fixed z-[9991] rounded border border-white/20 bg-black/90 px-2 py-0.5 text-[9px] font-medium tracking-[0.2em] whitespace-nowrap text-neutral-100 uppercase shadow-lg ${
          visible && label ? "hidden lg:block" : "hidden"
        }`}
      >
        {label}
      </div>
    </>,
    document.body
  );
}

export default memo(TacticalCursor);
