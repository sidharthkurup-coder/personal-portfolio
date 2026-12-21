import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  ArrowUpRight,
  Award,
  Check,
  Copy,
  Mail,
  ShieldCheck,
  X,
} from "lucide-react";
import { profile } from "./data/profile";
import { acoustics } from "./utils/acoustics";

gsap.registerPlugin(ScrollTrigger);

/**
 * Architectural 3D-tilting spotlight surface with cursor-tracking crimson/white border highlight
 * and subtle stereo-panned ceramic hover acoustics.
 */
function SpotlightCard({ children, className = "", tilt = true }) {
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
      const rx = ((y / rect.height) - 0.5) * -5;
      const ry = ((x / rect.width) - 0.5) * 5;
      gsap.to(el, {
        rotateX: rx,
        rotateY: ry,
        transformPerspective: 950,
        duration: 0.42,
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
      duration: 0.65,
      ease: "power3.out",
      overwrite: "auto",
    });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`group relative rounded-xl border border-white/[0.07] bg-[#0A0A0A]/92 will-change-transform transition-colors duration-500 hover:border-white/[0.15] ${className}`}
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
            "radial-gradient(360px circle at var(--mx) var(--my), rgba(220, 38, 38, 0.34), rgba(255, 255, 255, 0.1) 42%, transparent 72%)",
          mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          maskComposite: "exclude",
          WebkitMask:
            "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMaskComposite: "xor",
          padding: "1px",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(420px circle at var(--mx) var(--my), rgba(255, 255, 255, 0.045), transparent 65%)",
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/**
 * Helper to split text into individually animatable kinetic characters inside masked slots.
 */
function KineticChars({ text, className = "" }) {
  return (
    <>
      {text.split("").map((ch, idx) => (
        <span
          key={`${ch}-${idx}`}
          className="inline-block overflow-hidden align-bottom"
        >
          <span
            className={`hero-char inline-block will-change-transform ${className}`}
          >
            {ch === " " ? "\u00A0" : ch}
          </span>
        </span>
      ))}
    </>
  );
}

