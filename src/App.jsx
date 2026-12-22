import { lazy, Suspense, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  ArrowUp,
  ArrowUpRight,
  Award,
  Mail,
  Maximize2,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { profile } from "./data/profile";
import { audioEngine } from "./audio/SpatialAudioEngine";
import ObsidianFogFallback from "./scene/ObsidianFogFallback";
import TacticalCursor from "./components/TacticalCursor";
import CertificateVitrine from "./components/CertificateVitrine";
import ManifestoOrbCanvas from "./components/ManifestoOrbCanvas";
import SwarmCanvas from "./components/SwarmCanvas";
import {
  AutonomousSchematic,
  TrioEmblem,
} from "./components/ChapterSchematics";
import {
  ChapterRail,
  ChessMatrixCard,
  CinemaLetterbox,
  CopyBurstButton,
  KineticChars,
  Magnetic,
  ScrambleText,
  SpotlightCard,
} from "./components/CinemaPrimitives";

const AtmosphericStage = lazy(() => import("./scene/AtmosphericStage"));

const CHAPTER_HUD_LABELS = [
  "IDENTITY",
  "MANIFESTO",
  "ACADEMIC",
  "HONOURS",
  "DOMAINS",
  "SYSTEMS",
  "FINALE",
];

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const rootRef = useRef(null);
  const lenisRef = useRef(null);
  const domainsScrollTriggerRef = useRef(null);
  const manifestoProgressRef = useRef(0);
  const progressBarRef = useRef(null);
  const marqueeTopRef = useRef(null);
  const marqueeBottomRef = useRef(null);
  const marqueeTopHoverRef = useRef(false);
  const marqueeBotHoverRef = useRef(false);
  const domainsTrackRef = useRef(null);
  const domainsProgressRef = useRef(null);
  const flagshipCardRef = useRef(null);
  const watermarkRef = useRef(null);
  const shutterCounterRef = useRef(null);

  const scrollRef = useRef({
    progress: 0,
    velocity: 0,
    chapter: 0,
    pointerX: 0,
    pointerY: 0,
    pointerActive: false,
    climaxBoost: 0,
    introWarp: 1,
  });

  const [audioOn, setAudioOn] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lightboxItem, setLightboxItem] = useState(null);
  const [lightboxZoomed, setLightboxZoomed] = useState(false);
  const [activeDomainIndex, setActiveDomainIndex] = useState(0);
  const [activeChapter, setActiveChapter] = useState(0);
  const [activeBioIdx, setActiveBioIdx] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);
  const [manifestoShockKey, setManifestoShockKey] = useState(0);

  const manifestoLeadWords =
    "I don't want to simply witness the future of technology. I want to be among those who".split(
      " "
    );
  const manifestoEndPhrase = "build it.";
  const headlineWords = profile.hero.headline.split(" ");
  const activeDomainObj =
    profile.domains.categories[activeDomainIndex] ||
    profile.domains.categories[0];

  const openLightbox = (item) => {
    setLightboxZoomed(false);
    setLightboxItem(item);
  };

  const closeLightbox = () => {
    audioEngine.playClickSnap();
    setLightboxZoomed(false);
    setLightboxItem(null);
  };

  const handleToggleAudio = () => {
    const next = audioEngine.toggle();
    setAudioOn(next);
  };

  const handleJumpToChapter = (idx) => {
    const el = rootRef.current?.querySelector(`[data-chapter="${idx}"]`);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { duration: 1.15 });
    } else {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleScrollTop = () => {
    audioEngine.playClickSnap();
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: 1.45 });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleJumpToDomain = (idx) => {
    const st = domainsScrollTriggerRef.current;
    const total = profile.domains.categories.length;
    if (!st || total <= 1) return;
    audioEngine.playClickSnap();
    setActiveDomainIndex(idx);
    const targetScroll = st.start + (st.end - st.start) * (idx / (total - 1));
    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetScroll, { duration: 0.9 });
    } else {
      window.scrollTo({ top: targetScroll, behavior: "smooth" });
    }
  };

  const handleCopyEmail = async () => {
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

  const handleFlagshipMove = (e) => {
    const card = flagshipCardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    card.style.setProperty("--vx", `${x}px`);
    card.style.setProperty("--vy", `${y}px`);

    if (watermarkRef.current && window.matchMedia("(pointer: fine)").matches) {
      const nx = (x / rect.width - 0.5) * 2;
      const ny = (y / rect.height - 0.5) * 2;
      gsap.to(watermarkRef.current, {
        x: nx * -20,
        y: ny * -14,
        duration: 0.72,
        ease: "power3.out",
        overwrite: "auto",
      });
    }
  };

  const handleFlagshipLeave = () => {
    if (watermarkRef.current) {
      gsap.to(watermarkRef.current, {
        x: 0,
        y: 0,
        duration: 0.9,
        ease: "power3.out",
        overwrite: "auto",
      });
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && lightboxItem) {
        audioEngine.playClickSnap();
        setLightboxZoomed(false);
        setLightboxItem(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxItem]);

  useEffect(() => {
    let mounted = true;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;

    // 1. Lenis Smooth Scroll synced directly to GSAP ticker
    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      syncTouch: false,
    });
    lenisRef.current = lenis;

    let scrollVelocity = 0;
    let smoothedSkew = 0;
    let lastScrolledState = false;
    let currentChapter = 0;
    let manifestoClimaxFired = false;

    lenis.on("scroll", ({ scroll, velocity, limit }) => {
      ScrollTrigger.update();
      scrollVelocity = velocity;
      const progress = limit > 0 ? scroll / limit : 0;
      scrollRef.current.velocity = velocity;
      scrollRef.current.progress = progress;
      audioEngine.updateScroll(progress, velocity);

      const scrolled = scroll > 60;
      if (scrolled !== lastScrolledState) {
        lastScrolledState = scrolled;
        setIsScrolled(scrolled);
      }

      // Pin-proof active chapter detection from live visual bounds
      const sections = rootRef.current?.querySelectorAll("[data-chapter]");
      if (sections?.length) {
        const probeY = window.innerHeight * 0.44;
        let detected = 0;
        sections.forEach((sec) => {
          const rect = sec.getBoundingClientRect();
          if (rect.top <= probeY) {
            detected = Number(sec.getAttribute("data-chapter")) || 0;
          }
        });
        if (detected !== currentChapter) {
          currentChapter = detected;
          scrollRef.current.chapter = detected;
          setActiveChapter(detected);
          audioEngine.playChapterChime(detected);
        }
      }
    });

    // Dual opposing velocity-reactive kinetic ribbons in Chapter 03
    let marqueeTopX = 0;
    let marqueeBotX = 0;

    const tick = (time) => {
      lenis.raf(time * 1000);

      if (!prefersReducedMotion) {
        scrollVelocity *= 0.92;
        scrollRef.current.velocity *= 0.92;
        scrollRef.current.climaxBoost *= 0.95;
        if (Math.abs(scrollRef.current.velocity) > 0.02) {
          audioEngine.updateScroll(
            scrollRef.current.progress,
            scrollRef.current.velocity
          );
        }
        const clampedVel = Math.min(Math.max(scrollVelocity * 0.16, -6), 6);
        smoothedSkew += (clampedVel * 1.15 - smoothedSkew) * 0.12;

        if (marqueeTopRef.current) {
          const el = marqueeTopRef.current;
          const half = el.scrollWidth / 2;
          if (half > 0) {
            const speedMul = marqueeTopHoverRef.current ? 0.18 : 1.0;
            marqueeTopX -= (0.82 + Math.abs(clampedVel) * 0.65) * speedMul;
            if (marqueeTopX <= -half) marqueeTopX += half;
            if (marqueeTopX > 0) marqueeTopX -= half;
            el.style.transform = `translate3d(${marqueeTopX}px, 0, 0) skewX(${(
              -smoothedSkew * 0.92
            ).toFixed(2)}deg)`;
          }
        }

        if (marqueeBottomRef.current) {
          const el = marqueeBottomRef.current;
          const half = el.scrollWidth / 2;
          if (half > 0) {
            const speedMul = marqueeBotHoverRef.current ? 0.18 : 1.0;
            marqueeBotX += (0.64 + Math.abs(clampedVel) * 0.56) * speedMul;
            if (marqueeBotX >= 0) marqueeBotX -= half;
            if (marqueeBotX < -half) marqueeBotX += half;
            el.style.transform = `translate3d(${marqueeBotX}px, 0, 0) skewX(${(
              smoothedSkew * 0.92
            ).toFixed(2)}deg)`;
          }
        }
      }
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // 2. Desktop pointer tracking for 3D stage parallax & hero tilt (pointer:fine only)
    let removePointerListeners = () => {};
    if (!prefersReducedMotion && isFinePointer) {
      const heroStage = rootRef.current?.querySelector(".hero-portrait-parallax");
      const heroCopy = rootRef.current?.querySelector(".hero-copy-parallax");
      const xStage = heroStage
        ? gsap.quickTo(heroStage, "x", { duration: 0.9, ease: "power3.out" })
        : null;
      const yStage = heroStage
        ? gsap.quickTo(heroStage, "y", { duration: 0.9, ease: "power3.out" })
        : null;
      const ryStage = heroStage
        ? gsap.quickTo(heroStage, "rotateY", { duration: 0.95, ease: "power3.out" })
        : null;
      const xCopy = heroCopy
        ? gsap.quickTo(heroCopy, "x", { duration: 0.85, ease: "power3.out" })
        : null;
      const yCopy = heroCopy
        ? gsap.quickTo(heroCopy, "y", { duration: 0.85, ease: "power3.out" })
        : null;
      const rxCopy = heroCopy
        ? gsap.quickTo(heroCopy, "rotateX", { duration: 0.9, ease: "power3.out" })
        : null;
      const ryCopy = heroCopy
        ? gsap.quickTo(heroCopy, "rotateY", { duration: 0.9, ease: "power3.out" })
        : null;

      const onMove = (e) => {
        scrollRef.current.pointerX = e.clientX;
        scrollRef.current.pointerY = e.clientY;
        scrollRef.current.pointerActive = true;

        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        xStage?.(nx * -22);
        yStage?.(ny * -12);
        ryStage?.(nx * -3.5);
        xCopy?.(nx * 16);
        yCopy?.(ny * 9);
        rxCopy?.(ny * -5.2);
        ryCopy?.(nx * 6.2);
      };

      window.addEventListener("pointermove", onMove, { passive: true });
      removePointerListeners = () => {
        window.removeEventListener("pointermove", onMove);
      };
    }

    // 3. World-Class Cinema GSAP Choreography Across All 7 Chapters
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      // Top 1.5px crimson reading-progress hairline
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
        scrollRef.current.introWarp = 0;
        gsap.set(
          [
            ".shutter-top",
            ".shutter-bottom",
            ".shutter-flash",
            ".shutter-meta",
            ".vault-door-left",
            ".vault-door-right",
            ".vault-seam",
          ],
          { display: "none" }
        );
        gsap.set([".manifesto-word", ".bio-word"], {
          color: "#F5F5F7",
          y: 0,
          filter: "none",
        });
        gsap.set(
          [
            ".manifesto-underline",
            ".hero-crimson-rule",
            ".chapter-rule",
            ".finale-underline",
            ".edu-meter",
            ".bio-spine-fill",
            ".flagship-laser",
          ],
          { scaleX: 1, scaleY: 1 }
        );
        gsap.set(".badminton-arc-path", { strokeDashoffset: 0 });
        return;
      }

      // ================================================================
      // CHAPTER 01 — ANAMORPHIC APERTURE SHUTTER & 3D RACK-FOCUS HERO
      // ================================================================
      const shutterObj = { frame: 1 };
      const introTl = gsap.timeline({
        defaults: { ease: "expo.out" },
      });

      introTl
        .to(
          scrollRef.current,
          { introWarp: 0, duration: 2.0, ease: "expo.out" },
          0.05
        )
        .to(
          shutterObj,
          {
            frame: 24,
            duration: 0.34,
            ease: "none",
            onUpdate: () => {
              if (shutterCounterRef.current) {
                const f = String(Math.round(shutterObj.frame)).padStart(2, "0");
                shutterCounterRef.current.textContent = `S.V.K. // ${f}`;
              }
            },
          },
          0
        )
        .fromTo(
          ".shutter-flash",
          { scaleX: 0, opacity: 1 },
          { scaleX: 1, opacity: 1, duration: 0.42, ease: "power4.inOut" },
          0
        )
        .to(
          ".shutter-meta",
          { opacity: 0, duration: 0.22, ease: "power2.out" },
          0.26
        )
        .to(
          ".shutter-flash",
          { opacity: 0, duration: 0.36, ease: "power2.out" },
          0.4
        )
        .to(
          ".shutter-top",
          { yPercent: -102, duration: 1.05, ease: "expo.inOut" },
          0.24
        )
        .to(
          ".shutter-bottom",
          { yPercent: 102, duration: 1.05, ease: "expo.inOut" },
          0.24
        )
        .set([".shutter-top", ".shutter-bottom", ".shutter-flash", ".shutter-meta"], {
          display: "none",
        })
        .fromTo(
          ".hero-portrait-aperture",
          {
            clipPath: "inset(16% 0% 16% 24%)",
            opacity: 0,
          },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            opacity: 1,
            duration: 1.5,
            ease: "expo.out",
          },
          0.3
        )
        // True Optical Rack-Focus on Portrait
        .fromTo(
          ".hero-portrait-img",
          {
            scale: 1.26,
            filter: "blur(16px) brightness(0.14) contrast(1.4)",
          },
          {
            scale: 1,
            filter: "blur(0px) brightness(1.06) contrast(1.08)",
            duration: 1.85,
            ease: "expo.out",
          },
          0.3
        )
        .fromTo(
          ".hero-eyebrow",
          { opacity: 0, x: -14 },
          { opacity: 1, x: 0, duration: 0.8, ease: "power4.out" },
          0.56
        )
        .fromTo(
          ".hero-char",
          {
            yPercent: 135,
            z: -120,
            rotateX: -82,
            rotateY: 18,
            scale: 0.84,
            opacity: 0,
            filter: "blur(6px)",
            transformPerspective: 1000,
            transformOrigin: "50% 100%",
          },
          {
            yPercent: 0,
            z: 0,
            rotateX: 0,
            rotateY: 0,
            scale: 1,
            opacity: 1,
            filter: "blur(0px)",
            duration: 1.15,
            stagger: 0.022,
            ease: "power4.out",
          },
          0.68
        )
        .fromTo(
          ".hero-h1-desktop",
          { letterSpacing: "0.04em" },
          { letterSpacing: "-0.03em", duration: 1.55, ease: "expo.out" },
          0.7
        )
        .fromTo(
          ".hero-crimson-rule",
          { scaleX: 0 },
          { scaleX: 1, duration: 0.9, ease: "expo.out" },
          1.06
        )
        .fromTo(
          ".hero-head-word",
          { y: 18, opacity: 0, filter: "blur(3px)" },
          {
            y: 0,
            opacity: 1,
            filter: "blur(0px)",
            duration: 0.78,
            stagger: 0.038,
            ease: "power4.out",
          },
          1.12
        )
        .fromTo(
          ".hero-tagline",
          { y: 16, opacity: 0, letterSpacing: "0.34em" },
          {
            y: 0,
            opacity: 1,
            letterSpacing: "0.26em",
            duration: 0.95,
            ease: "expo.out",
          },
          1.26
        )
        .fromTo(
          ".hero-scroll-cue",
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" },
          1.48
        );

      gsap.to(".hero-portrait-breathe", {
        scale: 1.032,
        duration: 9,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        delay: 2.1,
      });

      const heroHandoff = gsap.timeline({
        scrollTrigger: {
          trigger: ".chapter-hero",
          start: "top top",
          end: "bottom top",
          scrub: 0.95,
        },
      });

      heroHandoff
        .to(
          ".hero-portrait-handoff",
          {
            scale: 1.18,
            xPercent: 10,
            rotateY: -16,
            filter: "blur(10px)",
            opacity: 0,
            transformPerspective: 1200,
            ease: "none",
          },
          0
        )
        .to(
          ".hero-copy-parallax",
          {
            z: -240,
            rotateX: 24,
            rotateY: -10,
            scale: 0.78,
            opacity: 0,
            transformPerspective: 1200,
            ease: "none",
          },
          0
        )
        .to(".hero-eyebrow-layer", { y: -38, opacity: 0, ease: "none" }, 0)
        .to(".hero-title-layer", { y: -74, opacity: 0, ease: "none" }, 0)
        .to(".hero-sub-layer", { y: -112, opacity: 0, ease: "none" }, 0)
        .to(".hero-scroll-cue", { opacity: 0, y: -18, ease: "none" }, 0);

      // ================================================================
      // CHAPTER 02 — IMAX PINNED MANIFESTO + 3D ORB + SHOCKWAVE CLIMAX
      // ================================================================
      const buildManifestoTl = (pinDistance) => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: ".chapter-manifesto",
            start: "top top",
            end: pinDistance,
            pin: true,
            scrub: 0.95,
            anticipatePin: 1,
            onUpdate: (self) => {
              manifestoProgressRef.current = self.progress;
              if (self.progress > 0.64 && !manifestoClimaxFired) {
                manifestoClimaxFired = true;
                scrollRef.current.climaxBoost = 1.0;
                setManifestoShockKey((k) => k + 1);
              } else if (self.progress < 0.46) {
                manifestoClimaxFired = false;
              }
            },
          },
        });

        tl.fromTo(
          ".manifesto-ring-outer",
          {
            scale: 0.65,
            rotateX: 52,
            rotateY: -20,
            rotate: -48,
            opacity: 0,
            transformPerspective: 1100,
          },
          {
            scale: 1.14,
            rotateX: -36,
            rotateY: 20,
            rotate: 68,
            opacity: 0.56,
            duration: 0.88,
            ease: "none",
          },
          0
        )
          .fromTo(
            ".manifesto-ring-mid",
            {
              scale: 0.78,
              rotateX: -48,
              rotateY: 18,
              rotate: 52,
              opacity: 0,
              transformPerspective: 1100,
            },
            {
              scale: 1.06,
              rotateX: 34,
              rotateY: -18,
              rotate: -76,
              opacity: 0.6,
              duration: 0.88,
              ease: "none",
            },
            0
          )
          .fromTo(
            ".manifesto-ring-inner",
            {
              scale: 0.58,
              rotateX: 44,
              rotateY: -14,
              rotate: -24,
              opacity: 0,
              transformPerspective: 1100,
            },
            {
              scale: 1.18,
              rotateX: -32,
              rotateY: 16,
              rotate: 42,
              opacity: 0.46,
              duration: 0.88,
              ease: "none",
            },
            0
          )
          .fromTo(
            ".manifesto-halo",
            { scale: 0.55, opacity: 0 },
            { scale: 1.24, opacity: 1, duration: 0.85, ease: "none" },
            0
          )
          .fromTo(
            ".manifesto-watermark",
            { xPercent: -14, opacity: 0 },
            { xPercent: 14, opacity: 1, duration: 0.95, ease: "none" },
            0
          )
          .fromTo(
            ".manifesto-bracket",
            { scale: 0.65, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.25, ease: "power2.out" },
            0.02
          )
          .fromTo(
            ".manifesto-rule",
            { scaleX: 0 },
            { scaleX: 1, duration: 0.3, ease: "power2.out" },
            0.04
          )
          // All words finish razor-sharp with 3D pitch-in BEFORE t=0.60 climax
          .fromTo(
            ".manifesto-word",
            {
              color: "#242429",
              y: 28,
              z: -60,
              rotateX: -62,
              scale: 0.92,
              filter: "blur(3px)",
              transformPerspective: 900,
              transformOrigin: "50% 100%",
            },
            {
              color: "#F5F5F7",
              y: 0,
              z: 0,
              rotateX: 0,
              scale: 1,
              filter: "blur(0px)",
              stagger: 0.021,
              duration: 0.16,
              ease: "none",
            },
            0.05
          )
          .to(
            ".manifesto-climax-wrap",
            { scale: 1.07, duration: 0.16, ease: "power2.out" },
            0.6
          )
          .fromTo(
            ".manifesto-underline",
            { scaleX: 0 },
            { scaleX: 1, duration: 0.2, ease: "power3.out" },
            0.62
          )
          .fromTo(
            ".manifesto-sub",
            { opacity: 0, y: 28, clipPath: "inset(0 0 32% 0)" },
            {
              opacity: 1,
              y: 0,
              clipPath: "inset(0 0 0% 0)",
              stagger: 0.1,
              duration: 0.26,
              ease: "power3.out",
            },
            0.58
          )
          .to(
            ".manifesto-stage-inner",
            {
              scale: 1.3,
              rotateX: 16,
              z: 100,
              opacity: 0,
              filter: "blur(8px)",
              transformPerspective: 1100,
              duration: 0.16,
              ease: "power2.in",
            },
            0.84
          );
      };

      mm.add("(min-width: 1024px)", () => buildManifestoTl("+=210%"));
      mm.add("(max-width: 1023px)", () => buildManifestoTl("+=135%"));

      // Global chapter rules & ghost numerals
      gsap.utils.toArray(".chapter-rule").forEach((rule) => {
        gsap.fromTo(
          rule,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 1.2,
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
          { xPercent: -14, opacity: 0.22 },
          {
            xPercent: 14,
            opacity: 0.92,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top bottom",
              end: "bottom top",
              scrub: 1.05,
            },
          }
        );
      });

      // ================================================================
      // CHAPTER 03 — ACADEMIC BLUEPRINT & LUMINOUS ENERGY SPINE
      // ================================================================
      gsap.fromTo(
        ".edu-card",
        {
          clipPath: "inset(0 0 100% 0)",
          y: 64,
          z: -80,
          rotateX: 22,
          rotateY: -18,
          opacity: 0,
          transformPerspective: 1100,
        },
        {
          clipPath: "inset(0 0 0% 0)",
          y: 0,
          z: 0,
          rotateX: 0,
          rotateY: 0,
          opacity: 1,
          duration: 1.2,
          ease: "expo.out",
          scrollTrigger: {
            trigger: ".edu-card",
            start: "top 85%",
            toggleActions: "play none none reverse",
          },
        }
      );

      gsap.fromTo(
        [".edu-meter", ".bio-spine-fill"],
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

      gsap.utils.toArray(".bio-block").forEach((block, bIdx) => {
        const words = block.querySelectorAll(".bio-word");
        const idxEl = block.querySelector(".bio-index");
        const barEl = block.querySelector(".bio-micro-bar");

        ScrollTrigger.create({
          trigger: block,
          start: "top 60%",
          end: "bottom 40%",
          onEnter: () => setActiveBioIdx(bIdx),
          onEnterBack: () => setActiveBioIdx(bIdx),
        });

        gsap.fromTo(
          block,
          {
            opacity: 0.44,
            y: 24,
            rotateX: -18,
            scale: 0.985,
            transformPerspective: 1000,
          },
          {
            opacity: 1,
            y: 0,
            rotateX: 0,
            scale: 1.015,
            duration: 0.55,
            ease: "power2.out",
            scrollTrigger: {
              trigger: block,
              start: "top 72%",
              end: "bottom 35%",
              toggleActions: "play reverse play reverse",
            },
          }
        );

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: block,
            start: "top 85%",
            end: "bottom 50%",
            scrub: 0.8,
          },
        });
        if (idxEl) {
          tl.fromTo(
            idxEl,
            { color: "#2D2D32", y: 10 },
            { color: "#DC2626", y: 0, duration: 0.25, ease: "none" },
            0
          );
        }
        if (barEl) {
          tl.fromTo(
            barEl,
            { scaleX: 0 },
            { scaleX: 1, duration: 0.3, ease: "none" },
            0.02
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
              duration: 0.65,
              ease: "none",
            },
            0.02
          );
        }
      });

      // ================================================================
      // CHAPTER 04 — HONOURS VAULT & 3D CERTIFICATE VITRINE SHOWCASE
      // ================================================================
      const flagshipTl = gsap.timeline({
        scrollTrigger: {
          trigger: ".vault-stage",
          start: "top 88%",
          end: "top 24%",
          scrub: 0.9,
        },
      });

      flagshipTl
        .fromTo(
          ".vault-seam",
          { scaleY: 0, opacity: 1 },
          { scaleY: 1, opacity: 1, duration: 0.2, ease: "none" },
          0
        )
        .to(
          ".vault-seam",
          { opacity: 0, duration: 0.25, ease: "none" },
          0.25
        )
        .to(
          ".vault-door-left",
          {
            xPercent: -104,
            rotateY: -28,
            transformPerspective: 1400,
            transformOrigin: "0% 50%",
            duration: 0.72,
            ease: "power2.inOut",
          },
          0.14
        )
        .to(
          ".vault-door-right",
          {
            xPercent: 104,
            rotateY: 28,
            transformPerspective: 1400,
            transformOrigin: "100% 50%",
            duration: 0.72,
            ease: "power2.inOut",
          },
          0.14
        )
        .fromTo(
          ".flagship-card",
          {
            rotateX: 24,
            y: 88,
            z: -90,
            scale: 0.84,
            opacity: 0.18,
            transformPerspective: 1200,
          },
          {
            rotateX: 0,
            y: 0,
            z: 0,
            scale: 1,
            opacity: 1,
            ease: "none",
          },
          0
        )
        .fromTo(
          ".certificate-vitrine-wrap",
          {
            rotateY: 22,
            rotateX: 14,
            y: 52,
            z: -70,
            scale: 0.85,
            opacity: 0.22,
            transformPerspective: 1200,
          },
          {
            rotateY: 0,
            rotateX: 0,
            y: 0,
            z: 0,
            scale: 1,
            opacity: 1,
            ease: "none",
          },
          0.16
        )
        .fromTo(
          ".flagship-laser",
          { scaleX: 0 },
          { scaleX: 1, ease: "none" },
          0.24
        )
        .fromTo(
          ".flagship-sheen",
          { xPercent: -140 },
          { xPercent: 280, ease: "none" },
          0.18
        );

      gsap.fromTo(
        ".yip-watermark",
        { xPercent: 18 },
        {
          xPercent: -18,
          ease: "none",
          scrollTrigger: {
            trigger: ".vault-stage",
            start: "top bottom",
            end: "bottom top",
            scrub: 1.15,
          },
        }
      );

      if (document.querySelector(".archive-card")) {
        gsap.fromTo(
          ".archive-card",
          { clipPath: "inset(0 0 24% 0)", y: 52, opacity: 0, scale: 0.96 },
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
              start: "top 86%",
              toggleActions: "play none none reverse",
            },
          }
        );
      }

      // ================================================================
      // CHAPTER 05 — DOMAINS 3D CYLINDRICAL RUNWAY & MOBILE STICKY DECK
      // ================================================================
      mm.add("(min-width: 1024px)", () => {
        const track = domainsTrackRef.current;
        if (!track) return;

        const total = profile.domains.categories.length;
        const getScrollDistance = () =>
          Math.max(0, track.scrollWidth - window.innerWidth + 140);

        let lastDomainIndex = 0;
        const cards = gsap.utils.toArray(".domain-panel");

        const syncDomainProgress = (self) => {
          domainsScrollTriggerRef.current = self;
          if (domainsProgressRef.current) {
            domainsProgressRef.current.style.transform = `scaleX(${self.progress})`;
          }
          const nextIdx = Math.min(
            total - 1,
            Math.max(0, Math.round(self.progress * (total - 1)))
          );
          if (nextIdx !== lastDomainIndex) {
            lastDomainIndex = nextIdx;
            setActiveDomainIndex(nextIdx);
          }
        };

        const updatePanelCurves = () => {
          const vCenter = window.innerWidth * 0.5;
          cards.forEach((card) => {
            const rect = card.getBoundingClientRect();
            const cardCenter = rect.left + rect.width * 0.5;
            const norm = Math.max(
              -1.4,
              Math.min(1.4, (cardCenter - vCenter) / (window.innerWidth * 0.52))
            );
            const absN = Math.abs(norm);
            const ry = -norm * 26;
            const tz = -absN * 115;
            const sc = 1.05 - Math.min(absN * 0.14, 0.18);
            const op = 1.0 - Math.min(absN * 0.34, 0.44);
            gsap.set(card, {
              rotateY: ry,
              z: tz,
              scale: sc,
              opacity: op,
              transformPerspective: 1200,
            });
          });
        };

        const horizTl = gsap.to(track, {
          x: () => -getScrollDistance(),
          ease: "none",
          scrollTrigger: {
            trigger: ".chapter-domains",
            start: "top top",
            end: () => `+=${getScrollDistance() + 340}`,
            pin: true,
            scrub: 0.45,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onRefresh: (self) => {
              syncDomainProgress(self);
              updatePanelCurves();
            },
            onEnter: (self) => syncDomainProgress(self),
            onLeave: (self) => syncDomainProgress(self),
            onEnterBack: (self) => syncDomainProgress(self),
            onLeaveBack: (self) => syncDomainProgress(self),
            onUpdate: (self) => {
              syncDomainProgress(self);
              updatePanelCurves();
              const velSkew = Math.min(Math.max(self.getVelocity() / -950, -3.2), 3.2);
              gsap.to(cards, {
                skewX: velSkew,
                duration: 0.32,
                ease: "power2.out",
                overwrite: "auto",
              });
            },
          },
        });

        domainsScrollTriggerRef.current = horizTl.scrollTrigger;
        updatePanelCurves();

        gsap.fromTo(
          ".domains-bg-word",
          { xPercent: 8 },
          {
            xPercent: -24,
            ease: "none",
            scrollTrigger: {
              trigger: ".chapter-domains",
              start: "top bottom",
              end: () => `+=${getScrollDistance() + window.innerHeight}`,
              scrub: 1.0,
            },
          }
        );

        gsap.utils.toArray(".domain-ghost-num").forEach((num) => {
          gsap.fromTo(
            num,
            { x: 46 },
            {
              x: -46,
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
          ScrollTrigger.create({
            trigger: panel,
            start: "top 40%",
            end: "bottom 20%",
            onEnter: () => setActiveDomainIndex(i),
            onEnterBack: () => setActiveDomainIndex(i),
          });
          if (i < panels.length - 1) {
            gsap.to(panel, {
              scale: 0.94,
              opacity: 0.68,
              ease: "none",
              scrollTrigger: {
                trigger: panels[i + 1],
                start: "top 70%",
                end: "top 18%",
                scrub: 0.75,
              },
            });
          }
        });
      });

      // ================================================================
      // CHAPTER 06 — AUTONOMOUS COMMAND & VENTURE CURTAIN ROWS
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
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: card,
            start: "top 86%",
            toggleActions: "play none none reverse",
          },
        });
        tl.fromTo(
          card,
          {
            x: i % 2 === 0 ? -52 : 52,
            y: 56,
            z: -80,
            rotateX: 20,
            rotateY: i % 2 === 0 ? -18 : 18,
            clipPath: "inset(0 0 22% 0)",
            opacity: 0,
            transformPerspective: 1100,
          },
          {
            x: 0,
            y: 0,
            z: 0,
            rotateX: 0,
            rotateY: 0,
            clipPath: "inset(0 0 0% 0)",
            opacity: 1,
            duration: 1.05,
            ease: "expo.out",
          },
          0
        );
        const tlBr = card.querySelector(".lock-tl");
        const trBr = card.querySelector(".lock-tr");
        const blBr = card.querySelector(".lock-bl");
        const brBr = card.querySelector(".lock-br");
        if (tlBr) tl.fromTo(tlBr, { x: -16, y: -16, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.55, ease: "power3.out" }, 0.2);
        if (trBr) tl.fromTo(trBr, { x: 16, y: -16, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.55, ease: "power3.out" }, 0.2);
        if (blBr) tl.fromTo(blBr, { x: -16, y: 16, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.55, ease: "power3.out" }, 0.2);
        if (brBr) tl.fromTo(brBr, { x: 16, y: 16, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.55, ease: "power3.out" }, 0.2);
      });

      mm.add("(min-width: 768px)", () => {
        gsap.fromTo(
          ".autonomous-col-offset",
          { y: 30 },
          {
            y: -30,
            ease: "none",
            scrollTrigger: {
              trigger: ".autonomous-grid",
              start: "top bottom",
              end: "bottom top",
              scrub: 1.05,
            },
          }
        );
      });

      gsap.utils.toArray(".venture-item").forEach((row) => {
        const line = row.querySelector(".venture-line");
        const num = row.querySelector(".venture-num");
        const body = row.querySelectorAll(".venture-body");

        const rowTl = gsap.timeline({
          scrollTrigger: {
            trigger: row,
            start: "top 82%",
            toggleActions: "play none none reverse",
            onEnter: () => row.classList.add("is-active"),
            onLeaveBack: () => row.classList.remove("is-active"),
          },
        });

        if (line) {
          rowTl.fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 0.95, ease: "expo.out" }, 0);
        }
        if (num) {
          rowTl.fromTo(num, { x: -30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.85, ease: "power4.out" }, 0.08);
        }
        if (body.length) {
          rowTl.fromTo(
            body,
            { y: 36, opacity: 0, rotateX: 22, transformPerspective: 1000 },
            {
              y: 0,
              opacity: 1,
              rotateX: 0,
              stagger: 0.09,
              duration: 0.9,
              ease: "power4.out",
            },
            0.12
          );
        }
      });

      // ================================================================
      // CHAPTER 07 — DISCIPLINE, PURSUIT & IMAX SOLAR-ECLIPSE FINALE
      // ================================================================
      gsap.fromTo(
        ".chess-card",
        {
          x: -52,
          z: -60,
          rotateY: 18,
          rotateX: 10,
          opacity: 0,
          clipPath: "inset(0 16% 0 0)",
          transformPerspective: 1100,
        },
        {
          x: 0,
          z: 0,
          rotateY: 0,
          rotateX: 0,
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
        {
          x: 52,
          z: -60,
          rotateY: -18,
          rotateX: 10,
          opacity: 0,
          clipPath: "inset(0 0 0 16%)",
          transformPerspective: 1100,
        },
        {
          x: 0,
          z: 0,
          rotateY: 0,
          rotateX: 0,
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
        ".badminton-arc-path",
        { strokeDashoffset: 440 },
        {
          strokeDashoffset: 0,
          ease: "none",
          scrollTrigger: {
            trigger: ".badminton-card",
            start: "top 92%",
            end: "top 38%",
            scrub: 0.7,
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
        {
          y: 52,
          z: -60,
          opacity: 0,
          rotateY: -20,
          rotateX: 14,
          clipPath: "inset(0 0 16% 0)",
          transformPerspective: 1100,
        },
        {
          y: 0,
          z: 0,
          opacity: 1,
          rotateY: 0,
          rotateX: 0,
          clipPath: "inset(0 0 0% 0)",
          duration: 0.96,
          stagger: 0.13,
          ease: "expo.out",
          scrollTrigger: {
            trigger: ".trio-grid",
            start: "top 85%",
            toggleActions: "play none none reverse",
          },
        }
      );

      // Solar-Eclipse Finale Convergence + 3D Orbital Rings + Lens Sweep
      const finaleTl = gsap.timeline({
        scrollTrigger: {
          trigger: ".finale-block",
          start: "top 88%",
          end: "top 32%",
          scrub: 0.95,
        },
      });

      finaleTl
        .fromTo(
          ".finale-horizon-glow",
          { scale: 0.52, opacity: 0 },
          { scale: 1.25, opacity: 1, ease: "none" },
          0
        )
        .fromTo(
          ".finale-eclipse-ring",
          { scale: 0.68, rotateX: 64, opacity: 0, transformPerspective: 1200 },
          { scale: 1.15, rotateX: 22, opacity: 0.5, stagger: 0.08, ease: "none" },
          0
        )
        .fromTo(
          ".finale-line-left",
          {
            xPercent: -12,
            yPercent: 105,
            rotateX: 48,
            opacity: 0,
            letterSpacing: "0.02em",
            transformPerspective: 1000,
          },
          {
            xPercent: 0,
            yPercent: 0,
            rotateX: 0,
            opacity: 1,
            letterSpacing: "-0.035em",
            ease: "none",
          },
          0
        )
        .fromTo(
          ".finale-line-right",
          {
            xPercent: 12,
            yPercent: 105,
            rotateX: 48,
            opacity: 0,
            letterSpacing: "0.02em",
            transformPerspective: 1000,
          },
          {
            xPercent: 0,
            yPercent: 0,
            rotateX: 0,
            opacity: 1,
            letterSpacing: "-0.035em",
            ease: "none",
          },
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
        { y: 42, opacity: 0, rotateX: 24, transformPerspective: 1000 },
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

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (mounted) ScrollTrigger.refresh();
      });
    }

    return () => {
      mounted = false;
      removePointerListeners();
      mm.revert();
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
      audioEngine.destroy();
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
      default:
        return null;
    }
  };

  const formattedDomainIdx = String(activeDomainIndex + 1).padStart(2, "0");
  const totalDomains = String(profile.domains.categories.length).padStart(2, "0");

  return (
    <div ref={rootRef} className="relative min-h-screen bg-transparent text-[#F5F5F7]">
      {/* Persistent full-viewport atmospheric 3D stage (lazy-loaded with 2D radial-fog skeleton) */}
      <Suspense fallback={<ObsidianFogFallback />}>
        <AtmosphericStage scrollRef={scrollRef} />
      </Suspense>

      {/* Widescreen anamorphic letterbox bars during Manifesto & Domains */}
      <CinemaLetterbox active={activeChapter === 1 || activeChapter === 4} />

      {/* 3% subtle SVG film-grain overlay */}
      <div className="film-grain-overlay" aria-hidden="true" />

      {/* Non-overlapping tactical reticle cursor + offset contextual badge (pointer:fine only) */}
      <TacticalCursor />

      {/* Top viewport edge: 1.5px crimson reading-progress hairline */}
      <div
        ref={progressBarRef}
        aria-hidden="true"
        className="fixed top-0 right-0 left-0 z-50 h-[1.5px] origin-left scale-x-0 bg-[#DC2626]/85 shadow-[0_0_12px_rgba(220,38,38,0.6)]"
      />

      {/* Minimalist Right-Edge Chapter Navigation Rail (xl+ only) */}
      <ChapterRail
        activeChapter={activeChapter}
        onSelectChapter={handleJumpToChapter}
      />

      {/* Subtle Bottom-Right Live Chapter Telemetry HUD (sm+ only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-6 bottom-6 z-30 hidden items-center gap-2.5 rounded-full border border-white/10 bg-black/65 px-3.5 py-1.5 font-mono-tech text-[9.5px] tracking-[0.24em] text-[#94a3b8] backdrop-blur-md sm:inline-flex"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626] shadow-[0_0_8px_rgba(220,38,38,0.9)]" />
        <span className="text-[#F5F5F7]">
          0{activeChapter + 1}
          <span className="text-[#86868B]"> / 07</span>
        </span>
        <span className="text-white/20">·</span>
        <span className="text-[#F5F5F7]/85">
          {CHAPTER_HUD_LABELS[activeChapter] || "IDENTITY"}
        </span>
      </div>

      {/* Minimalist Fixed HUD Header */}
      <header
        className={`pointer-events-none fixed top-0 right-0 left-0 z-40 flex items-center justify-between px-5 pt-5 pb-5 transition-all duration-500 sm:px-10 lg:px-14 ${
          isScrolled
            ? "header-scrolled-glass"
            : "bg-gradient-to-b from-[#07090d]/88 via-[#07090d]/45 to-transparent pb-8"
        }`}
      >
        <span className="pointer-events-auto inline-flex items-center rounded-full border border-white/10 bg-black/65 px-3 py-1.5 font-mono-tech select-none text-[11px] tracking-[0.28em] text-[#F5F5F7]/90 backdrop-blur-md">
          {profile.monogram}
        </span>

        <button
          type="button"
          data-cursor="AUDIO"
          aria-pressed={audioOn}
          onClick={handleToggleAudio}
          aria-label={
            audioOn
              ? "Mute spatial audio engine"
              : "Enable spatial audio engine"
          }
          className={`pointer-events-auto inline-flex cursor-pointer items-center gap-2.5 rounded-full border px-3.5 py-1.5 font-mono-tech text-[10px] tracking-[0.22em] backdrop-blur-md transition-all duration-300 ${
            audioOn
              ? "border-[#DC2626]/45 bg-[#110909]/85 text-[#F5F5F7] shadow-[0_0_20px_rgba(220,38,38,0.18)]"
              : "border-white/[0.1] bg-[#0A0A0A]/85 text-[#86868B] hover:border-white/[0.22] hover:text-[#F5F5F7]"
          }`}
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
              <span className="eq-bar-1 h-full w-[1.5px] origin-bottom bg-[#DC2626]/95" />
              <span className="eq-bar-2 h-full w-[1.5px] origin-bottom bg-[#F5F5F7]/90" />
              <span className="eq-bar-3 h-full w-[1.5px] origin-bottom bg-[#DC2626]/95" />
            </span>
          )}
        </button>
      </header>

      <main className="relative z-10">
        {/* ================================================================
            CHAPTER 01 — OPENING HERO (RESTING VISUAL LOOK PRESERVED)
            ================================================================ */}
        <section
          data-chapter="0"
          className="chapter-hero relative flex min-h-[100svh] w-full items-center overflow-hidden bg-transparent"
        >
          {/* Dual Cinema Aperture Shutter Blades + Calibration Readout + Laser */}
          <div
            className="shutter-top pointer-events-none fixed top-0 right-0 left-0 z-[70] h-1/2 bg-[#000000]"
            aria-hidden="true"
          />
          <div
            className="shutter-bottom pointer-events-none fixed right-0 bottom-0 left-0 z-[70] h-1/2 bg-[#000000]"
            aria-hidden="true"
          />
          <div
            className="shutter-flash pointer-events-none fixed top-1/2 right-0 left-0 z-[71] h-[1px] origin-center -translate-y-1/2 bg-[#DC2626]/95 shadow-[0_0_22px_rgba(220,38,38,0.9)]"
            aria-hidden="true"
          />
          <span
            ref={shutterCounterRef}
            aria-hidden="true"
            className="shutter-meta font-mono-tech pointer-events-none fixed top-1/2 left-1/2 z-[72] -translate-x-1/2 -translate-y-7 text-[10px] tracking-[0.36em] text-[#F5F5F7]/80"
          >
            S.V.K. // 01
          </span>

          {/* FULL-BLEED CINEMA PORTRAIT PLANE (mix-blend-lighten reveals live 3D stage) */}
          <div className="hero-portrait-handoff pointer-events-none absolute inset-0 z-10 overflow-hidden mix-blend-lighten will-change-transform">
            <div className="hero-portrait-parallax absolute inset-y-0 right-0 flex w-[60%] items-center justify-end sm:w-[68%] lg:inset-0 lg:w-full">
              <div className="hero-portrait-aperture portrait-cinema-dissolve relative h-[54svh] w-full overflow-hidden sm:h-[78svh] lg:h-full">
                <div className="hero-portrait-breathe h-full w-full will-change-transform">
                  <img
                    src={profile.hero.portraitSrc}
                    alt={profile.hero.portraitAlt}
                    className="hero-portrait-img h-full w-full object-cover object-[72%_20%] will-change-transform select-none sm:object-[71%_20%] lg:object-[72%_20%]"
                    draggable="false"
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="portrait-light-sweep pointer-events-none absolute -top-1/2 left-0 h-[220%] w-40 bg-gradient-to-r from-transparent via-white/[0.11] to-transparent"
                />
              </div>
            </div>

            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#07090d]/45 via-transparent to-transparent"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#07090d]/85 via-[#07090d]/25 to-transparent"
            />
          </div>

          {/* Floating 3D-tilted Holographic Coordinate Ring behind Hero Copy */}
          <svg
            aria-hidden="true"
            viewBox="0 0 420 420"
            className="hero-holo-ring pointer-events-none absolute top-1/2 left-[-6%] z-10 h-[340px] w-[340px] -translate-y-1/2 opacity-45 sm:left-[2%] sm:h-[460px] sm:w-[460px] lg:left-[4%] lg:h-[560px] lg:w-[560px]"
          >
            <circle cx="210" cy="210" r="198" fill="none" stroke="rgba(148,163,184,0.32)" strokeWidth="1" strokeDasharray="4 10" />
            <circle cx="210" cy="210" r="168" fill="none" stroke="rgba(220,38,38,0.42)" strokeWidth="1.2" strokeDasharray="42 28 8 28" />
            <line x1="210" y1="12" x2="210" y2="34" stroke="rgba(220,38,38,0.85)" strokeWidth="1.5" />
            <line x1="210" y1="386" x2="210" y2="408" stroke="rgba(248,250,252,0.45)" strokeWidth="1.2" />
            <circle cx="378" cy="210" r="3" fill="#DC2626" />
          </svg>

          {/* LEFT TYPOGRAPHY PLANE */}
          <div className="relative z-20 mx-auto w-full max-w-[1380px] px-5 sm:px-10 lg:px-14">
            <div className="hero-copy-parallax perspective-1200 w-[56%] max-w-[235px] will-change-transform sm:w-[56%] sm:max-w-[440px] lg:w-[58%] lg:max-w-none">
              <div className="hero-eyebrow-layer will-change-transform">
                <p className="hero-eyebrow font-mono-tech whitespace-nowrap text-[8px] tracking-[0.14em] text-[#9A9AA0] sm:text-[10.5px] sm:tracking-[0.26em] lg:text-[11px]">
                  <ScrambleText text={profile.hero.eyebrow} delayMs={580} durationMs={920} />
                </p>
              </div>

              <div className="hero-title-layer relative will-change-transform">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-x-28 -inset-y-20 -z-10 bg-[radial-gradient(ellipse_58%_50%_at_50%_50%,rgba(7,9,13,0.76)_0%,rgba(7,9,13,0.34)_48%,rgba(7,9,13,0)_76%)]"
                />
                <h1
                  className="hero-h1-desktop font-display mt-5 hidden whitespace-nowrap font-bold tracking-[-0.03em] text-[#F5F5F7] [text-shadow:0_4px_24px_rgba(0,0,0,0.85)] lg:block"
                  style={{ fontSize: "clamp(2.35rem, 4.15vw, 4.55rem)", lineHeight: 1.02 }}
                >
                  <KineticChars text={profile.hero.fullName} hoverInteractive />
                </h1>

                <h1 className="font-display mt-3 text-[clamp(1.6rem,7vw,3rem)] font-bold leading-[0.98] tracking-[-0.03em] text-[#F5F5F7] [text-shadow:0_2px_18px_rgba(0,0,0,0.85)] lg:hidden">
                  <span className="block whitespace-nowrap">
                    <KineticChars text={profile.hero.firstName} />
                  </span>
                  <span className="block whitespace-nowrap">
                    <KineticChars text={profile.hero.lastName} />
                  </span>
                </h1>
              </div>

              <div className="hero-sub-layer will-change-transform">
                <div
                  aria-hidden="true"
                  className="hero-crimson-rule relative mt-4 h-[1.5px] w-10 origin-left overflow-hidden bg-[#DC2626]/85 sm:mt-5 sm:w-14 lg:mt-6 lg:w-16"
                >
                  <span className="hero-glint-sweep absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/95 to-transparent" />
                </div>

                <p className="mt-4 text-[11px] leading-snug font-normal text-[#F5F5F7]/80 [text-shadow:0_2px_16px_rgba(0,0,0,0.92)] sm:mt-5 sm:text-sm lg:mt-6 lg:text-[17px] lg:text-[#C8C8CE]">
                  {headlineWords.map((word, idx) => (
                    <span key={`${word}-${idx}`} className="inline-block">
                      <span className="hero-head-word inline-block will-change-transform">
                        {word}
                      </span>
                      {idx < headlineWords.length - 1 ? "\u00A0" : ""}
                    </span>
                  ))}
                </p>

                <p className="hero-tagline font-mono-tech mt-4 text-[9px] tracking-[0.2em] text-[#F5F5F7]/92 [text-shadow:0_2px_14px_rgba(0,0,0,0.92)] sm:mt-5 sm:text-[11px] sm:tracking-[0.26em] lg:mt-6 lg:text-xs">
                  {profile.hero.tagline}
                </p>
              </div>
            </div>
          </div>

          {/* Scroll cue hairline */}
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
            CHAPTER 02 — IMAX MANIFESTO (3D MERIDIAN ORB + SHOCKWAVE)
            ================================================================ */}
        <section
          data-chapter="1"
          className="chapter-manifesto relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#07090d]/22 px-6 py-24 sm:px-10 lg:px-14"
        >
          {/* 3D Geodesic Meridian Sphere synced to Manifesto scroll progress */}
          <ManifestoOrbCanvas progressRef={manifestoProgressRef} />

          {/* Dual Concentric Radial Crimson + Cool-Slate Shockwaves at Manifesto Climax */}
          {manifestoShockKey > 0 && (
            <>
              <div
                key={`shock-a-${manifestoShockKey}`}
                aria-hidden="true"
                className="manifesto-shockwave pointer-events-none absolute h-[280px] w-[280px] rounded-full border border-[#DC2626]/80 shadow-[0_0_44px_rgba(220,38,38,0.42)] sm:h-[420px] sm:w-[420px]"
              />
              <div
                key={`shock-b-${manifestoShockKey}`}
                aria-hidden="true"
                className="manifesto-shockwave-outer pointer-events-none absolute h-[320px] w-[320px] rounded-full border border-[#94a3b8]/40 sm:h-[480px] sm:w-[480px]"
              />
            </>
          )}

          {/* 3 Concentric Counter-Rotating Precision Aperture Rings */}
          <svg
            aria-hidden="true"
            viewBox="0 0 600 600"
            className="manifesto-ring-outer pointer-events-none absolute h-[380px] w-[380px] will-change-transform sm:h-[560px] sm:w-[560px] lg:h-[720px] lg:w-[720px]"
          >
            <circle cx="300" cy="300" r="286" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="3 10" />
            <line x1="300" y1="4" x2="300" y2="26" stroke="rgba(220,38,38,0.65)" strokeWidth="1.2" />
            <line x1="300" y1="574" x2="300" y2="596" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
          </svg>

          <svg
            aria-hidden="true"
            viewBox="0 0 600 600"
            className="manifesto-ring-mid pointer-events-none absolute h-[300px] w-[300px] will-change-transform sm:h-[440px] sm:w-[440px] lg:h-[560px] lg:w-[560px]"
          >
            <circle cx="300" cy="300" r="268" fill="none" stroke="rgba(220,38,38,0.22)" strokeWidth="1" strokeDasharray="28 60 6 40" />
            <circle cx="300" cy="32" r="2.8" fill="rgba(220,38,38,0.75)" />
            <circle cx="300" cy="568" r="2" fill="rgba(245,245,247,0.45)" />
          </svg>

          <svg
            aria-hidden="true"
            viewBox="0 0 600 600"
            className="manifesto-ring-inner pointer-events-none absolute h-[220px] w-[220px] will-change-transform sm:h-[320px] sm:w-[320px] lg:h-[410px] lg:w-[410px]"
          >
            <circle cx="300" cy="300" r="250" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="0.9" />
            <line x1="16" y1="300" x2="46" y2="300" stroke="rgba(255,255,255,0.2)" strokeWidth="0.9" />
            <line x1="554" y1="300" x2="584" y2="300" stroke="rgba(255,255,255,0.2)" strokeWidth="0.9" />
          </svg>

          <div
            aria-hidden="true"
            className="manifesto-halo pointer-events-none absolute h-[620px] w-[620px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.06)_0%,rgba(220,38,38,0.036)_42%,transparent_72%)]"
          />

          <div
            aria-hidden="true"
            className="manifesto-watermark font-display text-stroke-ghost pointer-events-none absolute text-[clamp(4.5rem,13vw,13rem)] font-extrabold whitespace-nowrap tracking-[-0.04em] select-none"
          >
            BUILD WHAT&apos;S NEXT
          </div>

          <div className="manifesto-stage-inner relative z-10 mx-auto max-w-4xl px-2 py-12 text-center will-change-transform sm:px-8">
            <span aria-hidden="true" className="manifesto-bracket pointer-events-none absolute top-0 left-0 h-5 w-5 border-t border-l border-white/25" />
            <span aria-hidden="true" className="manifesto-bracket pointer-events-none absolute top-0 right-0 h-5 w-5 border-t border-r border-white/25" />
            <span aria-hidden="true" className="manifesto-bracket pointer-events-none absolute bottom-0 left-0 h-5 w-5 border-b border-l border-white/25" />
            <span aria-hidden="true" className="manifesto-bracket pointer-events-none absolute right-0 bottom-0 h-5 w-5 border-r border-b border-white/25" />

            <div className="mx-auto mb-10 flex max-w-xs items-center justify-center gap-4">
              <div className="manifesto-rule h-[1px] flex-1 origin-right bg-white/[0.16]" />
              <span className="font-mono-tech text-[9px] tracking-[0.32em] text-[#86868B]">
                MANIFESTO
              </span>
              <div className="manifesto-rule h-[1px] flex-1 origin-left bg-white/[0.16]" />
            </div>

            <blockquote className="font-display text-[clamp(1.7rem,3.75vw,3.55rem)] font-semibold leading-[1.24] tracking-[-0.02em]">
              <span className="manifesto-word inline-block text-[#242429]">“</span>
              {manifestoLeadWords.map((word, idx) => (
                <span key={`${word}-${idx}`} className="inline-block">
                  <span className="manifesto-word inline-block will-change-transform text-[#242429]">
                    {word}
                  </span>
                  {"\u00A0"}
                </span>
              ))}
              <span className="manifesto-climax-wrap relative inline-block pb-1.5 whitespace-nowrap will-change-transform">
                <span className="manifesto-word inline-block will-change-transform text-[#242429]">
                  {manifestoEndPhrase}”
                </span>
                <span
                  aria-hidden="true"
                  className="manifesto-underline absolute right-0 bottom-0 left-0 h-[2.5px] origin-left scale-x-0 bg-[#DC2626] shadow-[0_0_22px_rgba(220,38,38,0.92)]"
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
            CHAPTER 03 — ACADEMIC BLUEPRINT & LUMINOUS ENERGY SPINE
            ================================================================ */}
        <section
          data-chapter="2"
          className="relative overflow-x-clip bg-[#07090d]/28 px-6 pt-32 pb-20 sm:px-10 lg:px-14 lg:pt-40"
        >
          <div className="chapter-rule absolute top-0 right-0 left-0 h-[1px] origin-left bg-white/[0.08]" />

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
              {/* Left Sticky Institutional Monolith with Orbit Beam */}
              <div className="lg:col-span-5">
                <div className="lg:sticky lg:top-28">
                  <SpotlightCard orbitBorder className="edu-card overflow-hidden">
                    {/* Specular flash sheen when active biography index advances */}
                    <div
                      key={activeBioIdx}
                      aria-hidden="true"
                      className="milestone-flash-sweep pointer-events-none absolute -top-1/2 left-0 h-[220%] w-24 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent"
                    />

                    {/* Vertical Crimson Progress Rail hugging card edge */}
                    <div
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 left-0 w-[2px] bg-white/[0.05]"
                    >
                      <div className="edu-meter h-full w-full origin-top scale-y-0 bg-[#DC2626] shadow-[0_0_12px_rgba(220,38,38,0.7)]" />
                    </div>

                    <div className="p-8 sm:p-10">
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-mono-tech text-[10px] tracking-[0.26em] text-[#86868B]">
                          INSTITUTIONAL RECORD
                        </span>
                        <span className="font-mono-tech text-[10px] tracking-[0.2em] text-[#DC2626]">
                          0{activeBioIdx + 1} / 0{profile.academic.biography.length}
                        </span>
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

                      <div className="mt-6 flex items-center gap-2 border-t border-white/[0.06] pt-5">
                        {profile.academic.biography.map((_, i) => (
                          <span
                            key={i}
                            className={`h-[2px] flex-1 rounded-full transition-all duration-500 ${
                              i === activeBioIdx
                                ? "bg-[#DC2626] shadow-[0_0_8px_rgba(220,38,38,0.65)]"
                                : i < activeBioIdx
                                ? "bg-white/40"
                                : "bg-white/10"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </SpotlightCard>
                </div>
              </div>

              {/* Right — Biography with Continuous Scroll-Drawn Energy Spine */}
              <div className="bio-column relative space-y-12 pl-6 sm:pl-9 lg:col-span-7">
                {/* Continuous Vertical Spine Track */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3 bottom-3 left-1.5 w-[1px] bg-white/[0.08]"
                >
                  <div className="bio-spine-fill h-full w-full origin-top scale-y-0 bg-gradient-to-b from-[#DC2626]/90 via-[#DC2626] to-[#F5F5F7]/80 shadow-[0_0_12px_rgba(220,38,38,0.75)]" />
                </div>

                {profile.academic.biography.map((paragraph, idx) => (
                  <div
                    key={idx}
                    className="bio-block relative grid origin-left grid-cols-1 gap-3 will-change-transform sm:grid-cols-12 sm:gap-6"
                  >
                    {/* Glowing milestone ring anchored to vertical spine */}
                    <span
                      aria-hidden="true"
                      className={`absolute top-2.5 -left-[23px] h-2.5 w-2.5 rounded-full border transition-all duration-500 sm:-left-[35px] ${
                        idx === activeBioIdx
                          ? "scale-125 border-[#DC2626] bg-[#DC2626] shadow-[0_0_12px_rgba(220,38,38,0.9)]"
                          : idx < activeBioIdx
                          ? "border-white/60 bg-white/40"
                          : "border-white/20 bg-black"
                      }`}
                    />
                    <div className="flex flex-col gap-2 pt-2 sm:col-span-2">
                      <span className="bio-index font-mono-tech text-[11px] tracking-[0.24em] text-[#2D2D32]">
                        0{idx + 1} //
                      </span>
                      <span
                        aria-hidden="true"
                        className="bio-micro-bar h-[1px] w-8 origin-left scale-x-0 bg-[#DC2626]"
                      />
                    </div>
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

          {/* Interactive Dual Opposing Velocity-Skewed Kinetic Ribbons */}
          <div className="relative mt-28 space-y-3 overflow-x-clip py-8">
            <div className="chapter-rule absolute top-0 right-0 left-0 h-[1px] origin-left bg-white/[0.08]" />
            <div className="chapter-rule absolute right-0 bottom-0 left-0 h-[1px] origin-right bg-white/[0.08]" />

            <div
              ref={marqueeTopRef}
              onMouseEnter={() => {
                marqueeTopHoverRef.current = true;
              }}
              onMouseLeave={() => {
                marqueeTopHoverRef.current = false;
              }}
              className="flex w-max items-center will-change-transform"
            >
              {[...profile.academic.interests, ...profile.academic.interests].map(
                (item, index) => (
                  <span
                    key={`top-${item}-${index}`}
                    onMouseEnter={() => audioEngine.playHoverTick()}
                    className="font-display inline-flex cursor-default items-center text-lg font-semibold tracking-[0.04em] whitespace-nowrap text-[#F5F5F7]/80 uppercase transition-colors duration-300 hover:text-[#DC2626] sm:text-2xl"
                  >
                    <span>{item}</span>
                    <span className="mx-7 text-[#DC2626]">·</span>
                  </span>
                )
              )}
            </div>

            <div
              ref={marqueeBottomRef}
              onMouseEnter={() => {
                marqueeBotHoverRef.current = true;
              }}
              onMouseLeave={() => {
                marqueeBotHoverRef.current = false;
              }}
              className="flex w-max items-center will-change-transform"
            >
              {[
                ...profile.academic.interests.slice().reverse(),
                ...profile.academic.interests.slice().reverse(),
              ].map((item, index) => (
                <span
                  key={`bot-${item}-${index}`}
                  onMouseEnter={() => audioEngine.playHoverTick()}
                  className="font-mono-tech inline-flex cursor-default items-center text-[11px] tracking-[0.26em] whitespace-nowrap text-[#86868B] uppercase transition-colors duration-300 hover:text-[#F5F5F7]"
                >
                  <span>{item}</span>
                  <span className="mx-6 text-white/20">/</span>
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            CHAPTER 04 — HONOURS VAULT & 3D CERTIFICATE VITRINE SHOWCASE
            ================================================================ */}
        <section
          data-chapter="3"
          className="relative overflow-x-clip bg-[#07090d]/24 px-6 py-32 sm:px-10 lg:px-14 lg:py-40"
        >
          {/* Twin volumetric diagonal museum spotlight cones swaying softly */}
          <div
            aria-hidden="true"
            className="vault-spotlight-left pointer-events-none absolute top-0 left-[14%] h-[560px] w-[260px]"
          />
          <div
            aria-hidden="true"
            className="vault-spotlight-right pointer-events-none absolute top-0 right-[14%] h-[560px] w-[260px]"
          />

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

            {/* Vault Shutter Stage — Single Merged Flagship YIP 6.0 Certificate Showcase */}
            <div className="vault-stage relative mt-14 overflow-hidden rounded-2xl">
              <div
                aria-hidden="true"
                className="vault-door-left pointer-events-none absolute inset-y-0 left-0 z-20 w-1/2 border-r border-white/[0.08] bg-[#050506]"
              />
              <div
                aria-hidden="true"
                className="vault-door-right pointer-events-none absolute inset-y-0 right-0 z-20 w-1/2 border-l border-white/[0.08] bg-[#050506]"
              />
              <div
                aria-hidden="true"
                className="vault-seam pointer-events-none absolute inset-y-0 left-1/2 z-30 w-[1.5px] -translate-x-1/2 origin-center bg-[#DC2626] shadow-[0_0_24px_rgba(220,38,38,0.9)]"
              />

              {/* Flagship Distinction Monolith with Orbiting Perimeter Beam & Official Certificate Vitrine */}
              <div
                ref={flagshipCardRef}
                onMouseMove={handleFlagshipMove}
                onMouseLeave={handleFlagshipLeave}
                style={{ "--vx": "50%", "--vy": "50%" }}
                className="flagship-card group relative overflow-hidden rounded-2xl border border-white/[0.11] bg-[#0A0B0F]/92 p-7 backdrop-blur-md will-change-transform sm:p-11 lg:p-14"
              >
                <div
                  aria-hidden="true"
                  className="orbit-beam-border pointer-events-none absolute -inset-px rounded-2xl"
                />
                <div
                  aria-hidden="true"
                  className="vault-caustic pointer-events-none absolute inset-0"
                />
                <div
                  aria-hidden="true"
                  className="flagship-laser absolute top-0 right-0 left-0 h-[1.5px] origin-left bg-[#DC2626] shadow-[0_0_16px_rgba(220,38,38,0.75)]"
                />
                <div
                  aria-hidden="true"
                  className="flagship-sheen pointer-events-none absolute -top-1/2 left-0 h-[220%] w-40 rotate-[24deg] bg-gradient-to-r from-transparent via-white/[0.06] to-transparent"
                />

                <div
                  ref={watermarkRef}
                  aria-hidden="true"
                  className="yip-watermark font-display pointer-events-none absolute -right-4 -bottom-10 text-[7rem] font-extrabold leading-none tracking-[-0.04em] text-white/[0.035] will-change-transform select-none sm:text-[11.5rem] lg:text-[15rem]"
                >
                  {profile.honours.flagship.watermark}
                </div>

                <div className="relative z-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
                  {/* Left Editorial Dossier + Integrated Holographic Verification Seal */}
                  <div className="flex flex-col justify-between lg:col-span-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="inline-flex items-center gap-2.5 rounded-full border border-white/[0.12] bg-[#11131A] px-4 py-1.5">
                          <span className="relative flex h-2 w-2 items-center justify-center">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#DC2626] opacity-75" />
                            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                          </span>
                          <span className="font-mono-tech text-[10px] tracking-[0.24em] text-[#F5F5F7]">
                            {profile.honours.flagship.badge}
                          </span>
                        </div>
                        <span className="font-mono-tech text-[10px] tracking-[0.22em] text-[#94a3b8]">
                          {profile.honours.flagship.date}
                        </span>
                      </div>

                      <h2 className="font-display mt-7 text-3xl font-bold leading-[1.06] tracking-[-0.025em] text-[#F5F5F7] sm:text-4xl xl:text-[2.85rem]">
                        {profile.honours.flagship.title}
                      </h2>

                      <p className="mt-5 text-sm leading-relaxed text-[#9A9AA4] sm:text-base">
                        {profile.honours.flagship.description}
                      </p>

                      {/* Official Credential Telemetry Plate */}
                      <div className="mt-7 grid grid-cols-1 gap-3 border-t border-white/[0.08] pt-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                        <div className="rounded-lg border border-white/[0.07] bg-black/45 px-3.5 py-3">
                          <p className="font-mono-tech text-[9px] tracking-[0.22em] text-[#86868B] uppercase">
                            ISSUING COUNCIL
                          </p>
                          <p className="mt-1.5 text-xs font-medium text-[#F5F5F7]">
                            {profile.honours.flagship.issuer}
                          </p>
                        </div>
                        <div className="rounded-lg border border-white/[0.07] bg-black/45 px-3.5 py-3">
                          <p className="font-mono-tech text-[9px] tracking-[0.22em] text-[#86868B] uppercase">
                            PROGRAMME · IDEA ID
                          </p>
                          <p className="mt-1.5 font-mono-tech text-xs text-[#F5F5F7]">
                            {profile.honours.flagship.programme}{" "}
                            <span className="text-[#DC2626]">
                              #{profile.honours.flagship.ideaId}
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Clean Official Verification Strip + Fullscreen Certificate Trigger */}
                    <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-6">
                      <div className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 rounded-full bg-[#DC2626] animate-pulse shadow-[0_0_10px_rgba(220,38,38,0.85)]"
                        />
                        <span className="font-mono-tech text-[10px] tracking-[0.22em] text-[#F5F5F7]/90">
                          OFFICIAL K-DISC CREDENTIAL · VERIFIED
                        </span>
                      </div>

                      <button
                        type="button"
                        data-cursor="INSPECT"
                        onClick={() => {
                          audioEngine.playClickSnap();
                          openLightbox(profile.honours.flagship);
                        }}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.16] bg-[#11131A]/90 px-4 py-2 font-mono-tech text-[10px] tracking-[0.2em] text-[#F5F5F7] transition-all duration-300 hover:border-[#DC2626]/70 hover:bg-[#170b0d] hover:text-white"
                      >
                        <span>INSPECT FULL CERTIFICATE</span>
                        <Maximize2 className="h-3 w-3 text-[#DC2626]" />
                      </button>
                    </div>
                  </div>

                  {/* Right Museum-Grade 3D Interactive Certificate Vitrine */}
                  <div className="lg:col-span-7">
                    <CertificateVitrine
                      image={profile.honours.flagship.image}
                      title={`${profile.honours.flagship.title} — State-Level Winner Certificate`}
                      metaLabel={`OFFICIAL CERTIFICATE · IDEA ID ${profile.honours.flagship.ideaId} · ${profile.honours.flagship.date}`}
                      onInspect={() => openLightbox(profile.honours.flagship)}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Credential Archive Exhibition Plate (rendered only when additional credentials exist) */}
            {profile.honours.archive.length > 0 && (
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
                      reticle
                      cursorLabel={hasImage ? "INSPECT" : undefined}
                      className={`archive-card p-7 sm:p-10 ${
                        hasImage ? "cursor-pointer" : ""
                      }`}
                    >
                      <div
                        onClick={() => {
                          if (hasImage) {
                            audioEngine.playClickSnap();
                            openLightbox(item);
                          }
                        }}
                        role={hasImage ? "button" : undefined}
                        tabIndex={hasImage ? 0 : undefined}
                        onKeyDown={(e) => {
                          if (hasImage && (e.key === "Enter" || e.key === " ")) {
                            e.preventDefault();
                            audioEngine.playClickSnap();
                            openLightbox(item);
                          }
                        }}
                        className={`flex h-full flex-col justify-between gap-8 ${
                          isSingle ? "lg:flex-row lg:items-center lg:gap-12" : ""
                        }`}
                      >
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
                            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/[0.15] bg-[#0A0A0A]">
                              <Award className="h-5 w-5 text-[#F5F5F7]/85" />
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
            )}
          </div>
        </section>

        {/* ================================================================
            CHAPTER 05 — DOMAINS 3D CURVED RUNWAY & MOBILE STICKY DECK
            ================================================================ */}
        <section
          data-chapter="4"
          className="chapter-domains relative overflow-x-clip bg-[#07090d]/26 py-24 lg:flex lg:min-h-screen lg:flex-col lg:justify-center lg:pt-24 lg:pb-10"
        >
          <div className="chapter-rule absolute top-0 right-0 left-0 h-[1px] origin-left bg-white/[0.08]" />

          <div
            aria-hidden="true"
            className="domains-bg-word font-display text-stroke-ghost pointer-events-none absolute top-1/2 left-0 hidden -translate-y-1/2 text-[16vw] font-extrabold whitespace-nowrap tracking-[-0.04em] opacity-60 select-none lg:block"
          >
            DOMAINS
          </div>

          <div className="relative z-10 mx-auto w-full max-w-[1380px] px-6 sm:px-10 lg:px-14">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p className="reveal-up font-mono-tech text-[11px] tracking-[0.28em] text-[#86868B]">
                  {profile.domains.eyebrow}
                </p>
                <p className="reveal-up mt-3 text-base leading-relaxed text-[#86868B] sm:text-lg">
                  {profile.domains.subtitle}
                </p>
              </div>

              {/* Desktop Active Domain Counter, Live Title & Jump Dots */}
              <div className="hidden flex-col items-end gap-2.5 lg:flex">
                <span className="font-mono-tech text-[10px] tracking-[0.24em] text-[#DC2626] uppercase">
                  {activeDomainObj?.title}
                </span>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    {profile.domains.categories.map((cat, idx) => {
                      const active = idx === activeDomainIndex;
                      return (
                        <button
                          key={cat.index}
                          type="button"
                          data-cursor="JUMP"
                          onClick={() => handleJumpToDomain(idx)}
                          aria-label={`Jump to domain ${cat.index}: ${cat.title}`}
                          aria-current={active ? "true" : undefined}
                          className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                            active
                              ? "w-5 bg-[#DC2626] shadow-[0_0_8px_rgba(220,38,38,0.85)]"
                              : "w-1.5 bg-white/25 hover:bg-white/60"
                          }`}
                        />
                      );
                    })}
                  </div>
                  <span className="font-mono-tech text-xs tracking-[0.26em] text-[#F5F5F7]">
                    {formattedDomainIdx}
                    <span className="text-[#86868B]"> / {totalDomains}</span>
                  </span>
                </div>
                <div className="relative h-[1.5px] w-48 overflow-visible bg-white/[0.1]">
                  <div
                    ref={domainsProgressRef}
                    className="relative h-full w-full origin-left scale-x-0 bg-[#DC2626]"
                  >
                    <span className="absolute top-1/2 right-0 h-1.5 w-1.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F5F5F7] shadow-[0_0_8px_rgba(220,38,38,0.95)]" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-12 px-6 sm:px-10 lg:mt-14 lg:px-14">
            <div
              ref={domainsTrackRef}
              className="flex flex-col gap-6 will-change-transform lg:w-max lg:flex-row lg:gap-8"
            >
              {profile.domains.categories.map((cat, cIdx) => {
                const isCentered = cIdx === activeDomainIndex;
                return (
                  <div
                    key={cat.index}
                    style={{ top: `calc(4.75rem + ${cIdx * 10}px)` }}
                    className="domain-panel sticky w-full will-change-transform lg:static lg:w-[490px] lg:shrink-0"
                  >
                    <SpotlightCard
                      reticle
                      active={isCentered}
                      className="monolith-shadow relative h-full overflow-hidden lg:min-h-[410px]"
                    >
                      {/* Active crimson top laser bar hugging card edge */}
                      <div
                        aria-hidden="true"
                        className={`absolute top-0 right-0 left-0 h-[1.5px] origin-left bg-[#DC2626] transition-transform duration-500 ${
                          isCentered
                            ? "scale-x-100 shadow-[0_0_14px_rgba(220,38,38,0.85)]"
                            : "scale-x-0"
                        }`}
                      />
                      <div
                        aria-hidden="true"
                        className="domain-ghost-num font-display text-stroke-ghost pointer-events-none absolute -right-3 -bottom-8 text-[9.5rem] font-extrabold leading-none select-none"
                      >
                        {cat.index}
                      </div>

                      <div className="relative z-10 flex h-full flex-col justify-between p-6 sm:p-10">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-mono-tech text-[10px] tracking-[0.26em] text-[#86868B]">
                              DOMAIN // {cat.index}
                            </span>
                            <span
                              className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
                                isCentered ? "bg-[#DC2626]" : "bg-white/20 group-hover:bg-[#DC2626]"
                              }`}
                            />
                          </div>

                          <h3 className="font-display mt-5 text-2xl font-bold tracking-[-0.02em] text-[#F5F5F7] sm:text-3xl">
                            {cat.title}
                          </h3>

                          <div className="mt-6 flex flex-wrap gap-2">
                            {cat.items.map((skill) => (
                              <span
                                key={skill}
                                onMouseEnter={() => audioEngine.playHoverTick()}
                                className="cursor-default rounded-md border border-white/[0.08] bg-[#111111]/88 px-3 py-1.5 font-mono-tech text-[11px] text-[#F5F5F7]/88 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#DC2626]/50 hover:text-white"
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
                );
              })}
            </div>
          </div>
        </section>

        {/* ================================================================
            CHAPTER 06 — AUTONOMOUS COMMAND & VENTURE CURTAIN ROWS
            ================================================================ */}
        <section data-chapter="5" className="relative overflow-x-clip bg-[#07090d]/28">
          <div className="chapter-rule absolute top-0 right-0 left-0 h-[1px] origin-left bg-white/[0.08]" />

          {/* Part A — Autonomous & Defence Systems */}
          <div className="telemetry-grid-bg telemetry-parallax relative overflow-hidden px-6 py-32 sm:px-10 lg:px-14 lg:py-40">
            <SwarmCanvas />

            <div
              aria-hidden="true"
              className="animate-telemetry-scan pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/22 to-transparent"
            />

            <svg
              aria-hidden="true"
              viewBox="0 0 420 420"
              className="pointer-events-none absolute -top-20 -right-24 h-[380px] w-[380px] opacity-70 sm:h-[460px] sm:w-[460px] lg:right-8 lg:h-[520px] lg:w-[520px]"
            >
              <circle cx="210" cy="210" r="195" fill="none" stroke="rgba(255,255,255,0.045)" strokeWidth="1" />
              <circle cx="210" cy="210" r="138" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" strokeDasharray="3 7" />
              <circle cx="210" cy="210" r="76" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
              <line x1="15" y1="210" x2="405" y2="210" stroke="rgba(255,255,255,0.035)" strokeWidth="1" />
              <line x1="210" y1="15" x2="210" y2="405" stroke="rgba(255,255,255,0.035)" strokeWidth="1" />
              <g className="animate-slow-orbit" style={{ transformOrigin: "210px 210px" }}>
                <line x1="210" y1="210" x2="210" y2="18" stroke="rgba(220,38,38,0.48)" strokeWidth="1" />
                <circle cx="210" cy="76" r="2.5" fill="rgba(220,38,38,0.75)" />
              </g>
            </svg>

            <div className="relative z-10 mx-auto max-w-[1360px]">
              <div className="reveal-up flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="max-w-2xl">
                  <p className="font-mono-tech text-[11px] tracking-[0.28em] text-[#86868B]">
                    {profile.autonomous.eyebrow}
                  </p>
                  <p className="mt-4 text-base leading-relaxed text-[#86868B] sm:text-lg">
                    {profile.autonomous.subtitle}
                  </p>
                </div>
                <span className="font-mono-tech inline-flex w-fit items-center gap-2 rounded-full border border-white/[0.08] bg-black/70 px-3.5 py-1.5 text-[9.5px] tracking-[0.24em] text-[#86868B]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626] shadow-[0_0_8px_rgba(220,38,38,0.9)]" />
                  SWARM SYNC · AUTONOMOUS
                </span>
              </div>

              <div className="autonomous-grid mt-16 grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
                {profile.autonomous.cards.map((card, idx) => (
                  <div
                    key={card.code}
                    className={idx % 2 === 1 ? "autonomous-col-offset" : ""}
                  >
                    <SpotlightCard className="autonomous-card h-full overflow-hidden">
                      <span aria-hidden="true" className="lock-tl pointer-events-none absolute top-3 left-3 h-3 w-3 border-t border-l border-white/25 transition-colors duration-500 group-hover:border-[#DC2626]/80" />
                      <span aria-hidden="true" className="lock-tr pointer-events-none absolute top-3 right-3 h-3 w-3 border-t border-r border-white/25 transition-colors duration-500 group-hover:border-[#DC2626]/80" />
                      <span aria-hidden="true" className="lock-bl pointer-events-none absolute bottom-3 left-3 h-3 w-3 border-b border-l border-white/25 transition-colors duration-500 group-hover:border-[#DC2626]/80" />
                      <span aria-hidden="true" className="lock-br pointer-events-none absolute right-3 bottom-3 h-3 w-3 border-r border-b border-white/25 transition-colors duration-500 group-hover:border-[#DC2626]/80" />

                      <div className="p-8 sm:p-11">
                        <div className="flex items-center justify-between gap-4">
                          <span className="inline-flex items-center gap-2 font-mono-tech text-[10px] tracking-[0.26em] text-[#86868B]">
                            <span className="relative flex h-1.5 w-1.5">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#DC2626] opacity-55" />
                              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#DC2626]/85" />
                            </span>
                            {card.code}
                          </span>
                          <AutonomousSchematic index={idx} />
                        </div>
                        <h3 className="font-display mt-5 text-xl font-bold tracking-[-0.015em] text-[#F5F5F7] sm:text-2xl">
                          {card.title}
                        </h3>
                        <p className="mt-4 text-sm leading-relaxed text-[#86868B] sm:text-base">
                          {card.description}
                        </p>
                      </div>
                    </SpotlightCard>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Part B — Venture & Ideation (Kinetic Curtain Rows) */}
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
                    onMouseEnter={() => audioEngine.playHoverTick()}
                    className="venture-item group relative grid grid-cols-1 gap-4 overflow-hidden px-3 py-10 transition-colors duration-500 sm:grid-cols-12 sm:items-baseline sm:gap-8 sm:px-6 sm:py-12"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 origin-bottom scale-y-0 bg-white/[0.03] transition-transform duration-500 ease-out group-hover:scale-y-100"
                    />
                    <div className="venture-line absolute top-0 right-0 left-0 h-[1px] origin-left bg-white/[0.09] transition-colors duration-500 group-hover:bg-[#DC2626]/65">
                      <span className="absolute top-1/2 right-0 h-1 w-1 -translate-y-1/2 rounded-full bg-[#DC2626] opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                    </div>

                    <div className="venture-num relative z-10 flex items-center gap-3.5 sm:col-span-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-white/20 transition-all duration-300 group-hover:scale-125 group-hover:bg-[#DC2626]" />
                      <span className="venture-num-fill font-display text-3xl font-bold tracking-[-0.02em] sm:text-4xl">
                        {pillar.number}
                      </span>
                    </div>
                    <h3 className="venture-body font-display relative z-10 inline-flex items-center gap-2 text-xl font-bold tracking-[-0.015em] text-[#F5F5F7] transition-transform duration-500 group-hover:translate-x-2.5 sm:col-span-4 sm:text-2xl">
                      <span>{pillar.title}</span>
                      <ArrowUpRight className="h-4 w-4 shrink-0 -translate-x-1 text-[#DC2626] opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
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
            CHAPTER 07 — DISCIPLINE, PURSUIT & SOLAR-ECLIPSE FINALE
            ================================================================ */}
        <section
          data-chapter="6"
          className="relative overflow-x-clip bg-[#07090d]/26 px-6 pt-32 pb-16 sm:px-10 lg:px-14 lg:pt-40"
        >
          <div className="chapter-rule absolute top-0 right-0 left-0 h-[1px] origin-left bg-white/[0.08]" />

          <div className="mx-auto max-w-[1360px]">
            <p className="reveal-up font-mono-tech text-[11px] tracking-[0.28em] text-[#86868B]">
              {profile.pursuit.eyebrow}
            </p>

            {/* Featured Pair: Autonomous Chess Matrix & Badminton Shuttle Tracer */}
            <div className="featured-pursuit-grid mt-14 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <ChessMatrixCard
                title={profile.pursuit.featured[0].title}
                subtitle={profile.pursuit.featured[0].subtitle}
                description={profile.pursuit.featured[0].description}
              />

              <SpotlightCard className="badminton-card overflow-hidden p-8 sm:p-11">
                <div
                  aria-hidden="true"
                  className="badminton-scroll-sweep pointer-events-none absolute -top-1/2 left-0 h-[220%] w-28 rotate-[28deg] bg-gradient-to-r from-transparent via-white/[0.09] to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-1/2 -left-1/2 h-[220%] w-28 -translate-x-full rotate-[28deg] bg-gradient-to-r from-transparent via-white/[0.12] to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[740%]"
                />
                {/* Scroll-drawn parabolic SVG trajectory + pulsing impact ring */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 400 220"
                  className="pointer-events-none absolute right-0 bottom-0 h-44 w-72 opacity-65 transition-opacity duration-500 group-hover:opacity-95"
                >
                  <path
                    className="badminton-arc-path"
                    d="M 20 205 Q 200 45 386 25"
                    fill="none"
                    stroke="rgba(245,245,247,0.45)"
                    strokeWidth="1.25"
                    strokeDasharray="440"
                    strokeDashoffset="440"
                  />
                  <circle cx="386" cy="25" r="9" fill="none" stroke="rgba(220,38,38,0.6)" strokeWidth="0.9" className="shuttle-impact-ring" />
                  <circle cx="386" cy="25" r="3" fill="#DC2626" />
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

            {/* Supporting Trio with Bespoke Animated Emblems */}
            <div className="trio-grid mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {profile.pursuit.supporting.map((item, idx) => (
                <SpotlightCard key={item.title} className="trio-card p-8">
                  <div className="mb-5 flex items-center justify-between gap-4">
                    <span className="font-mono-tech text-[10px] tracking-[0.24em] text-[#86868B]">
                      0{idx + 3} //
                    </span>
                    <TrioEmblem index={idx} />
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

            {/* IMAX Solar-Eclipse Finale */}
            <div className="finale-block relative mt-36 pt-28">
              <div className="chapter-rule absolute top-0 right-0 left-0 h-[1px] origin-left bg-white/[0.08]" />

              {/* Concentric Eclipse Horizon Rings */}
              <div
                aria-hidden="true"
                className="finale-eclipse-ring pointer-events-none absolute -top-10 left-1/2 h-[320px] w-[320px] -translate-x-1/2 rounded-full border border-white/[0.07] sm:h-[480px] sm:w-[480px]"
              />
              <div
                aria-hidden="true"
                className="finale-eclipse-ring pointer-events-none absolute -top-20 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full border border-[#DC2626]/20 sm:h-[640px] sm:w-[640px]"
              />

              <div
                aria-hidden="true"
                className="finale-horizon-glow pointer-events-none absolute -top-14 left-1/2 h-[360px] w-[760px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(220,38,38,0.14)_0%,rgba(220,38,38,0.035)_44%,transparent_72%)]"
              />

              <p className="reveal-up relative z-10 font-mono-tech text-[11px] tracking-[0.28em] text-[#86868B]">
                {profile.correspondence.eyebrow}
              </p>

              <h2 className="font-display relative z-10 mt-7 text-[clamp(2.45rem,7vw,6.35rem)] font-extrabold leading-[0.96] tracking-[-0.035em] text-[#F5F5F7]">
                <span className="block overflow-hidden">
                  <span className="finale-line-left hero-text-shimmer block will-change-transform">
                    LET&apos;S BUILD
                  </span>
                </span>
                <span className="block overflow-hidden pb-3">
                  <span className="finale-line-right relative inline-block will-change-transform">
                    <span className="hero-text-shimmer inline-block">
                      WHAT&apos;S NEXT.
                    </span>
                    <span
                      aria-hidden="true"
                      className="finale-underline absolute right-0 -bottom-1 left-0 h-[3px] origin-left scale-x-0 bg-[#DC2626] shadow-[0_0_22px_rgba(220,38,38,0.8)]"
                    />
                  </span>
                </span>
              </h2>

              <div className="contact-grid relative z-10 mt-16 grid grid-cols-1 gap-5 md:grid-cols-3">
                {profile.correspondence.links.map((link) => (
                  <SpotlightCard
                    key={link.id}
                    reticle
                    cursorLabel="OPEN"
                    className="contact-card p-6"
                  >
                    <div className="flex h-full flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tech text-[10px] tracking-[0.22em] text-[#86868B] uppercase">
                          {link.label}
                        </span>
                        <div className="flex items-center gap-2">
                          {link.id === "email" && (
                            <CopyBurstButton copied={copied} onCopy={handleCopyEmail} />
                          )}
                          {getLinkIcon(link.id)}
                        </div>
                      </div>

                      <div className="mt-6 flex items-center justify-between gap-2">
                        <a
                          href={link.href}
                          target={link.external ? "_blank" : undefined}
                          rel={link.external ? "noopener noreferrer" : undefined}
                          onClick={() => audioEngine.playClickSnap()}
                          className="inline-flex min-w-0 items-center gap-1.5 text-sm font-medium text-[#F5F5F7] transition-colors hover:text-white"
                        >
                          <span className="truncate">{link.value}</span>
                          <Magnetic strength={0.35}>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#86868B] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#DC2626]" />
                          </Magnetic>
                        </a>
                      </div>
                    </div>
                  </SpotlightCard>
                ))}
              </div>

              <footer className="relative z-10 mt-20 flex flex-col items-start justify-between gap-4 border-t border-white/[0.06] pt-8 sm:flex-row sm:items-center">
                <p className="font-mono-tech text-[11px] tracking-[0.16em] text-[#86868B]">
                  {profile.correspondence.footer}
                </p>
                <div className="flex items-center gap-5">
                  <span className="font-mono-tech inline-flex items-center gap-2 text-[10px] tracking-[0.2em] text-[#86868B]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#86868B]" />
                    PUBLIC DIGITAL MONOGRAPH
                  </span>
                  <Magnetic strength={0.28}>
                    <button
                      type="button"
                      data-cursor="TOP"
                      onClick={handleScrollTop}
                      aria-label="Scroll back to top"
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#0A0A0A] px-3.5 py-1.5 font-mono-tech text-[10px] tracking-[0.22em] text-[#86868B] transition-all duration-300 hover:border-[#DC2626]/55 hover:text-[#F5F5F7]"
                    >
                      <span>TOP</span>
                      <ArrowUp className="h-3 w-3" />
                    </button>
                  </Magnetic>
                </div>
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
          data-lenis-prevent
          onClick={closeLightbox}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 backdrop-blur-md sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-6xl overflow-hidden rounded-2xl border border-white/[0.14] bg-[#090B10]/96 p-4 shadow-[0_32px_100px_rgba(0,0,0,0.92)] sm:p-6"
          >
            {/* Surgical-crimson top accent bar */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 right-0 left-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#DC2626] to-transparent"
            />
            <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono-tech text-[10px] tracking-[0.22em] text-[#86868B] uppercase">
                  {lightboxItem.programme || lightboxItem.category} ·{" "}
                  {lightboxItem.date || lightboxItem.year}
                  {lightboxItem.ideaId ? ` · IDEA ID #${lightboxItem.ideaId}` : ""}
                </p>
                <h3 className="font-display mt-1 text-lg font-semibold text-[#F5F5F7] sm:text-xl">
                  {lightboxItem.title}
                </h3>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  aria-pressed={lightboxZoomed}
                  aria-label={
                    lightboxZoomed
                      ? "Fit certificate to view"
                      : "Zoom certificate to 160 percent"
                  }
                  data-cursor={lightboxZoomed ? "FIT" : "ZOOM"}
                  onClick={() => {
                    audioEngine.playClickSnap();
                    setLightboxZoomed((prev) => !prev);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.14] bg-[#11131A] px-3.5 py-2 font-mono-tech text-[10px] tracking-[0.2em] text-[#F5F5F7] transition-colors hover:border-[#DC2626]/65 hover:text-white"
                >
                  {lightboxZoomed ? (
                    <>
                      <ZoomOut className="h-3.5 w-3.5 text-[#DC2626]" />
                      <span>FIT</span>
                    </>
                  ) : (
                    <>
                      <ZoomIn className="h-3.5 w-3.5 text-[#DC2626]" />
                      <span>ZOOM</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  data-cursor="CLOSE"
                  onClick={closeLightbox}
                  aria-label="Close credential preview"
                  className="cursor-pointer rounded-full border border-white/[0.12] bg-[#111111] p-2 text-[#86868B] transition-colors hover:border-[#DC2626]/60 hover:text-[#F5F5F7]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div
              data-lenis-prevent
              className="max-h-[75vh] overflow-auto rounded-xl border border-white/[0.1] bg-[#050608] p-2 sm:p-4"
            >
              <div
                className={
                  lightboxZoomed
                    ? "w-[155%] max-w-none rounded-lg bg-white p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.8)] sm:w-[145%]"
                    : "mx-auto flex w-fit items-center justify-center rounded-lg bg-white p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.8)]"
                }
              >
                <img
                  src={lightboxItem.image}
                  alt={lightboxItem.title}
                  onClick={() => {
                    audioEngine.playClickSnap();
                    setLightboxZoomed((prev) => !prev);
                  }}
                  className={
                    lightboxZoomed
                      ? "h-auto w-full cursor-zoom-out object-contain select-none"
                      : "max-h-[68vh] w-auto cursor-zoom-in object-contain select-none"
                  }
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
