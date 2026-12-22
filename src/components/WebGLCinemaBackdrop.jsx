import { useEffect, useRef } from "react";
import { acoustics } from "../utils/acoustics";

const VERT_SRC = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;

uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uVelocity;
uniform float uAudio;
uniform float uChapter;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.04;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / max(1.0, uRes.y);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);

  float t = uTime * 0.14;
  float absV = min(abs(uVelocity), 12.0) / 12.0;

  // Domain-warped liquid-obsidian smoke field
  vec2 q = vec2(
    fbm(p * 1.45 + vec2(t * 0.6, -t * 0.3)),
    fbm(p * 1.35 + vec2(-t * 0.4, t * 0.55) + vec2(3.1, 1.7))
  );
  float smoke = fbm(p * 1.65 + q * 1.25 + vec2(t * 0.15, -t * 0.12));

  // Chapter weights (smoothly morphed via uChapter uniform)
  float w0 = max(0.0, 1.0 - abs(uChapter - 0.0));
  float w1 = max(0.0, 1.0 - abs(uChapter - 1.0));
  float w2 = max(0.0, 1.0 - abs(uChapter - 2.0));
  float w3 = max(0.0, 1.0 - abs(uChapter - 3.0));
  float w4 = max(0.0, 1.0 - abs(uChapter - 4.0));
  float w5 = max(0.0, 1.0 - abs(uChapter - 5.0));
  float w6 = max(0.0, 1.0 - abs(uChapter - 6.0));

  vec3 col = vec3(0.0);

  // Subtle base obsidian liquid sheen breathing with audio energy
  float baseSmoke = smoothstep(0.32, 0.85, smoke);
  col += vec3(0.022, 0.022, 0.026) * baseSmoke * (0.75 + uAudio * 0.65);

  // Ch 01 (Hero): Restrained diagonal silver light shaft grazing right portrait side
  if (w0 > 0.001) {
    float shaft = exp(-pow((p.x + p.y * 0.68 - 0.18) * 3.1, 2.0));
    float heroSmoke = smoothstep(0.3, 0.9, smoke);
    col += vec3(0.065, 0.065, 0.072) * shaft * (0.55 + heroSmoke * 0.45) * w0;
  }

  // Ch 02 (Manifesto): Centered radial eclipse corona with pulsing crimson-silver halo
  if (w1 > 0.001) {
    float dist = length(p * vec2(0.88, 1.05));
    float corona = exp(-pow((dist - 0.34) * 5.2, 2.0));
    float pulse = 0.85 + 0.15 * sin(uTime * 1.1) + uAudio * 0.55;
    col += mix(vec3(0.085, 0.085, 0.095), vec3(0.28, 0.032, 0.035), smoothstep(0.18, 0.46, dist))
      * corona * pulse * w1 * 0.95;
  }

  // Ch 03 (Academic): Architectural diagonal silver-slate volumetric shafts gliding with velocity
  if (w2 > 0.001) {
    float band = 0.5 + 0.5 * sin((p.x * 3.4 - p.y * 1.9) + uTime * 0.25 + uVelocity * 0.08);
    float arch = pow(band, 4.0) * (0.55 + 0.45 * smoke);
    col += vec3(0.062, 0.066, 0.078) * arch * w2;
  }

  // Ch 04 (Honours Vault): Diagonal museum-vault spotlight cones with obsidian-crimson sheen
  if (w3 > 0.001) {
    float coneL = exp(-pow((p.x + 0.35 + (uv.y - 1.0) * 0.42) * 3.4, 2.0)) * uv.y;
    float coneR = exp(-pow((p.x - 0.35 - (uv.y - 1.0) * 0.42) * 3.4, 2.0)) * uv.y;
    col += vec3(0.095, 0.09, 0.098) * (coneL + coneR) * w3 * 0.72;
    col += vec3(0.16, 0.02, 0.022) * exp(-length(p * vec2(0.8, 1.4)) * 2.8) * w3 * (0.55 + uAudio * 0.4);
  }

  // Ch 05 (Domains): Horizontal laminar anamorphic light ribbons accelerating with velocity
  if (w4 > 0.001) {
    float ribbon = exp(-pow(p.y * 5.8, 2.0)) * (0.55 + 0.45 * absV);
    float wave = fbm(vec2(p.x * 1.8 - uTime * (0.28 + absV * 0.7), p.y * 5.5));
    col += vec3(0.09, 0.09, 0.10) * ribbon * wave * w4;
    col += vec3(0.24, 0.028, 0.03) * exp(-pow((p.y + 0.18) * 9.0, 2.0)) * wave * w4 * (0.45 + absV * 0.7);
  }

  // Ch 06 (Autonomous & Venture): Tactical obsidian horizon with subtle crimson telemetry pulse
  if (w5 > 0.001) {
    float horizon = exp(-pow((uv.y - 0.34) * 9.5, 2.0));
    float scan = 0.55 + 0.45 * sin(uTime * 1.5);
    col += vec3(0.2, 0.024, 0.026) * horizon * (0.45 + 0.4 * scan + uAudio * 0.45) * w5;
    col += vec3(0.04, 0.042, 0.05) * smoothstep(0.45, 0.9, smoke) * w5;
  }

  // Ch 07 (Finale): Majestic crimson-and-silver solar-eclipse horizon wave
  if (w6 > 0.001) {
    float hDist = length(vec2(p.x * 0.72, (uv.y - 0.02) * 1.9));
    float eclipse = exp(-hDist * 2.1);
    float rim = exp(-pow((hDist - 0.42) * 7.0, 2.0));
    col += vec3(0.26, 0.03, 0.032) * eclipse * (0.78 + 0.22 * sin(uTime * 0.9) + uAudio * 0.55) * w6;
    col += vec3(0.11, 0.11, 0.12) * rim * (0.6 + smoke * 0.4) * w6;
  }

  // Cursor-reactive silk light aura + subtle anamorphic horizontal streak
  float mDist = length(p - m);
  float cursorGlow = exp(-mDist * 3.8) * (0.35 + uAudio * 0.35);
  col += vec3(0.055, 0.055, 0.062) * cursorGlow;
  col += vec3(0.14, 0.018, 0.02) * exp(-abs(p.y - m.y) * 18.0) * exp(-abs(p.x - m.x) * 2.2) * (0.3 + absV * 0.45);

  // Soft studio vignette so edges stay pure obsidian black
  float vig = smoothstep(1.32, 0.25, length(p * vec2(0.86, 1.0)));
  col *= (0.55 + 0.45 * vig);

  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * Pure native WebGL domain-warped liquid-obsidian shader backdrop reacting smoothly
 * to chapter changes, scroll velocity, cursor position, and real-time audio energy.
 * Gracefully returns nothing on reduced motion or unsupported WebGL contexts.
 */