export default function App() {
  const rootRef = useRef(null);
  const progressBarRef = useRef(null);
  const cursorRingRef = useRef(null);
  const cursorDotRef = useRef(null);
  const marqueeTopRef = useRef(null);
  const marqueeBottomRef = useRef(null);
  const domainsTrackRef = useRef(null);
  const domainsProgressRef = useRef(null);

  const [audioOn, setAudioOn] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lightboxItem, setLightboxItem] = useState(null);
  const [activeDomainIdx, setActiveDomainIdx] = useState(1);

  const manifestoLeadWords =
    "I don't want to simply witness the future of technology. I want to be among those who".split(
      " "
    );
  const manifestoEndPhrase = "build it.";

  const handleToggleAudio = () => {
    const next = acoustics.toggle();
    setAudioOn(next);
  };

  const handleCopyEmail = async () => {
    acoustics.playClick();
    try {
      await navigator.clipboard.writeText(profile.correspondence.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      const input = document.createElement("input");
      input.value = profile.correspondence.email;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && lightboxItem) {
        acoustics.playClick();
        setLightboxItem(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxItem]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;

    // 1. Lenis Smooth Scroll synced directly to GSAP ticker + silk rotary scroll detents
    const lenis = new Lenis({
      lerp: 0.08,
      smoothWheel: true,
    });

    let lastDetentScroll = 0;
    let scrollVelocity = 0;
    let smoothedSkew = 0;

    lenis.on("scroll", ({ scroll, velocity }) => {
      ScrollTrigger.update();
      scrollVelocity = velocity;

      // Refined rotary scroll detent every 240px of travel
      if (Math.abs(scroll - lastDetentScroll) >= 240) {
        lastDetentScroll = scroll;
        acoustics.playScrollTick(velocity);
      }
    });

    // Dual opposing velocity-reactive kinetic ribbons in Chapter 03
    let marqueeTopX = 0;
    let marqueeBotX = 0;

    const tick = (time) => {
      lenis.raf(time * 1000);

      if (!prefersReducedMotion) {
        scrollVelocity *= 0.92;
        const clampedVel = Math.min(Math.max(scrollVelocity * 0.16, -6), 6);
        smoothedSkew += (clampedVel * 1.15 - smoothedSkew) * 0.12;

        if (marqueeTopRef.current) {
          const el = marqueeTopRef.current;
          const half = el.scrollWidth / 2;
          if (half > 0) {
            marqueeTopX -= 0.78 + Math.abs(clampedVel) * 0.62;
            if (marqueeTopX <= -half) marqueeTopX += half;
            if (marqueeTopX > 0) marqueeTopX -= half;
            el.style.transform = `translate3d(${marqueeTopX}px, 0, 0) skewX(${(-smoothedSkew * 0.9).toFixed(2)}deg)`;
          }
        }

        if (marqueeBottomRef.current) {
          const el = marqueeBottomRef.current;
          const half = el.scrollWidth / 2;
          if (half > 0) {
            marqueeBotX += 0.62 + Math.abs(clampedVel) * 0.52;
            if (marqueeBotX >= 0) marqueeBotX -= half;
            if (marqueeBotX < -half) marqueeBotX += half;
            el.style.transform = `translate3d(${marqueeBotX}px, 0, 0) skewX(${(smoothedSkew * 0.9).toFixed(2)}deg)`;
          }
        }
      }
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // 2. Desktop precision reticle cursor + hero 3D mouse depth parallax (UNCHANGED)
    let removePointerListeners = () => {};
    if (!prefersReducedMotion && isFinePointer) {
      const ring = cursorRingRef.current;
      const dot = cursorDotRef.current;
      const xRing = ring
        ? gsap.quickTo(ring, "x", { duration: 0.24, ease: "power3.out" })
        : null;
      const yRing = ring
        ? gsap.quickTo(ring, "y", { duration: 0.24, ease: "power3.out" })
        : null;
      const xDot = dot
        ? gsap.quickTo(dot, "x", { duration: 0.08, ease: "power2.out" })
        : null;
      const yDot = dot
        ? gsap.quickTo(dot, "y", { duration: 0.08, ease: "power2.out" })
        : null;

      const heroStage = rootRef.current?.querySelector(".hero-portrait-parallax");
      const heroCopy = rootRef.current?.querySelector(".hero-copy-parallax");
      const xStage = heroStage
        ? gsap.quickTo(heroStage, "x", { duration: 0.9, ease: "power3.out" })
        : null;
      const yStage = heroStage
        ? gsap.quickTo(heroStage, "y", { duration: 0.9, ease: "power3.out" })
        : null;
      const xCopy = heroCopy
        ? gsap.quickTo(heroCopy, "x", { duration: 0.9, ease: "power3.out" })
        : null;
      const yCopy = heroCopy
        ? gsap.quickTo(heroCopy, "y", { duration: 0.9, ease: "power3.out" })
        : null;

      const onMove = (e) => {
        if (ring && dot) {
          ring.style.opacity = "1";
          dot.style.opacity = "1";
          xRing?.(e.clientX);
          yRing?.(e.clientY);
          xDot?.(e.clientX);
          yDot?.(e.clientY);
        }
        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        xStage?.(nx * -14);
        yStage?.(ny * -9);
        xCopy?.(nx * 7);
        yCopy?.(ny * 4);
      };

      const onOver = (e) => {
        if (!ring) return;
        const interactive = e.target?.closest("a, button, [role='button']");
        gsap.to(ring, {
          scale: interactive ? 1.65 : 1,
          borderColor: interactive
            ? "rgba(220, 38, 38, 0.75)"
            : "rgba(245, 245, 247, 0.28)",
          duration: 0.25,
          ease: "power2.out",
        });
      };

      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerover", onOver, { passive: true });
      removePointerListeners = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerover", onOver);
      };
    }

    // 3. Complete Cinema GSAP Choreography
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      // Top 1px crimson reading-progress hairline
      if (progressBarRef.current) {
        gsap.to(progressBarRef.current, {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: rootRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
          },
        });
      }

      if (prefersReducedMotion) {
        gsap.set(
          [".shutter-top", ".shutter-bottom", ".shutter-flash"],
          { display: "none" }
        );
        gsap.set([".manifesto-word", ".bio-word"], { color: "#F5F5F7", y: 0 });
        gsap.set(
          [
            ".manifesto-underline",
            ".hero-crimson-rule",
            ".chapter-rule",
            ".finale-underline",
            ".edu-meter",
          ],
          { scaleX: 1, scaleY: 1 }
        );
        return;
      }

      // ================================================================
      // CHAPTER 01 — MULTI-STAGE CINEMA APERTURE ENTRANCE (100% UNCHANGED)
      // ================================================================
      const introTl = gsap.timeline({
        defaults: { ease: "expo.out" },
      });

      introTl
        .fromTo(
          ".shutter-flash",
          { scaleX: 0, opacity: 1 },
          { scaleX: 1, opacity: 1, duration: 0.45, ease: "power4.inOut" },
          0
        )
        .to(
          ".shutter-flash",
          { opacity: 0, duration: 0.35, ease: "power2.out" },
          0.42
        )
        .to(
          ".shutter-top",
          { yPercent: -102, duration: 1.05, ease: "expo.inOut" },
          0.26
        )
        .to(
          ".shutter-bottom",
          { yPercent: 102, duration: 1.05, ease: "expo.inOut" },
          0.26
        )
        .set([".shutter-top", ".shutter-bottom", ".shutter-flash"], {
          display: "none",
        })
        .fromTo(
          ".hero-portrait-aperture",
          {
            clipPath: "inset(14% 0% 14% 26%)",
            opacity: 0,
          },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            opacity: 1,
            duration: 1.55,
            ease: "expo.out",
          },
          0.32
        )
        .fromTo(
          ".hero-portrait-img",
          {
            scale: 1.16,
            filter: "brightness(0.18) contrast(1.28)",
          },
          {
            scale: 1,
            filter: "brightness(1.04) contrast(1.06)",
            duration: 1.75,
            ease: "expo.out",
          },
          0.32
        )
        .fromTo(
          ".hero-eyebrow",
          { clipPath: "inset(0 100% 0 0)", opacity: 0, x: -12 },
          {
            clipPath: "inset(0 0% 0 0)",
            opacity: 1,
            x: 0,
            duration: 0.9,
            ease: "power4.out",
          },
          0.62
        )
        .fromTo(
          ".hero-char",
          {
            yPercent: 120,
            rotateX: -45,
            opacity: 0,
            transformOrigin: "50% 100%",
          },
          {
            yPercent: 0,
            rotateX: 0,
            opacity: 1,
            duration: 1.05,
            stagger: 0.024,
            ease: "power4.out",
          },
          0.72
        )
        .fromTo(
          ".hero-crimson-rule",
          { scaleX: 0 },
          { scaleX: 1, duration: 0.85, ease: "expo.out" },
          1.08
        )
        .fromTo(
          ".hero-fade",
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.9,
            stagger: 0.1,
            ease: "power4.out",
          },
          1.12
        )
        .fromTo(
          ".hero-scroll-cue",
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" },
          1.45
        );

      gsap.to(".hero-portrait-breathe", {
        scale: 1.032,
        duration: 9,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        delay: 2.0,
      });

      const heroHandoff = gsap.timeline({
        scrollTrigger: {
          trigger: ".chapter-hero",
          start: "top top",
          end: "bottom top",
          scrub: 1.0,
        },
      });

      heroHandoff
        .to(
          ".hero-portrait-handoff",
          {
            scale: 0.92,
            yPercent: -8,
            opacity: 0,
            ease: "none",
          },
          0
        )
        .to(
          ".hero-text-handoff",
          {
            yPercent: -22,
            opacity: 0,
            ease: "none",
          },
          0
        )
        .to(
          ".hero-scroll-cue",
          {
            opacity: 0,
            y: -14,
            ease: "none",
          },
          0
        );

      // ================================================================
      // CHAPTER 02 — THE MANIFESTO (10/10 PINNED THEATRICAL APERTURE STAGE)
      // ================================================================
      let lastWordBucket = -1;
      const manifestoTl = gsap.timeline({
        scrollTrigger: {
          trigger: ".chapter-manifesto",
          start: "top top",
          end: "+=195%",
          pin: true,
          scrub: 1.0,
          anticipatePin: 1,
          onUpdate: (self) => {
            if (self.progress > 0.06 && self.progress < 0.78) {
              const bucket = Math.floor(self.progress * 11);
              if (bucket !== lastWordBucket) {
                lastWordBucket = bucket;
                acoustics.playWordIlluminate((self.progress - 0.06) / 0.72);
              }
            }
          },
        },
      });

      manifestoTl
        .fromTo(
          ".manifesto-ring",
          { scale: 0.68, rotate: -32, opacity: 0 },
          { scale: 1.08, rotate: 42, opacity: 0.45, duration: 0.85, ease: "none" },
          0
        )
        .fromTo(
          ".manifesto-halo",
          { scale: 0.6, opacity: 0 },
          { scale: 1.15, opacity: 1, duration: 0.82, ease: "none" },
          0
        )
        .fromTo(
          ".manifesto-watermark",
          { xPercent: -10, opacity: 0 },
          { xPercent: 10, opacity: 1, duration: 0.9, ease: "none" },
          0
        )
        .fromTo(
          ".manifesto-bracket",
          { scale: 0.75, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.25, ease: "power2.out" },
          0.02
        )
        .fromTo(
          ".manifesto-rule",
          { scaleX: 0 },
          { scaleX: 1, duration: 0.35, ease: "power2.out" },
          0.04
        )
        .fromTo(
          ".manifesto-word",
          { color: "#222226", y: 16, scale: 0.96 },
          {
            color: "#F5F5F7",
            y: 0,
            scale: 1,
            stagger: 0.038,
            duration: 0.48,
            ease: "none",
          },
          0.06
        )
        .fromTo(
          ".manifesto-underline",
          { scaleX: 0 },
          { scaleX: 1, duration: 0.2, ease: "power3.out" },
          0.62
        )
        .fromTo(
          ".manifesto-sub",
          { opacity: 0, y: 26, clipPath: "inset(0 0 28% 0)" },
          {
            opacity: 1,
            y: 0,
            clipPath: "inset(0 0 0% 0)",
            stagger: 0.1,
            duration: 0.28,
            ease: "power3.out",
          },
          0.56
        )
        // Cinema scene-out dissolve at end of pin directly into Chapter 03
        .to(
          ".manifesto-stage-inner",
          {
            scale: 1.045,
            opacity: 0,
            y: -24,
            duration: 0.18,
            ease: "power2.in",
          },
          0.86
        );

      // ================================================================
      // GLOBAL CHAPTER ACOUSTIC HANDOFFS, GHOST PARALLAX & RULE SWEEPS
      // ================================================================
      gsap.utils.toArray(".chapter-trigger").forEach((section) => {
        ScrollTrigger.create({
          trigger: section,
          start: "top 68%",
          onEnter: () => acoustics.playChapterTransition(),
          onEnterBack: () => acoustics.playChapterTransition(),
        });
      });

      gsap.utils.toArray(".chapter-rule").forEach((rule) => {
        gsap.fromTo(
          rule,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 1.25,
            ease: "expo.out",
            scrollTrigger: {
              trigger: rule,
              start: "top 88%",
              toggleActions: "play none none reverse",
            },
          }
        );
      });

      gsap.utils.toArray(".ghost-numeral").forEach((el) => {
        gsap.fromTo(
          el,
          { xPercent: -12, opacity: 0.25 },
          {
            xPercent: 12,
            opacity: 0.9,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top bottom",
              end: "bottom top",
              scrub: 1.1,
            },
          }
        );
      });

      // ================================================================
      // CHAPTER 03 — PROVENANCE & ACADEMIC FOUNDATION
      // ================================================================
      gsap.fromTo(
        ".edu-card",
        {
          clipPath: "inset(0 0 100% 0)",
          y: 48,
          rotateY: -6,
          opacity: 0,
          transformPerspective: 1100,
        },
        {
          clipPath: "inset(0 0 0% 0)",
          y: 0,
          rotateY: 0,
          opacity: 1,
          duration: 1.15,
          ease: "expo.out",
          scrollTrigger: {
            trigger: ".edu-card",
            start: "top 85%",
            toggleActions: "play none none reverse",
          },
        }
      );

      // Live vertical crimson progress rail synced to reading through the biography
      gsap.fromTo(
        ".edu-meter",
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: {
            trigger: ".bio-column",
            start: "top 68%",
            end: "bottom 55%",
            scrub: 0.6,
          },
        }
      );

      // Word-by-word scrubbed cinema illumination across each verified biography paragraph
      gsap.utils.toArray(".bio-block").forEach((block) => {
        const words = block.querySelectorAll(".bio-word");
        const idxEl = block.querySelector(".bio-index");
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: block,
            start: "top 85%",
            end: "bottom 52%",
            scrub: 0.85,
          },
        });
        if (idxEl) {
          tl.fromTo(
            idxEl,
            { color: "#27272A", y: 12 },
            { color: "#DC2626", y: 0, duration: 0.25, ease: "none" },
            0
          );
        }
        if (words.length) {
          tl.fromTo(
            words,
            { color: "#2D2D32", y: 6 },
            {
              color: "#F5F5F7",
              y: 0,
              stagger: 0.025,
              duration: 0.6,
              ease: "none",
            },
            0.02
          );
        }
      });

      // ================================================================
      // CHAPTER 04 — HONOURS & THE CREDENTIAL ARCHIVE (CINEMA VAULT MONOLITH)
      // ================================================================
      const flagshipTl = gsap.timeline({
        scrollTrigger: {
          trigger: ".flagship-card",
          start: "top 90%",
          end: "top 30%",
          scrub: 0.95,
        },
      });

      flagshipTl
        .fromTo(
          ".flagship-card",
          {
            clipPath: "inset(5% 4% 5% 4% round 24px)",
            rotateX: 13,
            y: 72,
            scale: 0.9,
            opacity: 0.15,
            transformPerspective: 1200,
          },
          {
            clipPath: "inset(0% 0% 0% 0% round 16px)",
            rotateX: 0,
            y: 0,
            scale: 1,
            opacity: 1,
            ease: "none",
          },
          0
        )
        .fromTo(
          ".flagship-laser",
          { scaleX: 0 },
          { scaleX: 1, ease: "none" },
          0.12
        )
        .fromTo(
          ".flagship-sheen",
          { xPercent: -140 },
          { xPercent: 260, ease: "none" },
          0.08
        );

      gsap.fromTo(
        ".yip-watermark",
        { xPercent: 18 },
        {
          xPercent: -18,
          ease: "none",
          scrollTrigger: {
            trigger: ".flagship-card",
            start: "top bottom",
            end: "bottom top",
            scrub: 1.15,
          },
        }
      );

      gsap.fromTo(
        ".archive-card",
        { clipPath: "inset(0 0 24% 0)", y: 48, opacity: 0, scale: 0.96 },
        {
          clipPath: "inset(0 0 0% 0)",
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 1.05,
          stagger: 0.12,
          ease: "expo.out",
          scrollTrigger: {
            trigger: ".archive-grid",
            start: "top 85%",
            toggleActions: "play none none reverse",
          },
        }
      );

      // ================================================================
      // CHAPTER 05 — DOMAINS OF INQUIRY
      // DESKTOP: PINNED HORIZONTAL CINEMA GALLERY
      // MOBILE: SCRUBBED STACKING DEPTH DECK
      // ================================================================
      mm.add("(min-width: 1024px)", () => {
        const track = domainsTrackRef.current;
        if (!track) return;

        const getScrollDistance = () =>
          Math.max(0, track.scrollWidth - window.innerWidth + 140);

        let lastDomainBucket = 1;
        const cards = gsap.utils.toArray(".domain-panel");

        const horizTl = gsap.to(track, {
          x: () => -getScrollDistance(),
          ease: "none",
          scrollTrigger: {
            trigger: ".chapter-domains",
            start: "top top",
            end: () => `+=${getScrollDistance() + 320}`,
            pin: true,
            scrub: 1.0,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (domainsProgressRef.current) {
                domainsProgressRef.current.style.transform = `scaleX(${self.progress})`;
              }
              const active = Math.min(
                profile.domains.categories.length,
                Math.max(
                  1,
                  Math.round(
                    self.progress * (profile.domains.categories.length - 1)
                  ) + 1
                )
              );
              if (active !== lastDomainBucket) {
                lastDomainBucket = active;
                setActiveDomainIdx(active);
                acoustics.playScrollTick(1.4);
              }
              // Subtle velocity skew on panels during horizontal glide
              const velSkew = Math.min(Math.max(self.getVelocity() / -900, -3.5), 3.5);
              gsap.to(cards, {
                skewX: velSkew,
                duration: 0.35,
                ease: "power2.out",
                overwrite: "auto",
              });
            },
          },
        });

        // Inner ghost numeral horizontal depth parallax inside each domain panel
        gsap.utils.toArray(".domain-ghost-num").forEach((num) => {
          gsap.fromTo(
            num,
            { x: 40 },
            {
              x: -40,
              ease: "none",
              scrollTrigger: {
                trigger: num.closest(".domain-panel"),
                containerAnimation: horizTl,
                start: "left right",
                end: "right left",
                scrub: true,
              },
            }
          );
        });
      });

      mm.add("(max-width: 1023px)", () => {
        const panels = gsap.utils.toArray(".domain-panel");
        panels.forEach((panel, i) => {
          gsap.fromTo(
            panel,
            { y: 42, opacity: 0, scale: 0.96 },
            {
              y: 0,
              opacity: 1,
              scale: 1,
              duration: 0.85,
              ease: "power4.out",
              scrollTrigger: {
                trigger: panel,
                start: "top 88%",
                toggleActions: "play none none reverse",
              },
            }
          );
          if (i < panels.length - 1) {
            gsap.to(panel, {
              scale: 0.95,
              opacity: 0.65,
              ease: "none",
              scrollTrigger: {
                trigger: panels[i + 1],
                start: "top 72%",
                end: "top 24%",
                scrub: 0.8,
              },
            });
          }
        });
      });

      // ================================================================
      // CHAPTER 06 — AUTONOMOUS SYSTEMS & VENTURE IDEATION
      // ================================================================
      gsap.fromTo(
        ".telemetry-parallax",
        { backgroundPositionY: "0px" },
        {
          backgroundPositionY: "110px",
          ease: "none",
          scrollTrigger: {
            trigger: ".telemetry-parallax",
            start: "top bottom",
            end: "bottom top",
            scrub: 1.0,
          },
        }
      );

      gsap.utils.toArray(".autonomous-card").forEach((card, i) => {
        gsap.fromTo(
          card,
          {
            x: i % 2 === 0 ? -42 : 42,
            y: 44,
            clipPath: "inset(0 0 22% 0)",
            opacity: 0,
          },
          {
            x: 0,
            y: 0,
            clipPath: "inset(0 0 0% 0)",
            opacity: 1,
            duration: 1.05,
            ease: "expo.out",
            scrollTrigger: {
              trigger: card,
              start: "top 86%",
              toggleActions: "play none none reverse",
            },
          }
        );
      });

      // Counter-parallax on right column of Autonomous grid on Desktop
      mm.add("(min-width: 768px)", () => {
        gsap.fromTo(
          ".autonomous-col-offset",
          { y: 28 },
          {
            y: -28,
            ease: "none",
            scrollTrigger: {
              trigger: ".autonomous-grid",
              start: "top bottom",
              end: "bottom top",
              scrub: 1.1,
            },
          }
        );
      });

      // Part B — Venture & Ideation sequential hairline draw + row choreography
      gsap.utils.toArray(".venture-item").forEach((row) => {
        const line = row.querySelector(".venture-line");
        const num = row.querySelector(".venture-num");
        const body = row.querySelectorAll(".venture-body");

        const rowTl = gsap.timeline({
          scrollTrigger: {
            trigger: row,
            start: "top 85%",
            toggleActions: "play none none reverse",
          },
        });

        if (line) {
          rowTl.fromTo(
            line,
            { scaleX: 0 },
            { scaleX: 1, duration: 0.95, ease: "expo.out" },
            0
          );
        }
        if (num) {
          rowTl.fromTo(
            num,
            { x: -28, opacity: 0 },
            { x: 0, opacity: 1, duration: 0.85, ease: "power4.out" },
            0.08
          );
        }
        if (body.length) {
          rowTl.fromTo(
            body,
            { y: 26, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              stagger: 0.09,
              duration: 0.9,
              ease: "power4.out",
            },
            0.12
          );
        }
      });

      // ================================================================
      // CHAPTER 07 — DISCIPLINE, PURSUIT & CONVERGING CINEMA FINALE
      // ================================================================
      gsap.fromTo(
        ".chess-card",
        { x: -48, opacity: 0, clipPath: "inset(0 16% 0 0)" },
        {
          x: 0,
          opacity: 1,
          clipPath: "inset(0 0% 0 0)",
          duration: 1.1,
          ease: "expo.out",
          scrollTrigger: {
            trigger: ".featured-pursuit-grid",
            start: "top 84%",
            toggleActions: "play none none reverse",
          },
        }
      );

      gsap.fromTo(
        ".badminton-card",
        { x: 48, opacity: 0, clipPath: "inset(0 0 0 16%)" },
        {
          x: 0,
          opacity: 1,
          clipPath: "inset(0 0 0 0%)",
          duration: 1.1,
          ease: "expo.out",
          scrollTrigger: {
            trigger: ".featured-pursuit-grid",
            start: "top 84%",
            toggleActions: "play none none reverse",
          },
        }
      );

      gsap.fromTo(
        ".badminton-scroll-sweep",
        { xPercent: -130 },
        {
          xPercent: 540,
          duration: 1.35,
          ease: "power2.inOut",
          scrollTrigger: {
            trigger: ".badminton-card",
            start: "top 76%",
            toggleActions: "play none none reverse",
          },
        }
      );

      gsap.fromTo(
        ".trio-card",
        { y: 42, opacity: 0, scale: 0.95 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.92,
          stagger: 0.12,
          ease: "power4.out",
          scrollTrigger: {
            trigger: ".trio-grid",
            start: "top 85%",
            toggleActions: "play none none reverse",
          },
        }
      );

      // Opposing horizontal kinetic convergence on giant LET'S BUILD / WHAT'S NEXT. finale
      const finaleTl = gsap.timeline({
        scrollTrigger: {
          trigger: ".finale-block",
          start: "top 88%",
          end: "top 36%",
          scrub: 0.95,
        },
      });

      finaleTl
        .fromTo(
          ".finale-line-left",
          { xPercent: -10, yPercent: 105, opacity: 0 },
          { xPercent: 0, yPercent: 0, opacity: 1, ease: "none" },
          0
        )
        .fromTo(
          ".finale-line-right",
          { xPercent: 10, yPercent: 105, opacity: 0 },
          { xPercent: 0, yPercent: 0, opacity: 1, ease: "none" },
          0.1
        )
        .fromTo(
          ".finale-underline",
          { scaleX: 0 },
          { scaleX: 1, ease: "none" },
          0.56
        );

      gsap.fromTo(
        ".contact-card",
        { y: 40, opacity: 0, rotateX: 9, transformPerspective: 950 },
        {
          y: 0,
          opacity: 1,
          rotateX: 0,
          duration: 0.92,
          stagger: 0.1,
          ease: "power4.out",
          scrollTrigger: {
            trigger: ".contact-grid",
            start: "top 86%",
            toggleActions: "play none none reverse",
          },
        }
      );

      gsap.utils.toArray(".reveal-up").forEach((el) => {
        gsap.fromTo(
          el,
          { y: 28, opacity: 0, clipPath: "inset(0 0 22% 0)" },
          {
            y: 0,
            opacity: 1,
            clipPath: "inset(0 0 0% 0)",
            duration: 0.95,
            ease: "power4.out",
            scrollTrigger: {
              trigger: el,
              start: "top 86%",
              toggleActions: "play none none reverse",
            },
          }
        );
      });
    }, rootRef);

    return () => {
      removePointerListeners();
      mm.revert();
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  const getLinkIcon = (id) => {
    const iconClass =
      "h-4 w-4 text-[#86868B] transition-colors group-hover:text-[#F5F5F7]";
    switch (id) {
      case "email":
        return <Mail className={iconClass} />;
      case "linkedin":
        return (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={iconClass}
            aria-hidden="true"
          >
            <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
            <rect width="4" height="12" x="2" y="9" />
            <circle cx="4" cy="4" r="2" />
          </svg>
        );
      case "github":
        return (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={iconClass}
            aria-hidden="true"
          >
            <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
            <path d="M9 18c-4.51 2-5-2-7-2" />
          </svg>
        );
      case "instagram":
        return (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={iconClass}
            aria-hidden="true"
          >
            <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
          </svg>
        );
      default:
        return null;
    }
  };

  const formattedDomainIdx = String(activeDomainIdx).padStart(2, "0");
  const totalDomains = String(profile.domains.categories.length).padStart(2, "0");

  return (
    <div ref={rootRef} className="relative min-h-screen bg-[#000000] text-[#F5F5F7]">
      {/* 3% subtle SVG film-grain overlay */}
      <div className="film-grain-overlay" aria-hidden="true" />

      {/* Precision Desktop Reticle Cursor (Desktop pointer:fine only) */}
      <div
        ref={cursorRingRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[95] hidden h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#F5F5F7]/28 opacity-0 transition-opacity duration-300 lg:block"
      />
      <div
        ref={cursorDotRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[96] hidden h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F5F5F7] opacity-0 transition-opacity duration-300 lg:block"
      />

      {/* Top viewport edge: 1px crimson reading-progress hairline */}
      <div
        ref={progressBarRef}
        aria-hidden="true"
        className="fixed top-0 right-0 left-0 z-50 h-[1px] origin-left scale-x-0 bg-[#DC2626]/75"
      />

      {/* Minimalist Fixed HUD Only */}
      <header className="pointer-events-none fixed top-0 right-0 left-0 z-40 flex items-center justify-between bg-gradient-to-b from-black/95 via-black/65 to-transparent px-5 pt-5 pb-8 sm:px-10 lg:px-14">
        <span className="font-mono-tech select-none text-[11px] tracking-[0.28em] text-[#86868B]">
          {profile.monogram}
        </span>

        <button
          type="button"
          onClick={handleToggleAudio}
          onMouseEnter={() => acoustics.playHover(0.35)}
          aria-label={audioOn ? "Mute ambient micro-acoustics" : "Enable ambient micro-acoustics"}
          className="pointer-events-auto inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-white/[0.1] bg-[#0A0A0A]/85 px-3.5 py-1.5 font-mono-tech text-[10px] tracking-[0.22em] text-[#86868B] backdrop-blur-md transition-all duration-300 hover:border-white/[0.22] hover:text-[#F5F5F7]"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${
              audioOn
                ? "bg-[#DC2626] shadow-[0_0_10px_rgba(220,38,38,0.95)]"
                : "bg-[#2A2A2D]"
            }`}
          />
          <span>{audioOn ? "AUDIO // ON" : "AUDIO // OFF"}</span>
          {audioOn && (
            <span className="inline-flex h-2.5 items-end gap-[2px]" aria-hidden="true">
              <span className="eq-bar-1 h-full w-[1.5px] origin-bottom bg-[#DC2626]/90" />
              <span className="eq-bar-2 h-full w-[1.5px] origin-bottom bg-[#F5F5F7]/85" />
              <span className="eq-bar-3 h-full w-[1.5px] origin-bottom bg-[#DC2626]/90" />
            </span>
          )}
        </button>
      </header>

      <main>
        {/* ================================================================
            CHAPTER 01 — OPENING HERO (100% UNCHANGED PER USER DIRECTION)
            ================================================================ */}
        <section className="chapter-hero relative flex min-h-[100svh] w-full items-center overflow-hidden bg-[#000000]">
          {/* Dual Cinema Aperture Shutter Blades + Crimson Center Flash */}
          <div
            className="shutter-top pointer-events-none fixed top-0 right-0 left-0 z-[70] h-1/2 bg-[#000000]"
            aria-hidden="true"
          />
          <div
            className="shutter-bottom pointer-events-none fixed right-0 bottom-0 left-0 z-[70] h-1/2 bg-[#000000]"
            aria-hidden="true"
          />
          <div
            className="shutter-flash pointer-events-none fixed top-1/2 right-0 left-0 z-[71] h-[1px] origin-center -translate-y-1/2 bg-[#DC2626]/85"
            aria-hidden="true"
          />

          {/* FULL-BLEED CINEMA PORTRAIT PLANE — SIDE-BY-SIDE ON BOTH DESKTOP & MOBILE */}
          <div className="hero-portrait-handoff pointer-events-none absolute inset-0 z-10 overflow-hidden">
            <div className="hero-portrait-parallax absolute inset-y-0 right-0 flex w-[60%] items-center justify-end sm:w-[68%] lg:inset-0 lg:w-full">
              <div className="hero-portrait-aperture portrait-cinema-dissolve relative h-[54svh] w-full sm:h-[78svh] lg:h-full">
                <div className="hero-portrait-breathe h-full w-full will-change-transform">
                  <img
                    src={profile.hero.portraitSrc}
                    alt={profile.hero.portraitAlt}
                    className="hero-portrait-img h-full w-full object-cover object-[72%_20%] select-none sm:object-[71%_20%] lg:object-[72%_20%]"
                    draggable="false"
                  />
                </div>
              </div>
            </div>

            {/* Smooth left-side editorial shadow scrim so typography stays razor-sharp while Sidharth stays luminous */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#000000] via-[#000000]/75 via-42% to-transparent lg:via-[#000000]/55 lg:via-44%"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#000000] via-[#000000]/65 to-transparent"
            />
          </div>

          {/* LEFT TYPOGRAPHY PLANE — ALWAYS SIDE-BY-SIDE WITH SIDHARTH'S GAZE */}
          <div className="hero-text-handoff relative z-20 mx-auto w-full max-w-[1380px] px-5 sm:px-10 lg:px-14">
            <div className="hero-copy-parallax perspective-1200 w-[56%] max-w-[235px] sm:w-[56%] sm:max-w-[440px] lg:w-[58%] lg:max-w-none">
              <p className="hero-eyebrow font-mono-tech whitespace-nowrap text-[8px] tracking-[0.14em] text-[#9A9AA0] sm:text-[10.5px] sm:tracking-[0.26em] lg:text-[11px]">
                {profile.hero.eyebrow}
              </p>

              {/* Desktop: Single straight horizontal line with per-character 3D masked reveal */}
              <h1
                className="font-display mt-5 hidden whitespace-nowrap font-bold tracking-[-0.03em] text-[#F5F5F7] [text-shadow:0_4px_24px_rgba(0,0,0,0.85)] lg:block"
                style={{ fontSize: "clamp(2.35rem, 4.15vw, 4.55rem)", lineHeight: 1.02 }}
              >
                <KineticChars text={profile.hero.fullName} />
              </h1>

              {/* Mobile / Tablet: Crisp side-by-side editorial lockup directly facing his gaze */}
              <h1 className="font-display mt-3 text-[clamp(1.6rem,7vw,3rem)] font-bold leading-[0.98] tracking-[-0.03em] text-[#F5F5F7] [text-shadow:0_2px_18px_rgba(0,0,0,0.85)] lg:hidden">
                <span className="block whitespace-nowrap">
                  <KineticChars text={profile.hero.firstName} />
                </span>
                <span className="block whitespace-nowrap">
                  <KineticChars text={profile.hero.lastName} />
                </span>
              </h1>

              {/* Restrained Crimson Architectural Accent Hairline */}
              <div
                aria-hidden="true"
                className="hero-crimson-rule mt-4 h-[1.5px] w-10 origin-left bg-[#DC2626]/85 sm:mt-5 sm:w-14 lg:mt-6 lg:w-16"
              />

              <p className="hero-fade mt-4 text-[11px] leading-snug font-normal text-[#F5F5F7]/80 [text-shadow:0_2px_16px_rgba(0,0,0,0.92)] sm:mt-5 sm:text-sm lg:mt-6 lg:text-[17px] lg:text-[#C8C8CE]">
                {profile.hero.headline}
              </p>

              <p className="hero-fade font-mono-tech mt-4 text-[9px] tracking-[0.2em] text-[#F5F5F7]/92 [text-shadow:0_2px_14px_rgba(0,0,0,0.92)] sm:mt-5 sm:text-[11px] sm:tracking-[0.26em] lg:mt-6 lg:text-xs">
                {profile.hero.tagline}
              </p>
            </div>
          </div>

          {/* Pure non-interactive cinema scroll cue hairline */}
          <div
            aria-hidden="true"
            className="hero-scroll-cue pointer-events-none absolute bottom-7 left-5 z-20 flex items-center gap-3 sm:left-10 lg:left-14"
          >
            <div className="relative h-9 w-[1px] overflow-hidden bg-white/[0.12]">
              <div className="animate-scroll-cue absolute inset-x-0 top-0 h-1/2 bg-[#DC2626]" />
            </div>
            <span className="font-mono-tech text-[9px] tracking-[0.28em] text-[#86868B]">
              SCROLL
            </span>
          </div>
        </section>

        {/* ================================================================
            CHAPTER 02 — THE MANIFESTO (10/10 PINNED THEATRICAL APERTURE STAGE)
            ================================================================ */}
        <section className="chapter-manifesto chapter-trigger relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#000000] px-6 py-24 sm:px-10 lg:px-14">
          {/* Scrubbed Rotating Architectural Aperture Ring */}
          <svg
            aria-hidden="true"
            viewBox="0 0 600 600"
            className="manifesto-ring pointer-events-none absolute h-[380px] w-[380px] sm:h-[540px] sm:w-[540px] lg:h-[680px] lg:w-[680px]"
          >
            <circle
              cx="300"
              cy="300"
              r="286"
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="1"
              strokeDasharray="4 10"
            />
            <circle
              cx="300"
              cy="300"
              r="224"
              fill="none"
              stroke="rgba(255,255,255,0.035)"
              strokeWidth="1"
            />
            <line
              x1="300"
              y1="4"
              x2="300"
              y2="24"
              stroke="rgba(220,38,38,0.55)"
              strokeWidth="1.2"
            />
            <line
              x1="300"
              y1="576"
              x2="300"
              y2="596"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1"
            />
          </svg>

          {/* Expanding Radial Studio Glow */}
          <div
            aria-hidden="true"
            className="manifesto-halo pointer-events-none absolute h-[580px] w-[580px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.05)_0%,rgba(220,38,38,0.025)_42%,transparent_72%)]"
          />

          {/* Counter-Parallax Ghost Background Watermark */}
          <div
            aria-hidden="true"
            className="manifesto-watermark font-display text-stroke-ghost pointer-events-none absolute text-[clamp(4.5rem,13vw,13rem)] font-extrabold whitespace-nowrap tracking-[-0.04em] select-none"
          >
            BUILD WHAT&apos;S NEXT
          </div>

          <div className="manifesto-stage-inner relative z-10 mx-auto max-w-4xl px-2 py-12 text-center sm:px-8">
            {/* Architectural Corner Framing Brackets */}
            <span
              aria-hidden="true"
              className="manifesto-bracket pointer-events-none absolute top-0 left-0 h-4 w-4 border-t border-l border-white/20"
            />
            <span
              aria-hidden="true"
              className="manifesto-bracket pointer-events-none absolute top-0 right-0 h-4 w-4 border-t border-r border-white/20"
            />
            <span
              aria-hidden="true"
              className="manifesto-bracket pointer-events-none absolute bottom-0 left-0 h-4 w-4 border-b border-l border-white/20"
            />
            <span
              aria-hidden="true"
              className="manifesto-bracket pointer-events-none absolute right-0 bottom-0 h-4 w-4 border-r border-b border-white/20"
            />

            <div className="mx-auto mb-10 flex max-w-xs items-center justify-center gap-4">
              <div className="manifesto-rule h-[1px] flex-1 origin-right bg-white/[0.16]" />
              <span className="font-mono-tech text-[9px] tracking-[0.32em] text-[#86868B]">
                MANIFESTO
              </span>
              <div className="manifesto-rule h-[1px] flex-1 origin-left bg-white/[0.16]" />
            </div>

            <blockquote className="font-display text-[clamp(1.7rem,3.75vw,3.55rem)] font-semibold leading-[1.24] tracking-[-0.02em]">
              <span className="manifesto-word inline-block text-[#222226]">“</span>
              {manifestoLeadWords.map((word, idx) => (
                <span key={`${word}-${idx}`} className="inline-block">
                  <span className="manifesto-word inline-block will-change-transform text-[#222226]">
                    {word}
                  </span>
                  {"\u00A0"}
                </span>
              ))}
              <span className="relative inline-block pb-1.5 whitespace-nowrap">
                <span className="manifesto-word inline-block will-change-transform text-[#222226]">
                  {manifestoEndPhrase}”
                </span>
                <span
                  aria-hidden="true"
                  className="manifesto-underline absolute right-0 bottom-0 left-0 h-[2.5px] origin-left scale-x-0 bg-[#DC2626] shadow-[0_0_16px_rgba(220,38,38,0.8)]"
                />
              </span>
            </blockquote>

            <p className="manifesto-sub font-mono-tech mt-9 text-[11px] tracking-[0.3em] text-[#F5F5F7]/75">
              {profile.manifesto.attribution}
            </p>

            <p className="manifesto-sub mx-auto mt-10 max-w-2xl text-sm leading-relaxed text-[#86868B] sm:text-base">
              {profile.manifesto.subtext}
            </p>
          </div>
        </section>

        {/* ================================================================
            CHAPTER 03 — PROVENANCE & ACADEMIC FOUNDATION
            ================================================================ */}
        <section className="chapter-trigger relative overflow-hidden bg-[#000000] px-6 pt-32 pb-20 sm:px-10 lg:px-14 lg:pt-40">
          <div className="chapter-rule absolute top-0 right-0 left-0 h-[1px] origin-left bg-white/[0.08]" />

          {/* Monumental Scrubbed Ghost Chapter Numeral */}
          <div
            aria-hidden="true"
            className="ghost-numeral font-display text-stroke-ghost pointer-events-none absolute top-14 right-6 text-[9rem] font-extrabold leading-none select-none sm:right-14 sm:text-[14rem] lg:text-[19rem]"
          >
            01
          </div>

          <div className="relative z-10 mx-auto max-w-[1360px]">
            <p className="reveal-up font-mono-tech text-[11px] tracking-[0.28em] text-[#86868B]">
              {profile.academic.eyebrow}
            </p>

            <div className="mt-14 grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-16">
              {/* Left Sticky Architectural Monolith with Live Vertical Crimson Reading Rail */}
              <div className="lg:col-span-5">
                <div className="lg:sticky lg:top-28">
                  <SpotlightCard className="edu-card overflow-hidden p-8 sm:p-10">
                    {/* Live Scroll-Synced Vertical Crimson Progress Rail */}
                    <div
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 left-0 w-[2px] bg-white/[0.05]"
                    >
                      <div className="edu-meter h-full w-full origin-top scale-y-0 bg-[#DC2626]" />
                    </div>

                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-3.5 right-3.5 h-2.5 w-2.5 border-t border-r border-white/20"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-3.5 bottom-3.5 h-2.5 w-2.5 border-r border-b border-white/20"
                    />

                    <div className="font-mono-tech text-[10px] tracking-[0.26em] text-[#86868B]">
                      INSTITUTIONAL RECORD
                    </div>
                    <h2 className="font-display mt-5 text-3xl font-bold tracking-[-0.025em] text-[#F5F5F7] sm:text-4xl">
                      {profile.academic.institution}
                    </h2>
                    <div className="mt-7 space-y-3 border-t border-white/[0.08] pt-6">
                      <p className="text-sm font-medium text-[#F5F5F7] sm:text-base">
                        {profile.academic.degree}
                      </p>
                      <p className="font-mono-tech text-xs tracking-[0.16em] text-[#86868B]">
                        {profile.academic.year}
                      </p>
                    </div>
                  </SpotlightCard>
                </div>
              </div>

              {/* Right — Word-by-Word Scrubbed Editorial Reading Stage */}
              <div className="bio-column space-y-12 lg:col-span-7">
                {profile.academic.biography.map((paragraph, idx) => (
                  <div
                    key={idx}
                    className="bio-block grid grid-cols-1 gap-3 sm:grid-cols-12 sm:gap-6"
                  >
                    <span className="bio-index font-mono-tech pt-2 text-[11px] tracking-[0.24em] text-[#27272A] sm:col-span-2">
                      0{idx + 1} //
                    </span>
                    <p className="text-xl leading-[1.68] font-light sm:col-span-10 sm:text-2xl lg:text-[26px]">
                      {paragraph.split(" ").map((word, wIdx, arr) => (
                        <span key={`${idx}-${wIdx}`}>
                          <span className="bio-word inline-block will-change-transform text-[#2D2D32]">
                            {word}
                          </span>
                          {wIdx < arr.length - 1 ? " " : ""}
                        </span>
                      ))}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom of Chapter: Dual Opposing Velocity-Skewed Kinetic Ribbons */}
          <div className="relative mt-28 space-y-3 overflow-hidden py-8">
            <div className="chapter-rule absolute top-0 right-0 left-0 h-[1px] origin-left bg-white/[0.08]" />
            <div className="chapter-rule absolute right-0 bottom-0 left-0 h-[1px] origin-right bg-white/[0.08]" />

            {/* Top Ribbon: Architectural Syne Display gliding LEFT */}
            <div
              ref={marqueeTopRef}
              className="flex w-max items-center will-change-transform"
            >
              {[...profile.academic.interests, ...profile.academic.interests].map(
                (item, index) => (
                  <span
                    key={`top-${item}-${index}`}
                    className="font-display inline-flex items-center text-lg font-semibold tracking-[0.04em] whitespace-nowrap text-[#F5F5F7]/85 uppercase sm:text-2xl"
                  >
                    <span>{item}</span>
                    <span className="mx-7 text-[#DC2626]">·</span>
                  </span>
                )
              )}
            </div>

            {/* Bottom Ribbon: Technical Mono gliding RIGHT */}
            <div
              ref={marqueeBottomRef}
              className="flex w-max items-center will-change-transform"
            >
              {[
                ...profile.academic.interests.slice().reverse(),
                ...profile.academic.interests.slice().reverse(),
              ].map((item, index) => (
                <span
                  key={`bot-${item}-${index}`}
                  className="font-mono-tech inline-flex items-center text-[11px] tracking-[0.26em] whitespace-nowrap text-[#86868B] uppercase"
                >
                  <span>{item}</span>
                  <span className="mx-6 text-white/20">/</span>
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            CHAPTER 04 — HONOURS & THE CREDENTIAL ARCHIVE (CINEMA VAULT)
            ================================================================ */}
        <section className="chapter-trigger relative overflow-hidden px-6 py-32 sm:px-10 lg:px-14 lg:py-40">
          <div
            aria-hidden="true"
            className="ghost-numeral font-display text-stroke-ghost pointer-events-none absolute top-14 right-6 text-[9rem] font-extrabold leading-none select-none sm:right-14 sm:text-[14rem] lg:text-[19rem]"
          >
            02
          </div>

          <div className="relative z-10 mx-auto max-w-[1360px]">
            <p className="reveal-up font-mono-tech text-[11px] tracking-[0.28em] text-[#86868B]">
              {profile.honours.eyebrow}
            </p>

            {/* Flagship Distinction Centerpiece — Theatrical Aperture Vault Monolith */}
            <div className="flagship-card relative mt-14 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0A0A0A] p-8 will-change-transform sm:p-14 lg:p-20">
              {/* Scrubbed 1px Crimson Laser Top Hairline */}
              <div
                aria-hidden="true"
                className="flagship-laser absolute top-0 right-0 left-0 h-[1.5px] origin-left bg-[#DC2626]"
              />

              {/* Scrubbed Diagonal Specular Cinema Sheen */}
              <div
                aria-hidden="true"
                className="flagship-sheen pointer-events-none absolute -top-1/2 left-0 h-[220%] w-40 rotate-[24deg] bg-gradient-to-r from-transparent via-white/[0.045] to-transparent"
              />

              {/* Scrubbed Horizontal-Parallax Oversized YIP 6.0 Watermark */}
              <div
                aria-hidden="true"
                className="yip-watermark font-display pointer-events-none absolute -right-4 -bottom-10 text-[7rem] font-extrabold leading-none tracking-[-0.04em] text-white/[0.035] will-change-transform select-none sm:text-[11.5rem] lg:text-[16rem]"
              >
                {profile.honours.flagship.watermark}
              </div>

              <div className="relative z-10 max-w-3xl">
                <div className="inline-flex items-center gap-2.5 rounded-full border border-white/[0.1] bg-[#111111] px-4 py-1.5">
                  <span className="relative flex h-2 w-2 items-center justify-center">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#DC2626] opacity-75" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                  </span>
                  <span className="font-mono-tech text-[10px] tracking-[0.24em] text-[#F5F5F7]">
                    {profile.honours.flagship.badge}
                  </span>
                </div>

                <h2 className="font-display mt-8 text-3xl font-bold tracking-[-0.025em] text-[#F5F5F7] sm:text-5xl lg:text-6xl">
                  {profile.honours.flagship.title}
                </h2>

                <p className="mt-6 text-base leading-relaxed text-[#86868B] sm:text-lg lg:text-xl">
                  {profile.honours.flagship.description}
                </p>
              </div>
            </div>

            {/* The Credential Archive — Museum-Grade Exhibition Plate */}
            <div
              className={`archive-grid mt-10 grid grid-cols-1 gap-6 ${
                profile.honours.archive.length === 1
                  ? "md:grid-cols-1"
                  : "md:grid-cols-2 lg:grid-cols-3"
              }`}
            >
              {profile.honours.archive.map((item) => {
                const hasImage = Boolean(item.image);
                const isSingle = profile.honours.archive.length === 1;
                return (
                  <SpotlightCard
                    key={item.id}
                    className={`archive-card p-7 sm:p-10 ${
                      hasImage ? "cursor-pointer" : ""
                    }`}
                  >
                    <div
                      onClick={() => {
                        if (hasImage) {
                          acoustics.playClick();
                          setLightboxItem(item);
                        }
                      }}
                      role={hasImage ? "button" : undefined}
                      tabIndex={hasImage ? 0 : undefined}
                      onKeyDown={(e) => {
                        if (hasImage && (e.key === "Enter" || e.key === " ")) {
                          e.preventDefault();
                          acoustics.playClick();
                          setLightboxItem(item);
                        }
                      }}
                      className={`flex h-full flex-col justify-between gap-8 ${
                        isSingle ? "lg:flex-row lg:items-center lg:gap-12" : ""
                      }`}
                    >
                      {/* Image or Engraved Slow-Orbiting Monochrome Archival Seal */}
                      <div
                        className={`relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-xl border border-white/[0.07] bg-[#0E0E10] ${
                          isSingle ? "w-full lg:w-[390px] lg:shrink-0" : "w-full"
                        }`}
                      >
                        {hasImage ? (
                          <img
                            src={item.image}
                            alt={item.title}
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                          />
                        ) : (
                          <div className="relative flex flex-col items-center justify-center gap-3 px-6 text-center">
                            <div className="relative flex h-24 w-24 items-center justify-center">
                              <svg
                                viewBox="0 0 100 100"
                                className="animate-slow-orbit absolute inset-0 h-full w-full"
                                aria-hidden="true"
                              >
                                <circle
                                  cx="50"
                                  cy="50"
                                  r="46"
                                  fill="none"
                                  stroke="rgba(255,255,255,0.12)"
                                  strokeWidth="0.75"
                                  strokeDasharray="3 5"
                                />
                              </svg>
                              <svg
                                viewBox="0 0 100 100"
                                className="animate-slow-orbit-reverse absolute inset-2 h-[calc(100%-16px)] w-[calc(100%-16px)]"
                                aria-hidden="true"
                              >
                                <circle
                                  cx="50"
                                  cy="50"
                                  r="44"
                                  fill="none"
                                  stroke="rgba(220,38,38,0.28)"
                                  strokeWidth="0.75"
                                  strokeDasharray="16 28"
                                />
                              </svg>
                              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/[0.15] bg-[#0A0A0A]">
                                <Award className="h-5 w-5 text-[#F5F5F7]/85" />
                              </div>
                            </div>
                            <span className="font-mono-tech text-[10px] tracking-[0.26em] text-[#86868B]">
                              ARCHIVAL SEAL · VERIFIED
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="font-mono-tech text-[10px] tracking-[0.24em] text-[#86868B]">
                              {item.category}
                            </span>
                            <span className="font-mono-tech text-[10px] tracking-[0.2em] text-[#86868B]">
                              {item.year}
                            </span>
                          </div>

                          <h3 className="font-display mt-4 text-xl font-semibold tracking-[-0.015em] text-[#F5F5F7] sm:text-2xl lg:text-3xl">
                            {item.title}
                          </h3>
                          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#86868B] sm:text-base">
                            {item.summary}
                          </p>
                        </div>

                        <div className="mt-8 flex items-center justify-between border-t border-white/[0.07] pt-5">
                          <span className="font-mono-tech text-[10px] tracking-[0.18em] text-[#86868B]">
                            {item.issuer}
                          </span>
                          {hasImage && (
                            <span className="font-mono-tech inline-flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-[#F5F5F7]">
                              INSPECT <ArrowUpRight className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </SpotlightCard>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================================================================
            CHAPTER 05 — DOMAINS OF INQUIRY
            DESKTOP: PINNED HORIZONTAL CINEMA GALLERY
            MOBILE: SCRUBBED STACKING DEPTH DECK
            ================================================================ */}
        <section className="chapter-domains chapter-trigger relative overflow-hidden bg-[#000000] py-24 lg:flex lg:min-h-screen lg:flex-col lg:justify-center lg:pt-24 lg:pb-10">
          <div className="chapter-rule absolute top-0 right-0 left-0 h-[1px] origin-left bg-white/[0.08]" />

          {/* Header Bar & Live Horizontal Progress Readout */}
          <div className="mx-auto w-full max-w-[1380px] px-6 sm:px-10 lg:px-14">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p className="reveal-up font-mono-tech text-[11px] tracking-[0.28em] text-[#86868B]">
                  {profile.domains.eyebrow}
                </p>
                <p className="reveal-up mt-3 text-base leading-relaxed text-[#86868B] sm:text-lg">
                  {profile.domains.subtitle}
                </p>
              </div>

              {/* Desktop Active Domain Counter & Scrubbed Track */}
              <div className="hidden items-center gap-5 lg:flex">
                <span className="font-mono-tech text-xs tracking-[0.26em] text-[#F5F5F7]">
                  {formattedDomainIdx}
                  <span className="text-[#86868B]"> / {totalDomains}</span>
                </span>
                <div className="h-[1.5px] w-44 overflow-hidden bg-white/[0.1]">
                  <div
                    ref={domainsProgressRef}
                    className="h-full w-full origin-left scale-x-0 bg-[#DC2626]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Horizontal Gallery Track (Desktop) / Stacking Depth Deck (Mobile) */}
          <div className="mt-12 px-6 sm:px-10 lg:mt-14 lg:px-14">
            <div
              ref={domainsTrackRef}
              className="flex flex-col gap-6 will-change-transform lg:w-max lg:flex-row lg:gap-8"
            >
              {profile.domains.categories.map((cat) => (
                <div
                  key={cat.index}
                  className="domain-panel w-full will-change-transform lg:w-[490px] lg:shrink-0"
                >
                  <SpotlightCard className="relative h-full overflow-hidden p-8 sm:p-10 lg:min-h-[410px]">
                    {/* Inner Parallax Ghost Index Numeral */}
                    <div
                      aria-hidden="true"
                      className="domain-ghost-num font-display text-stroke-ghost pointer-events-none absolute -right-3 -bottom-8 text-[9.5rem] font-extrabold leading-none select-none"
                    >
                      {cat.index}
                    </div>

                    <div className="relative z-10 flex h-full flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono-tech text-[10px] tracking-[0.26em] text-[#86868B]">
                            DOMAIN // {cat.index}
                          </span>
                          <span className="h-1.5 w-1.5 rounded-full bg-white/20 transition-colors duration-300 group-hover:bg-[#DC2626]" />
                        </div>

                        <h3 className="font-display mt-5 text-2xl font-bold tracking-[-0.02em] text-[#F5F5F7] sm:text-3xl">
                          {cat.title}
                        </h3>

                        <div className="mt-7 flex flex-wrap gap-2">
                          {cat.items.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-md border border-white/[0.08] bg-[#111111]/88 px-3 py-1.5 font-mono-tech text-[11px] text-[#F5F5F7]/88 transition-colors duration-300 hover:border-white/[0.24] hover:text-white"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-8 border-t border-white/[0.06] pt-4">
                        <span className="font-mono-tech text-[9px] tracking-[0.24em] text-[#86868B]">
                          ACTIVE DISCIPLINE · {cat.items.length} AREAS
                        </span>
                      </div>
                    </div>
                  </SpotlightCard>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            CHAPTER 06 — AUTONOMOUS SYSTEMS & VENTURE IDEATION
            ================================================================ */}
        <section className="chapter-trigger relative bg-[#000000]">
          <div className="chapter-rule absolute top-0 right-0 left-0 h-[1px] origin-left bg-white/[0.08]" />

          {/* Part A — Autonomous & Defence Systems */}
          <div className="telemetry-grid-bg telemetry-parallax relative overflow-hidden px-6 py-32 sm:px-10 lg:px-14 lg:py-40">
            {/* Continuous Horizontal Telemetry Scan Hairline */}
            <div
              aria-hidden="true"
              className="animate-telemetry-scan pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/22 to-transparent"
            />

            {/* Minimal Aerospace Vector Azimuth Reticle in Corner Backdrop */}
            <svg
              aria-hidden="true"
              viewBox="0 0 420 420"
              className="pointer-events-none absolute -top-20 -right-24 h-[380px] w-[380px] opacity-70 sm:h-[460px] sm:w-[460px] lg:right-8 lg:h-[520px] lg:w-[520px]"
            >
              <circle
                cx="210"
                cy="210"
                r="195"
                fill="none"
                stroke="rgba(255,255,255,0.045)"
                strokeWidth="1"
              />
              <circle
                cx="210"
                cy="210"
                r="138"
                fill="none"
                stroke="rgba(255,255,255,0.04)"
                strokeWidth="1"
                strokeDasharray="3 7"
              />
              <circle
                cx="210"
                cy="210"
                r="76"
                fill="none"
                stroke="rgba(255,255,255,0.04)"
                strokeWidth="1"
              />
              <line
                x1="15"
                y1="210"
                x2="405"
                y2="210"
                stroke="rgba(255,255,255,0.035)"
                strokeWidth="1"
              />
              <line
                x1="210"
                y1="15"
                x2="210"
                y2="405"
                stroke="rgba(255,255,255,0.035)"
                strokeWidth="1"
              />
              <g className="animate-slow-orbit origin-center" style={{ transformOrigin: "210px 210px" }}>
                <line
                  x1="210"
                  y1="210"
                  x2="210"
                  y2="18"
                  stroke="rgba(220,38,38,0.45)"
                  strokeWidth="1"
                />
                <circle cx="210" cy="76" r="2.5" fill="rgba(220,38,38,0.65)" />
              </g>
            </svg>

            <div className="relative z-10 mx-auto max-w-[1360px]">
              <div className="reveal-up max-w-2xl">
                <p className="font-mono-tech text-[11px] tracking-[0.28em] text-[#86868B]">
                  {profile.autonomous.eyebrow}
                </p>
                <p className="mt-4 text-base leading-relaxed text-[#86868B] sm:text-lg">
                  {profile.autonomous.subtitle}
                </p>
              </div>

              <div className="autonomous-grid mt-16 grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
                {profile.autonomous.cards.map((card, idx) => (
                  <div
                    key={card.code}
                    className={idx % 2 === 1 ? "autonomous-col-offset" : ""}
                  >
                    <SpotlightCard className="autonomous-card h-full p-8 sm:p-11">
                      {/* Precision Corner Target Brackets */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-3.5 left-3.5 h-3 w-3 border-t border-l border-white/10 transition-colors duration-500 group-hover:border-white/45"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-3.5 bottom-3.5 h-3 w-3 border-r border-b border-white/10 transition-colors duration-500 group-hover:border-[#DC2626]/75"
                      />

                      <div className="flex items-center justify-between">
                        <span className="font-mono-tech text-[10px] tracking-[0.26em] text-[#86868B]">
                          {card.code}
                        </span>
                        <span className="h-[2px] w-5 bg-white/[0.1] transition-all duration-500 group-hover:w-8 group-hover:bg-[#DC2626]/80" />
                      </div>
                      <h3 className="font-display mt-6 text-xl font-bold tracking-[-0.015em] text-[#F5F5F7] sm:text-2xl">
                        {card.title}
                      </h3>
                      <p className="mt-4 text-sm leading-relaxed text-[#86868B] sm:text-base">
                        {card.description}
                      </p>
                    </SpotlightCard>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Part B — Venture & Ideation (Kinetic Full-Width Velvet Editorial Index) */}
          <div className="relative overflow-hidden px-6 py-32 sm:px-10 lg:px-14 lg:py-40">
            <div className="chapter-rule absolute top-0 right-0 left-0 h-[1px] origin-left bg-white/[0.08]" />

            <div
              aria-hidden="true"
              className="ghost-numeral font-display text-stroke-ghost pointer-events-none absolute top-14 right-6 text-[9rem] font-extrabold leading-none select-none sm:right-14 sm:text-[14rem] lg:text-[19rem]"
            >
              05
            </div>

            <div className="relative z-10 mx-auto max-w-[1360px]">
              <div className="reveal-up max-w-2xl">
                <p className="font-mono-tech text-[11px] tracking-[0.28em] text-[#86868B]">
                  {profile.venture.eyebrow}
                </p>
                <p className="mt-4 text-base leading-relaxed text-[#86868B] sm:text-lg">
                  {profile.venture.subtitle}
                </p>
              </div>

              <div className="venture-list mt-16">
                {profile.venture.pillars.map((pillar) => (
                  <div
                    key={pillar.number}
                    onMouseEnter={(e) => {
                      const pan =
                        typeof window !== "undefined"
                          ? (e.clientX / window.innerWidth - 0.5) * 0.5
                          : 0;
                      acoustics.playHover(pan);
                    }}
                    className="venture-item group relative grid grid-cols-1 gap-4 overflow-hidden px-3 py-10 transition-colors duration-500 sm:grid-cols-12 sm:items-baseline sm:gap-8 sm:px-6 sm:py-12"
                  >
                    {/* Velvet Obsidian Hover Sweep Curtain */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 origin-bottom scale-y-0 bg-white/[0.025] transition-transform duration-500 ease-out group-hover:scale-y-100"
                    />
                    <div className="venture-line absolute top-0 right-0 left-0 h-[1px] origin-left bg-white/[0.09] transition-colors duration-500 group-hover:bg-white/[0.24]" />

                    <div className="venture-num relative z-10 flex items-center gap-3.5 sm:col-span-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-white/20 transition-all duration-300 group-hover:scale-125 group-hover:bg-[#DC2626]" />
                      <span className="font-display text-2xl font-bold tracking-[-0.02em] text-[#2D2D32] transition-colors duration-400 group-hover:text-[#F5F5F7] sm:text-3xl">
                        {pillar.number}
                      </span>
                    </div>
                    <h3 className="venture-body font-display relative z-10 text-xl font-bold tracking-[-0.015em] text-[#F5F5F7] transition-transform duration-500 group-hover:translate-x-2 sm:col-span-4 sm:text-2xl">
                      {pillar.title}
                    </h3>
                    <p className="venture-body relative z-10 text-sm leading-relaxed text-[#86868B] transition-colors duration-500 group-hover:text-[#C8C8CE] sm:col-span-6 sm:text-base">
                      {pillar.description}
                    </p>
                  </div>
                ))}
                <div className="chapter-rule h-[1px] w-full origin-left bg-white/[0.09]" />
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            CHAPTER 07 — DISCIPLINE, PURSUIT & CONVERGING CINEMA FINALE
            ================================================================ */}
        <section className="chapter-trigger relative overflow-hidden bg-[#000000] px-6 pt-32 pb-16 sm:px-10 lg:px-14 lg:pt-40">
          <div className="chapter-rule absolute top-0 right-0 left-0 h-[1px] origin-left bg-white/[0.08]" />

          <div className="mx-auto max-w-[1360px]">
            <p className="reveal-up font-mono-tech text-[11px] tracking-[0.28em] text-[#86868B]">
              {profile.pursuit.eyebrow}
            </p>

            {/* Featured Prominent Pair: Chess & Badminton */}
            <div className="featured-pursuit-grid mt-14 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Chess — Strategic Foresight */}
              <SpotlightCard className="chess-card overflow-hidden p-8 sm:p-11">
                <div
                  aria-hidden="true"
                  className="chess-hairline-grid pointer-events-none absolute inset-0 opacity-[0.045] transition-opacity duration-500 group-hover:opacity-[0.11]"
                />
                {/* Minimal Architectural Chess Coordinate Micro-Rail */}
                <div
                  aria-hidden="true"
                  className="font-mono-tech pointer-events-none absolute right-6 bottom-3 hidden gap-3.5 text-[8px] tracking-[0.2em] text-white/15 transition-colors duration-500 group-hover:text-white/30 sm:flex"
                >
                  <span>A</span>
                  <span>B</span>
                  <span>C</span>
                  <span>D</span>
                  <span>E</span>
                  <span>F</span>
                  <span>G</span>
                  <span>H</span>
                </div>

                <div className="relative z-10">
                  <span className="font-mono-tech text-[10px] tracking-[0.26em] text-[#86868B]">
                    DISCIPLINE // 01
                  </span>
                  <h3 className="font-display mt-5 text-2xl font-bold tracking-[-0.02em] text-[#F5F5F7] sm:text-3xl">
                    {profile.pursuit.featured[0].title}{" "}
                    <span className="font-normal text-[#86868B]">
                      — {profile.pursuit.featured[0].subtitle}
                    </span>
                  </h3>
                  <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#86868B] sm:text-base">
                    {profile.pursuit.featured[0].description}
                  </p>
                </div>
              </SpotlightCard>

              {/* Badminton — Velocity & Precision */}
              <SpotlightCard className="badminton-card overflow-hidden p-8 sm:p-11">
                {/* Automated scroll-triggered diagonal velocity beam */}
                <div
                  aria-hidden="true"
                  className="badminton-scroll-sweep pointer-events-none absolute -top-1/2 left-0 h-[220%] w-28 rotate-[28deg] bg-gradient-to-r from-transparent via-white/[0.085] to-transparent"
                />
                {/* Interactive hover kinetic diagonal light-sweep line */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-1/2 -left-1/2 h-[220%] w-28 -translate-x-full rotate-[28deg] bg-gradient-to-r from-transparent via-white/[0.11] to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[740%]"
                />
                {/* Subtle Geometric Diagonal Trajectory Hairline */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 400 220"
                  className="pointer-events-none absolute right-0 bottom-0 h-44 w-72 opacity-25 transition-opacity duration-500 group-hover:opacity-55"
                >
                  <path
                    d="M 20 205 Q 200 45 390 24"
                    fill="none"
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth="1"
                    strokeDasharray="4 6"
                  />
                  <circle cx="386" cy="25" r="2.5" fill="#DC2626" />
                </svg>

                <div className="relative z-10">
                  <span className="font-mono-tech text-[10px] tracking-[0.26em] text-[#86868B]">
                    DISCIPLINE // 02
                  </span>
                  <h3 className="font-display mt-5 text-2xl font-bold tracking-[-0.02em] text-[#F5F5F7] sm:text-3xl">
                    {profile.pursuit.featured[1].title}{" "}
                    <span className="font-normal text-[#86868B]">
                      — {profile.pursuit.featured[1].subtitle}
                    </span>
                  </h3>
                  <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#86868B] sm:text-base">
                    {profile.pursuit.featured[1].description}
                  </p>
                </div>
              </SpotlightCard>
            </div>

            {/* Supporting Trio */}
            <div className="trio-grid mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {profile.pursuit.supporting.map((item, idx) => (
                <SpotlightCard key={item.title} className="trio-card p-8">
                  <div className="mb-5 flex items-center justify-between">
                    <span className="font-mono-tech text-[10px] tracking-[0.24em] text-[#86868B]">
                      0{idx + 3} //
                    </span>
                    <span className="h-[1px] w-6 bg-white/[0.12] transition-all duration-500 group-hover:w-10 group-hover:bg-[#DC2626]/75" />
                  </div>
                  <h4 className="font-display text-lg font-semibold text-[#F5F5F7]">
                    {item.title}
                  </h4>
                  <p className="mt-3 text-sm leading-relaxed text-[#86868B]">
                    {item.description}
                  </p>
                </SpotlightCard>
              ))}
            </div>

            {/* Correspondence Finale — Monumental Opposing Convergence */}
            <div className="finale-block relative mt-36 pt-28">
              <div className="chapter-rule absolute top-0 right-0 left-0 h-[1px] origin-left bg-white/[0.08]" />

              <p className="reveal-up font-mono-tech text-[11px] tracking-[0.28em] text-[#86868B]">
                {profile.correspondence.eyebrow}
              </p>

              <h2 className="font-display mt-7 text-[clamp(2.45rem,7vw,6.35rem)] font-extrabold leading-[0.96] tracking-[-0.035em] text-[#F5F5F7]">
                <span className="block overflow-hidden">
                  <span className="finale-line-left block will-change-transform">
                    LET&apos;S BUILD
                  </span>
                </span>
                <span className="block overflow-hidden pb-3">
                  <span className="finale-line-right relative inline-block will-change-transform">
                    WHAT&apos;S NEXT.
                    <span
                      aria-hidden="true"
                      className="finale-underline absolute right-0 -bottom-1 left-0 h-[3px] origin-left scale-x-0 bg-[#DC2626] shadow-[0_0_16px_rgba(220,38,38,0.65)]"
                    />
                  </span>
                </span>
              </h2>

              <div className="contact-grid mt-16 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {profile.correspondence.links.map((link) => (
                  <SpotlightCard key={link.id} className="contact-card p-6">
                    <div className="flex h-full flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tech text-[10px] tracking-[0.22em] text-[#86868B] uppercase">
                          {link.label}
                        </span>
                        <div className="flex items-center gap-2">
                          {link.id === "email" && (
                            <button
                              type="button"
                              onClick={handleCopyEmail}
                              onMouseEnter={() => acoustics.playHover(-0.25)}
                              aria-label="Copy email address"
                              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-white/[0.1] bg-[#111111] px-2.5 py-1 font-mono-tech text-[10px] tracking-[0.14em] text-[#86868B] transition-colors hover:border-white/[0.25] hover:text-[#F5F5F7]"
                            >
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
                          )}
                          {getLinkIcon(link.id)}
                        </div>
                      </div>

                      <div className="mt-6 flex items-center justify-between gap-2">
                        <a
                          href={link.href}
                          target={link.external ? "_blank" : undefined}
                          rel={link.external ? "noopener noreferrer" : undefined}
                          onClick={() => acoustics.playClick()}
                          onMouseEnter={() => acoustics.playHover(0)}
                          className="inline-flex min-w-0 items-center gap-1.5 text-sm font-medium text-[#F5F5F7] transition-colors hover:text-white"
                        >
                          <span className="truncate">{link.value}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#86868B] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#F5F5F7]" />
                        </a>
                      </div>
                    </div>
                  </SpotlightCard>
                ))}
              </div>

              {/* Minimal footer line */}
              <footer className="mt-20 flex flex-col items-start justify-between gap-4 border-t border-white/[0.06] pt-8 sm:flex-row sm:items-center">
                <p className="font-mono-tech text-[11px] tracking-[0.16em] text-[#86868B]">
                  {profile.correspondence.footer}
                </p>
                <span className="font-mono-tech inline-flex items-center gap-2 text-[10px] tracking-[0.2em] text-[#86868B]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#86868B]" />
                  PUBLIC DIGITAL MONOGRAPH
                </span>
              </footer>
            </div>
          </div>
        </section>
      </main>

      {/* Copy Email Toast */}
      {copied && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-white/[0.15] bg-[#111111] px-4 py-2 font-mono-tech text-[11px] tracking-[0.18em] text-[#F5F5F7] shadow-2xl"
        >
          EMAIL COPIED TO CLIPBOARD
        </div>
      )}

      {/* Read-Only Fullscreen Credential Lightbox */}
      {lightboxItem && lightboxItem.image && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          onClick={() => {
            acoustics.playClick();
            setLightboxItem(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0A0A0A] p-4 sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-mono-tech text-[10px] tracking-[0.22em] text-[#86868B]">
                  {lightboxItem.category} · {lightboxItem.year}
                </p>
                <h3 className="font-display mt-1 text-lg font-semibold text-[#F5F5F7]">
                  {lightboxItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  acoustics.playClick();
                  setLightboxItem(null);
                }}
                aria-label="Close credential preview"
                className="cursor-pointer rounded-full border border-white/[0.12] bg-[#111111] p-2 text-[#86868B] transition-colors hover:text-[#F5F5F7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex max-h-[72vh] items-center justify-center overflow-hidden rounded-lg bg-black">
              <img
                src={lightboxItem.image}
                alt={lightboxItem.title}
                className="max-h-[72vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