export default function WebGLCinemaBackdrop({ sceneRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let gl = null;
    try {
      gl =
        canvas.getContext("webgl", {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          powerPreference: "low-power",
        }) || canvas.getContext("experimental-webgl");
    } catch {
      return;
    }
    if (!gl) return;

    const compileShader = (type, source) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    let program = null;
    let vs = null;
    let fs = null;
    let buf = null;

    try {
      vs = compileShader(gl.VERTEX_SHADER, VERT_SRC);
      fs = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
      if (!vs || !fs) return;

      program = gl.createProgram();
      if (!program) return;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        return;
      }
      gl.useProgram(program);

      buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );

      const aPos = gl.getAttribLocation(program, "aPos");
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    } catch {
      return;
    }

    const uRes = gl.getUniformLocation(program, "uRes");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uMouse = gl.getUniformLocation(program, "uMouse");
    const uVelocity = gl.getUniformLocation(program, "uVelocity");
    const uAudio = gl.getUniformLocation(program, "uAudio");
    const uChapter = gl.getUniformLocation(program, "uChapter");

    let cssW = window.innerWidth;
    let cssH = window.innerHeight;
    let rafId = null;
    let hidden = document.hidden;
    let startTime = performance.now();

    let smoothChapter = 0;
    let smoothMx = 0.5;
    let smoothMy = 0.5;
    let smoothVel = 0;
    let smoothAudio = 0;

    const resize = () => {
      cssW = window.innerWidth;
      cssH = window.innerHeight;
      const isMobile = cssW < 768;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const scale = isMobile ? 0.5 : 0.65;
      canvas.width = Math.max(1, Math.floor(cssW * scale * dpr));
      canvas.height = Math.max(1, Math.floor(cssH * scale * dpr));
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();

    const onVisibility = () => {
      hidden = document.hidden;
      if (!hidden && rafId === null) {
        rafId = requestAnimationFrame(render);
      }
    };

    const render = (now) => {
      if (hidden) {
        rafId = null;
        return;
      }

      const s = sceneRef?.current;
      const targetCh = s?.chapter ?? 0;
      const targetMx = s?.pointerActive ? s.pointerX / Math.max(1, cssW) : 0.5;
      const targetMy = s?.pointerActive ? 1.0 - s.pointerY / Math.max(1, cssH) : 0.5;
      const targetVel = s?.velocity ?? 0;
      const targetAudio = acoustics.getEnergy();

      smoothChapter += (targetCh - smoothChapter) * 0.045;
      smoothMx += (targetMx - smoothMx) * 0.06;
      smoothMy += (targetMy - smoothMy) * 0.06;
      smoothVel += (targetVel - smoothVel) * 0.09;
      smoothAudio += (targetAudio - smoothAudio) * 0.14;

      const elapsed = (now - startTime) * 0.001;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uMouse, smoothMx, smoothMy);
      gl.uniform1f(uVelocity, smoothVel);
      gl.uniform1f(uAudio, smoothAudio);
      gl.uniform1f(uChapter, smoothChapter);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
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
      try {
        if (buf) gl.deleteBuffer(buf);
        if (program) gl.deleteProgram(program);
        if (vs) gl.deleteShader(vs);
        if (fs) gl.deleteShader(fs);
      } catch {
        // Ignore GL teardown issues
      }
    };
  }, [sceneRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[0]"
    />
  );
}
