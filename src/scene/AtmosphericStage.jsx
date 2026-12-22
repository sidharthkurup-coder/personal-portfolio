import { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import { EffectComposer, Bloom, Noise, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import * as THREE from "three";
import { motionConfig, sampleWaypoint } from "../config/motionConfig";
import ObsidianFogFallback from "./ObsidianFogFallback";

/**
 * React ErrorBoundary isolating WebGL initialization and shader failures so the
 * portfolio gracefully falls back to the static 2D radial-fog backdrop.
 */
class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Error handled cleanly via fallback UI without breaking the document.
  }

  render() {
    if (this.state.hasError) {
      return <ObsidianFogFallback />;
    }
    return this.props.children;
  }
}

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 8 octant vectors for articulated exploding obsidian shards
const SHARD_DIRS = [
  [1, 1, 1],
  [-1, 1, 1],
  [1, -1, 1],
  [-1, -1, 1],
  [1, 1, -1],
  [-1, 1, -1],
  [1, -1, -1],
  [-1, -1, -1],
].map(([x, y, z]) => {
  const len = Math.hypot(x, y, z);
  return [x / len, y / len, z / len];
});

const WAVE_FLOOR_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uVelocity;
  varying vec3 vWorldPos;
  varying float vElevation;

  void main() {
    vec3 pos = position;
    float dist = length(pos.xy);
    float mask = smoothstep(2.4, 7.5, dist);
    float waveA = sin(pos.x * 0.55 + uTime * 0.95) * cos(pos.y * 0.55 - uTime * 0.72);
    float waveB = sin(dist * 0.85 - uTime * 1.45) * 0.35;
    float elevation = (waveA * 0.24 + waveB * 0.14) * (1.0 + uVelocity * 0.35) * mask;
    pos.z += elevation;
    vElevation = elevation;
    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const WAVE_FLOOR_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uVelocity;
  uniform float uEnergy;
  varying vec3 vWorldPos;
  varying float vElevation;

  void main() {
    float dist = length(vWorldPos.xz);
    float radialFade = 1.0 - smoothstep(4.2, 16.5, dist);
    if (radialFade <= 0.002) discard;

    // Crisp anti-aliased architectural coordinate grid
    vec2 coord = vWorldPos.xz * 0.85;
    vec2 grid = abs(fract(coord - 0.5) - 0.5) / max(fwidth(coord), vec2(0.0005));
    float line = 1.0 - min(min(grid.x, grid.y), 1.0);

    // Finer sub-grid inside inner architectural amphitheater
    vec2 subCoord = vWorldPos.xz * 2.55;
    vec2 subGrid = abs(fract(subCoord - 0.5) - 0.5) / max(fwidth(subCoord), vec2(0.0005));
    float subLine = (1.0 - min(min(subGrid.x, subGrid.y), 1.0)) * (1.0 - smoothstep(3.5, 9.5, dist)) * 0.28;

    // Expanding surgical-crimson sonar pulse wave radiating from pedestal
    float pulsePhase = fract(dist * 0.135 - uTime * 0.22);
    float sonarRing = smoothstep(0.92, 1.0, pulsePhase) * (1.0 - smoothstep(10.5, 16.0, dist));

    // Subtle concentric distance contours
    float contour = smoothstep(0.95, 1.0, abs(sin(dist * 1.35))) * 0.18;

    vec3 slateCol = vec3(0.42, 0.54, 0.70);
    vec3 cyanCol = vec3(0.22, 0.74, 0.97);
    vec3 crimsonCol = vec3(0.86, 0.15, 0.15);

    vec3 color = mix(slateCol, cyanCol, clamp(vElevation * 2.2 + 0.35, 0.0, 1.0)) * (line * 0.45 + subLine + contour);
    color += crimsonCol * (sonarRing * (0.68 + uEnergy * 0.35 + uVelocity * 0.25));

    float alpha = clamp((line * 0.48 + subLine + contour + sonarRing * 0.78) * radialFade, 0.0, 0.85);
    gl_FragColor = vec4(color, alpha);
  }
`;

/**
 * Swappable GLB model slot using drei's useGLTF. Pass `modelUrl="/models/custom.glb"`
 * to <AtmosphericStage /> to swap the centerpiece without touching camera/scroll rigs.
 */
function CustomModel({ url }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
}

/**
 * Cinema-grade sculptural centerpiece:
 * - High-polish clearcoated faceted obsidian core reflecting studio Lightformers
 * - 8 articulated tectonic crystal shards expanding/contracting across chapter waypoints
 * - Counter-rotating blazing crimson geodesic telemetry core + slate wireframe cage
 * - 3-axis interlocking precision gyroscopic astrolabe gimbal rings with orbiting beacons
 */
function ProceduralMonolith({ scrollRef }) {
  const monolithGroupRef = useRef(null);
  const coreShellRef = useRef(null);
  const cageRef = useRef(null);
  const innerCoreRef = useRef(null);
  const innerLatticeRef = useRef(null);
  const gimbalARef = useRef(null);
  const gimbalBRef = useRef(null);
  const gimbalCRef = useRef(null);
  const arcInnerRef = useRef(null);
  const arcOuterRef = useRef(null);
  const shardRefs = useRef([]);
  const spreadRef = useRef(0.22);
  const energyRef = useRef(0.92);
  const scaleRef = useRef(1.06);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const progress = scrollRef?.current?.progress ?? 0;
    const vel = scrollRef?.current?.velocity ?? 0;
    const climaxBoost = scrollRef?.current?.climaxBoost ?? 0;
    const introWarp = scrollRef?.current?.introWarp ?? 0;
    const wp = sampleWaypoint(progress);

    spreadRef.current = THREE.MathUtils.damp(
      spreadRef.current,
      wp.shardSpread + climaxBoost * 0.36 + introWarp * 1.55,
      3.8,
      delta
    );
    energyRef.current = THREE.MathUtils.damp(
      energyRef.current,
      wp.ringEnergy + climaxBoost * 0.5 + introWarp * 0.9,
      4.2,
      delta
    );
    scaleRef.current = THREE.MathUtils.damp(
      scaleRef.current,
      wp.monolithScale * (1 - introWarp * 0.14),
      3.4,
      delta
    );

    const velBoost = Math.min(Math.abs(vel) * 0.022, 1.65);
    const spread = spreadRef.current;
    const energy = energyRef.current;

    if (monolithGroupRef.current) {
      monolithGroupRef.current.scale.setScalar(scaleRef.current);
      monolithGroupRef.current.rotation.y = introWarp * 1.15;
    }

    if (coreShellRef.current) {
      coreShellRef.current.rotation.y += delta * (0.2 + velBoost * 0.55);
      coreShellRef.current.rotation.x = Math.sin(t * 0.34) * 0.16;
      coreShellRef.current.scale.setScalar(1 - Math.min(spread, 1.2) * 0.12);
    }

    if (cageRef.current) {
      cageRef.current.rotation.y -= delta * (0.14 + velBoost * 0.35);
      cageRef.current.rotation.z += delta * 0.08;
      cageRef.current.scale.setScalar(1 + spread * 0.24);
    }

    if (innerCoreRef.current) {
      innerCoreRef.current.rotation.y -= delta * (0.65 + velBoost * 1.05);
      innerCoreRef.current.rotation.x += delta * 0.42;
      const pulse = 1 + Math.sin(t * 2.6) * 0.1 + Math.min(spread, 1.4) * 0.16;
      innerCoreRef.current.scale.setScalar(pulse);
    }

    if (innerLatticeRef.current) {
      innerLatticeRef.current.rotation.y += delta * (0.38 + velBoost * 0.72);
      innerLatticeRef.current.rotation.z -= delta * 0.28;
      innerLatticeRef.current.scale.setScalar(0.86 + Math.min(spread, 1.4) * 0.34);
    }

    // 8 articulated tectonic crystal shards breathing & magnetically assembling
    for (let i = 0; i < SHARD_DIRS.length; i++) {
      const shard = shardRefs.current[i];
      if (!shard) continue;
      const dir = SHARD_DIRS[i];
      const wave = Math.sin(t * 1.2 + i * 0.85) * 0.065;
      const radialDist = 0.72 + spread * 1.22 + wave + velBoost * 0.18;
      shard.position.set(dir[0] * radialDist, dir[1] * radialDist, dir[2] * radialDist);
      shard.rotation.x = t * 0.3 + i * 0.7 + spread * 0.9;
      shard.rotation.y = t * 0.4 - i * 0.55;
      shard.rotation.z = Math.sin(t * 0.65 + i) * 0.38;
    }

    // 3-axis interlocking precision gyroscopic astrolabe gimbals
    if (gimbalARef.current) {
      gimbalARef.current.rotation.z += delta * (0.32 + velBoost * 0.5) * energy;
      gimbalARef.current.rotation.x = Math.PI * 0.38 + Math.sin(t * 0.36) * 0.14 + progress * 1.05;
    }
    if (gimbalBRef.current) {
      gimbalBRef.current.rotation.z -= delta * (0.22 + velBoost * 0.4) * energy;
      gimbalBRef.current.rotation.y = -0.45 + Math.cos(t * 0.28) * 0.24 - progress * 1.2;
      gimbalBRef.current.rotation.x = Math.PI * 0.2 + Math.sin(t * 0.24) * 0.12;
    }
    if (gimbalCRef.current) {
      gimbalCRef.current.rotation.y += delta * (0.16 + velBoost * 0.28) * energy;
      gimbalCRef.current.rotation.z = Math.sin(t * 0.22) * 0.18;
    }

    // Counter-rotating Precision Arc Brackets
    if (arcInnerRef.current) {
      arcInnerRef.current.rotation.z += delta * (0.38 + velBoost * 0.55) * energy;
      arcInnerRef.current.rotation.x = 0.62 + Math.sin(t * 0.4) * 0.18 + progress * 0.85;
      arcInnerRef.current.scale.setScalar(1 + introWarp * 0.48 + climaxBoost * 0.14);
    }
    if (arcOuterRef.current) {
      arcOuterRef.current.rotation.z -= delta * (0.28 + velBoost * 0.45) * energy;
      arcOuterRef.current.rotation.y = -0.48 + Math.cos(t * 0.34) * 0.22 - progress * 0.95;
      arcOuterRef.current.scale.setScalar(1 + introWarp * 0.62 + climaxBoost * 0.18);
    }
  });

  return (
    <group ref={monolithGroupRef}>
      {/* Central high-polish faceted obsidian chrome crystal */}
      <mesh ref={coreShellRef}>
        <icosahedronGeometry args={[1.02, 0]} />
        <meshPhysicalMaterial
          color="#0f1522"
          flatShading
          metalness={0.92}
          roughness={0.14}
          clearcoat={1.0}
          clearcoatRoughness={0.08}
          envMapIntensity={1.9}
        />
      </mesh>

      {/* 8 articulated exploding tectonic crystal shards */}
      {SHARD_DIRS.map((dir, i) => (
        <group
          key={i}
          ref={(el) => {
            shardRefs.current[i] = el;
          }}
          position={[dir[0] * 0.76, dir[1] * 0.76, dir[2] * 0.76]}
        >
          <mesh scale={[0.34, 0.56, 0.34]}>
            <octahedronGeometry args={[1, 0]} />
            <meshPhysicalMaterial
              color="#141c2c"
              flatShading
              metalness={0.9}
              roughness={0.16}
              clearcoat={0.95}
              clearcoatRoughness={0.1}
              envMapIntensity={2.1}
            />
          </mesh>
          <mesh scale={[0.36, 0.58, 0.36]}>
            <octahedronGeometry args={[1, 0]} />
            <meshBasicMaterial
              color={i % 2 === 0 ? motionConfig.accentColor : motionConfig.slateColor}
              wireframe
              transparent
              opacity={i % 2 === 0 ? 0.38 : 0.22}
            />
          </mesh>
        </group>
      ))}

      {/* Cool-slate geodesic wireframe containment cage */}
      <mesh ref={cageRef}>
        <icosahedronGeometry args={[1.44, 1]} />
        <meshBasicMaterial
          color={motionConfig.slateColor}
          wireframe
          transparent
          opacity={0.22}
        />
      </mesh>

      {/* Blazing inner surgical-crimson telemetry core (drives Bloom) */}
      <mesh ref={innerCoreRef}>
        <octahedronGeometry args={[0.56, 0]} />
        <meshStandardMaterial
          color={motionConfig.accentColor}
          emissive={motionConfig.accentColor}
          emissiveIntensity={2.75}
          wireframe
          toneMapped={false}
        />
      </mesh>

      {/* Secondary counter-rotating crimson energy lattice */}
      <mesh ref={innerLatticeRef}>
        <dodecahedronGeometry args={[0.78, 0]} />
        <meshStandardMaterial
          color="#f8fafc"
          emissive={motionConfig.accentColor}
          emissiveIntensity={1.65}
          wireframe
          transparent
          opacity={0.6}
          toneMapped={false}
        />
      </mesh>

      {/* Gimbal Ring 1 + Dual Orbiting Luminous Beacon Nodes */}
      <group ref={gimbalARef} rotation={[Math.PI * 0.38, 0.24, 0]}>
        <mesh>
          <torusGeometry args={[2.02, 0.016, 16, 128]} />
          <meshPhysicalMaterial
            color="#cbd5e1"
            metalness={0.96}
            roughness={0.15}
            emissive={motionConfig.accentColor}
            emissiveIntensity={0.46}
            envMapIntensity={2.0}
          />
        </mesh>
        <mesh position={[2.02, 0, 0]}>
          <octahedronGeometry args={[0.075, 0]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive={motionConfig.accentColor}
            emissiveIntensity={3.2}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[-2.02, 0, 0]}>
          <octahedronGeometry args={[0.055, 0]} />
          <meshStandardMaterial
            color="#e2e8f0"
            emissive="#38bdf8"
            emissiveIntensity={2.4}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Gimbal Ring 2 + Orbiting Satellite Prism */}
      <group ref={gimbalBRef} rotation={[Math.PI * 0.2, -0.45, 0]}>
        <mesh>
          <torusGeometry args={[2.46, 0.011, 14, 128]} />
          <meshPhysicalMaterial
            color="#94a3b8"
            metalness={0.94}
            roughness={0.2}
            emissive="#38bdf8"
            emissiveIntensity={0.28}
            envMapIntensity={1.8}
          />
        </mesh>
        <mesh position={[0, 2.46, 0]}>
          <octahedronGeometry args={[0.06, 0]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#f8fafc"
            emissiveIntensity={2.6}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Gimbal Ring 3 — Wide Outer Equatorial Meridian */}
      <group ref={gimbalCRef} rotation={[Math.PI * 0.48, 0, 0]}>
        <mesh>
          <torusGeometry args={[2.92, 0.007, 12, 144]} />
          <meshBasicMaterial
            color={motionConfig.slateColor}
            transparent
            opacity={0.26}
          />
        </mesh>
      </group>

      {/* Precision Arc Brackets — Segmented Crimson Pair (r = 3.42) */}
      <group ref={arcInnerRef} rotation={[0.62, 0.18, 0]}>
        <mesh rotation={[0, 0, 0]}>
          <torusGeometry args={[3.42, 0.018, 12, 64, Math.PI * 0.42]} />
          <meshStandardMaterial
            color="#cbd5e1"
            emissive={motionConfig.accentColor}
            emissiveIntensity={1.7}
            metalness={0.92}
            roughness={0.18}
            toneMapped={false}
          />
        </mesh>
        <mesh rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[3.42, 0.018, 12, 64, Math.PI * 0.42]} />
          <meshStandardMaterial
            color="#cbd5e1"
            emissive={motionConfig.accentColor}
            emissiveIntensity={1.7}
            metalness={0.92}
            roughness={0.18}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Precision Arc Brackets — Inclined Cyan Pair (r = 3.72) */}
      <group ref={arcOuterRef} rotation={[Math.PI * 0.34, -0.48, 0]}>
        <mesh rotation={[0, 0, Math.PI * 0.25]}>
          <torusGeometry args={[3.72, 0.014, 12, 64, Math.PI * 0.36]} />
          <meshStandardMaterial
            color="#e2e8f0"
            emissive="#38bdf8"
            emissiveIntensity={1.4}
            metalness={0.9}
            roughness={0.2}
            toneMapped={false}
          />
        </mesh>
        <mesh rotation={[0, 0, Math.PI * 1.25]}>
          <torusGeometry args={[3.72, 0.014, 12, 64, Math.PI * 0.36]} />
          <meshStandardMaterial
            color="#e2e8f0"
            emissive="#38bdf8"
            emissiveIntensity={1.4}
            metalness={0.9}
            roughness={0.2}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}

/**
 * 12 towering faceted obsidian monolith pylons with glowing inner LED telemetry slits
 * arranged in a monumental amphitheater around the stage for sweeping 3D camera parallax.
 */
function ArchitecturalPylons({ scrollRef }) {
  const count = motionConfig.pylonCount;
  const bodyMeshRef = useRef(null);
  const slitMeshRef = useRef(null);
  const dummyRef = useRef(null);

  const pylons = useMemo(() => {
    const arr = new Array(count);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + 0.26;
      const radius = 8.4 + (i % 2 === 0 ? 0.45 : -0.35);
      const baseHeight = 2.8 + (i % 3) * 0.95;
      arr[i] = {
        angle,
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius,
        slitX: Math.cos(angle) * (radius - 0.24),
        slitZ: Math.sin(angle) * (radius - 0.24),
        baseHeight,
        isCrimson: i % 3 === 0,
      };
    }
    return arr;
  }, [count]);

  useEffect(() => {
    const slitMesh = slitMeshRef.current;
    if (!slitMesh) return;
    const crimson = new THREE.Color("#ef4444").multiplyScalar(1.65);
    const cyan = new THREE.Color("#38bdf8").multiplyScalar(1.45);
    for (let i = 0; i < pylons.length; i++) {
      slitMesh.setColorAt(i, pylons[i].isCrimson ? crimson : cyan);
    }
    if (slitMesh.instanceColor) {
      slitMesh.instanceColor.needsUpdate = true;
    }
    if (slitMesh.material) {
      slitMesh.material.needsUpdate = true;
    }
  }, [pylons]);

  useFrame((state) => {
    const bodyMesh = bodyMeshRef.current;
    const slitMesh = slitMeshRef.current;
    if (!bodyMesh || !slitMesh) return;
    if (!dummyRef.current) {
      dummyRef.current = new THREE.Object3D();
    }
    const dummy = dummyRef.current;
    const t = state.clock.elapsedTime;
    const progress = scrollRef?.current?.progress ?? 0;
    const wp = sampleWaypoint(progress);

    for (let i = 0; i < pylons.length; i++) {
      const p = pylons[i];
      const wave = Math.sin(t * 0.72 + i * 0.65 + progress * 6.5) * 0.45 * wp.pylonPulse;
      const h = p.baseHeight + wave;
      const yCenter = -2.0 + h * 0.5;

      dummy.position.set(p.x, yCenter, p.z);
      dummy.rotation.set(0, -p.angle + Math.PI * 0.5, 0);
      dummy.scale.set(0.42, h, 0.36);
      dummy.updateMatrix();
      bodyMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.slitX, yCenter, p.slitZ);
      dummy.rotation.set(0, -p.angle + Math.PI * 0.5, 0);
      dummy.scale.set(0.032, h * 0.78, 0.032);
      dummy.updateMatrix();
      slitMesh.setMatrixAt(i, dummy.matrix);
    }
    bodyMesh.instanceMatrix.needsUpdate = true;
    slitMesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={bodyMeshRef} args={[undefined, undefined, count]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshPhysicalMaterial
          color="#0b101b"
          metalness={0.88}
          roughness={0.22}
          clearcoat={0.6}
          envMapIntensity={1.6}
        />
      </instancedMesh>
      <instancedMesh ref={slitMeshRef} args={[undefined, undefined, count]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

/**
 * Custom GLSL architectural wave-grid floor + sonar pulse rings.
 */
function ArchitecturalWaveFloor({ scrollRef }) {
  const materialRef = useRef(null);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uVelocity: { value: 0 },
      uEnergy: { value: 0.65 },
    }),
    []
  );

  useFrame((state, rawDelta) => {
    const mat = materialRef.current;
    if (!mat) return;
    const delta = Math.min(rawDelta, 0.05);
    const vel = Math.min(Math.abs(scrollRef?.current?.velocity ?? 0) * 0.06, 2.0);
    const wp = sampleWaypoint(scrollRef?.current?.progress ?? 0);

    mat.uniforms.uTime.value = state.clock.elapsedTime;
    mat.uniforms.uVelocity.value = THREE.MathUtils.damp(
      mat.uniforms.uVelocity.value,
      vel,
      5.0,
      delta
    );
    mat.uniforms.uEnergy.value = THREE.MathUtils.damp(
      mat.uniforms.uEnergy.value,
      wp.ringEnergy,
      4.0,
      delta
    );
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.86, 0]}>
      <planeGeometry args={[34, 34, 48, 48]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={WAVE_FLOOR_VERTEX}
        fragmentShader={WAVE_FLOOR_FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

/**
 * Animated centerpiece container handling idle breathing, pointer parallax,
 * scroll-velocity tilt, multi-tiered pedestal, wave-grid floor, and swappable modelUrl slot.
 */
function CenterpieceRig({ scrollRef, modelUrl }) {
  const groupRef = useRef(null);
  const pedestalRingRef = useRef(null);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const group = groupRef.current;
    if (!group) return;

    const t = state.clock.elapsedTime;
    const breathY =
      Math.sin(t * motionConfig.idleBreathSpeed) * motionConfig.idleBreathAmp;

    const winW = typeof window !== "undefined" ? window.innerWidth || 1 : 1;
    const winH = typeof window !== "undefined" ? window.innerHeight || 1 : 1;
    const px = scrollRef?.current?.pointerActive
      ? (scrollRef.current.pointerX / winW - 0.5) * 2
      : 0;
    const py = scrollRef?.current?.pointerActive
      ? (scrollRef.current.pointerY / winH - 0.5) * 2
      : 0;
    const vel = scrollRef?.current?.velocity ?? 0;
    const clampedVel = Math.max(-22, Math.min(22, vel));

    group.position.y = THREE.MathUtils.damp(group.position.y, 0.2 + breathY, 4.0, delta);
    group.position.x = THREE.MathUtils.damp(group.position.x, px * 0.24, 3.2, delta);

    const targetRotX = py * 0.2 + clampedVel * 0.015;
    const targetRotY = px * 0.3 + clampedVel * 0.022;
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetRotX, 4.0, delta);
    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetRotY, 4.0, delta);

    if (pedestalRingRef.current) {
      pedestalRingRef.current.rotation.z += delta * 0.18;
    }
  });

  return (
    <group>
      <group ref={groupRef} position={[0, 0.2, 0]}>
        {modelUrl ? (
          <Suspense fallback={<ProceduralMonolith scrollRef={scrollRef} />}>
            <CustomModel url={modelUrl} />
          </Suspense>
        ) : (
          <ProceduralMonolith scrollRef={scrollRef} />
        )}
      </group>

      {/* Multi-tiered obsidian pedestal + glowing telemetry rings + wave-grid floor */}
      <group position={[0, -1.85, 0]}>
        <mesh position={[0, -0.08, 0]}>
          <cylinderGeometry args={[2.32, 2.72, 0.16, 48]} />
          <meshPhysicalMaterial
            color="#0b101b"
            metalness={0.88}
            roughness={0.24}
            clearcoat={0.75}
            envMapIntensity={1.6}
          />
        </mesh>
        <mesh position={[0, 0.025, 0]}>
          <cylinderGeometry args={[1.65, 1.85, 0.05, 48]} />
          <meshPhysicalMaterial
            color="#111827"
            metalness={0.92}
            roughness={0.18}
            clearcoat={0.9}
            envMapIntensity={1.8}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.055, 0]}>
          <ringGeometry args={[1.64, 1.69, 64]} />
          <meshStandardMaterial
            color={motionConfig.accentColor}
            emissive={motionConfig.accentColor}
            emissiveIntensity={2.0}
            transparent
            opacity={0.75}
            toneMapped={false}
          />
        </mesh>
        <mesh ref={pedestalRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <ringGeometry args={[2.3, 2.36, 48, 1, 0, Math.PI * 1.55]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={1.35}
            transparent
            opacity={0.55}
            toneMapped={false}
          />
        </mesh>
      </group>

      <ArchitecturalWaveFloor scrollRef={scrollRef} />
      <ArchitecturalPylons scrollRef={scrollRef} />
    </group>
  );
}

/**
 * Instanced vortex crystalline particle field whose upward swirl scales smoothly
 * with scroll velocity. Zero per-frame heap allocations.
 */
function AtmosphericParticles({ scrollRef, count }) {
  const meshRef = useRef(null);
  const dummyRef = useRef(null);
  const driftOffsetRef = useRef(0);

  const particles = useMemo(() => {
    const rand = seededRandom(20261222);
    const arr = new Array(count);
    for (let i = 0; i < count; i++) {
      const r = 1.8 + rand() * 11.5;
      const theta = rand() * Math.PI * 2;
      arr[i] = {
        r,
        theta,
        y: rand() * 11 - 4.2,
        speed: 0.42 + rand() * 0.95,
        orbitSpeed: (rand() > 0.5 ? 1 : -1) * (0.04 + rand() * 0.1),
        scale: 0.016 + rand() * 0.032,
        phase: rand() * Math.PI * 2,
        tone: rand(),
      };
    }
    return arr;
  }, [count]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const slate = new THREE.Color(motionConfig.slateColor);
    const white = new THREE.Color("#f8fafc");
    const crimson = new THREE.Color("#ef4444");
    for (let i = 0; i < particles.length; i++) {
      const tone = particles[i].tone;
      mesh.setColorAt(i, tone > 0.86 ? crimson : tone > 0.65 ? white : slate);
    }
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
    if (mesh.material) {
      mesh.material.needsUpdate = true;
    }
  }, [particles]);

  useFrame((state, rawDelta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    if (!dummyRef.current) {
      dummyRef.current = new THREE.Object3D();
    }
    const dummy = dummyRef.current;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const velDrift = Math.min(Math.abs(scrollRef?.current?.velocity ?? 0) * 0.09, 2.8);
    driftOffsetRef.current += delta * (0.28 + velDrift * 0.65);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const wrappedY = (((p.y + 4.2 + driftOffsetRef.current * p.speed) % 11.2) + 11.2) % 11.2 - 4.2;
      const angle = p.theta + t * p.orbitSpeed;
      const x = Math.cos(angle) * p.r;
      const z = Math.sin(angle) * p.r;
      dummy.position.set(x, wrappedY, z);
      dummy.rotation.set(t * 0.55 + p.phase, t * 0.35 + p.phase, 0);
      dummy.scale.setScalar(p.scale * (1 + velDrift * 0.28));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial transparent opacity={0.68} toneMapped={false} />
    </instancedMesh>
  );
}

/**
 * Scroll-velocity kinetic light streaks that elongate dramatically during fast scrolls.
 */
function VelocityWarpStreaks({ scrollRef, count }) {
  const meshRef = useRef(null);
  const dummyRef = useRef(null);
  const flowRef = useRef(0);
  const intensityRef = useRef(0);

  const streaks = useMemo(() => {
    const rand = seededRandom(99442211);
    const arr = new Array(count);
    for (let i = 0; i < count; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 2.6 + rand() * 8.2;
      arr[i] = {
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius,
        y: rand() * 14 - 7,
        speed: 0.7 + rand() * 1.4,
        isCrimson: rand() > 0.72,
      };
    }
    return arr;
  }, [count]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const crimson = new THREE.Color("#ef4444");
    const cyan = new THREE.Color("#93c5fd");
    for (let i = 0; i < streaks.length; i++) {
      mesh.setColorAt(i, streaks[i].isCrimson ? crimson : cyan);
    }
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
    if (mesh.material) {
      mesh.material.needsUpdate = true;
    }
  }, [streaks]);

  useFrame((_, rawDelta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    if (!dummyRef.current) {
      dummyRef.current = new THREE.Object3D();
    }
    const dummy = dummyRef.current;
    const delta = Math.min(rawDelta, 0.05);
    const rawVel = scrollRef?.current?.velocity ?? 0;
    const introWarp = scrollRef?.current?.introWarp ?? 0;
    const absVel = Math.abs(rawVel);
    const targetIntensity = Math.min(1, Math.max(introWarp * 0.9, (absVel - 1.1) / 13));
    intensityRef.current = THREE.MathUtils.damp(intensityRef.current, targetIntensity, 6.0, delta);

    const intensity = intensityRef.current;
    flowRef.current += delta * (rawVel * 0.48 + introWarp * 18.0);

    for (let i = 0; i < streaks.length; i++) {
      const s = streaks[i];
      const wrappedY = (((s.y + 7 + flowRef.current * s.speed) % 14) + 14) % 14 - 7;
      dummy.position.set(s.x, wrappedY, s.z);
      dummy.rotation.set(0, 0, 0);
      const lenY = intensity > 0.015 ? 0.16 + intensity * 2.15 * s.speed : 0.0001;
      const thick = intensity > 0.015 ? 0.012 + intensity * 0.011 : 0.0001;
      dummy.scale.set(thick, lenY, thick);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial transparent opacity={0.62} toneMapped={false} />
    </instancedMesh>
  );
}

/**
 * 6 instanced clearcoated metallic crystal polyhedra + glowing core beacons orbiting
 * in tilted 3D Keplerian planes whose radius tracks chapter waypoints and introWarp.
 */
function OrbitingSatellites({ scrollRef }) {
  const count = 6;
  const bodyMeshRef = useRef(null);
  const beaconMeshRef = useRef(null);
  const dummyRef = useRef(null);
  const radiusRef = useRef(2.95);

  const orbits = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        phase: (i / count) * Math.PI * 2,
        speed: 0.34 + (i % 3) * 0.11,
        tiltX: 0.32 + (i % 2 === 0 ? 0.35 : -0.4),
        tiltZ: (i - 2.5) * 0.24,
        scale: 0.85 + (i % 2) * 0.32,
        isCrimson: i % 2 === 0,
      })),
    []
  );

  useEffect(() => {
    const beaconMesh = beaconMeshRef.current;
    if (!beaconMesh) return;
    const crimson = new THREE.Color("#ef4444").multiplyScalar(1.7);
    const cyan = new THREE.Color("#38bdf8").multiplyScalar(1.5);
    for (let i = 0; i < orbits.length; i++) {
      beaconMesh.setColorAt(i, orbits[i].isCrimson ? crimson : cyan);
    }
    if (beaconMesh.instanceColor) {
      beaconMesh.instanceColor.needsUpdate = true;
    }
    if (beaconMesh.material) {
      beaconMesh.material.needsUpdate = true;
    }
  }, [orbits]);

  useFrame((state, rawDelta) => {
    const bodyMesh = bodyMeshRef.current;
    const beaconMesh = beaconMeshRef.current;
    if (!bodyMesh || !beaconMesh) return;
    if (!dummyRef.current) {
      dummyRef.current = new THREE.Object3D();
    }
    const dummy = dummyRef.current;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const progress = scrollRef?.current?.progress ?? 0;
    const climaxBoost = scrollRef?.current?.climaxBoost ?? 0;
    const introWarp = scrollRef?.current?.introWarp ?? 0;
    const wp = sampleWaypoint(progress);

    radiusRef.current = THREE.MathUtils.damp(
      radiusRef.current,
      wp.satelliteRadius + climaxBoost * 0.65 + introWarp * 2.2,
      3.5,
      delta
    );
    const baseR = radiusRef.current;

    for (let i = 0; i < orbits.length; i++) {
      const o = orbits[i];
      const angle = o.phase + t * o.speed + progress * 4.2 + introWarp * 1.4;
      const r = baseR + Math.sin(t * 0.8 + i) * 0.25;
      const lx = Math.cos(angle) * r;
      const lz = Math.sin(angle) * r;
      const ly = Math.sin(angle * 2 + o.phase) * 0.55;

      // Apply tilted Keplerian plane inclination
      const y1 = ly * Math.cos(o.tiltX) - lz * Math.sin(o.tiltX);
      const z1 = ly * Math.sin(o.tiltX) + lz * Math.cos(o.tiltX);
      const x2 = lx * Math.cos(o.tiltZ) - y1 * Math.sin(o.tiltZ);
      const y2 = lx * Math.sin(o.tiltZ) + y1 * Math.cos(o.tiltZ);

      dummy.position.set(x2, y2 + 0.2, z1);
      dummy.rotation.set(t * 0.9 + i, t * 1.1 - i, t * 0.45);
      dummy.scale.setScalar(o.scale);
      dummy.updateMatrix();
      bodyMesh.setMatrixAt(i, dummy.matrix);
      beaconMesh.setMatrixAt(i, dummy.matrix);
    }
    bodyMesh.instanceMatrix.needsUpdate = true;
    beaconMesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={bodyMeshRef} args={[undefined, undefined, count]} frustumCulled={false}>
        <octahedronGeometry args={[0.19, 0]} />
        <meshPhysicalMaterial
          color="#161f30"
          flatShading
          metalness={0.94}
          roughness={0.14}
          clearcoat={1.0}
          envMapIntensity={2.2}
        />
      </instancedMesh>
      <instancedMesh ref={beaconMeshRef} args={[undefined, undefined, count]} frustumCulled={false}>
        <octahedronGeometry args={[0.08, 0]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

/**
 * Dynamic orbital studio point lights so specular reflections glide continuously
 * across obsidian facets even when the camera is stationary.
 */
function OrbitalAccentLights({ scrollRef }) {
  const crimsonLightRef = useRef(null);
  const cyanLightRef = useRef(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const wp = sampleWaypoint(scrollRef?.current?.progress ?? 0);

    if (crimsonLightRef.current) {
      crimsonLightRef.current.position.set(
        Math.cos(t * 0.42) * 3.2,
        0.5 + Math.sin(t * 0.65) * 1.1,
        Math.sin(t * 0.42) * 3.2
      );
      crimsonLightRef.current.intensity = 2.8 + wp.ringEnergy * 1.35;
    }

    if (cyanLightRef.current) {
      cyanLightRef.current.position.set(
        Math.cos(-t * 0.34 + 2.1) * 4.5,
        1.8 + Math.cos(t * 0.48) * 0.9,
        Math.sin(-t * 0.34 + 2.1) * 4.5
      );
      cyanLightRef.current.intensity = 1.8 + wp.pylonPulse * 0.75;
    }
  });

  return (
    <>
      <pointLight
        ref={crimsonLightRef}
        color={motionConfig.accentColor}
        intensity={3.2}
        distance={14}
        decay={2}
        position={[2.6, 0.5, 1.8]}
      />
      <pointLight
        ref={cyanLightRef}
        color="#38bdf8"
        intensity={2.0}
        distance={16}
        decay={2}
        position={[-4.2, 2.0, -2.5]}
      />
    </>
  );
}

/**
 * Zero-re-render camera, deep-space fly-in arrival, kinetic FOV dolly,
 * Steadicam banking roll, and depth-fog waypoint rig.
 */
function CameraRig({ scrollRef, fogRef }) {
  const targetRef = useRef(null);
  const rollRef = useRef(0);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const progress = scrollRef?.current?.progress ?? 0;
    const vel = scrollRef?.current?.velocity ?? 0;
    const introWarp = scrollRef?.current?.introWarp ?? 0;
    const wp = sampleWaypoint(progress);

    if (!targetRef.current) {
      targetRef.current = new THREE.Vector3(0.35, 0.12, 0);
    }
    const cam = state.camera;
    const targetVec = targetRef.current;

    const winW = typeof window !== "undefined" ? window.innerWidth || 1 : 1;
    const winH = typeof window !== "undefined" ? window.innerHeight || 1 : 1;
    const px = scrollRef?.current?.pointerActive
      ? (scrollRef.current.pointerX / winW - 0.5) * 2
      : 0;
    const py = scrollRef?.current?.pointerActive
      ? (scrollRef.current.pointerY / winH - 0.5) * 2
      : 0;

    cam.position.x = THREE.MathUtils.damp(
      cam.position.x,
      wp.pos[0] + px * 0.34,
      motionConfig.cameraDamping,
      delta
    );
    cam.position.y = THREE.MathUtils.damp(
      cam.position.y,
      wp.pos[1] + introWarp * 2.2 - py * 0.2,
      motionConfig.cameraDamping,
      delta
    );
    cam.position.z = THREE.MathUtils.damp(
      cam.position.z,
      wp.pos[2] + introWarp * 8.5,
      motionConfig.cameraDamping,
      delta
    );

    targetVec.x = THREE.MathUtils.damp(
      targetVec.x,
      wp.target[0],
      motionConfig.targetDamping,
      delta
    );
    targetVec.y = THREE.MathUtils.damp(
      targetVec.y,
      wp.target[1],
      motionConfig.targetDamping,
      delta
    );
    targetVec.z = THREE.MathUtils.damp(
      targetVec.z,
      wp.target[2],
      motionConfig.targetDamping,
      delta
    );
    cam.lookAt(targetVec);

    // Subtle Steadicam banking roll driven by waypoint, pointer, scroll velocity & introWarp
    const clampedVel = Math.max(-22, Math.min(22, vel));
    const targetRoll =
      wp.cameraRoll + px * -0.045 + clampedVel * -0.004 + introWarp * 0.22;
    rollRef.current = THREE.MathUtils.damp(rollRef.current, targetRoll, 4.0, delta);
    cam.rotateZ(rollRef.current);

    // Cinema kinetic FOV stretch during intro fly-in and rapid scroll
    const targetFov =
      motionConfig.baseFov +
      Math.min(motionConfig.maxFovBoost, Math.abs(vel) * 0.24 + introWarp * 6.5);
    if (Math.abs(cam.fov - targetFov) > 0.015) {
      cam.fov = THREE.MathUtils.damp(cam.fov, targetFov, 4.5, delta);
      cam.updateProjectionMatrix();
    }

    if (fogRef.current) {
      fogRef.current.near = THREE.MathUtils.damp(
        fogRef.current.near,
        wp.fogNear,
        motionConfig.cameraDamping,
        delta
      );
      fogRef.current.far = THREE.MathUtils.damp(
        fogRef.current.far,
        wp.fogFar,
        motionConfig.cameraDamping,
        delta
      );
    }
  });

  return null;
}

function StageScene({ scrollRef, modelUrl, isMobile }) {
  const fogRef = useRef(null);
  const particleCount = isMobile
    ? motionConfig.particleCountMobile
    : motionConfig.particleCountDesktop;
  const streakCount = isMobile
    ? motionConfig.warpStreakCountMobile
    : motionConfig.warpStreakCountDesktop;

  return (
    <>
      <color attach="background" args={[motionConfig.fogColor]} />
      <fog
        ref={fogRef}
        attach="fog"
        args={[motionConfig.fogColor, 5.4, 19.0]}
      />

      {/* Baked procedural studio IBL reflections (zero external assets, frames=1) */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={3.2}
          color="#f8fafc"
          scale={[10, 2.2, 1]}
          position={[0, 7, 3]}
          rotation={[Math.PI / 2.6, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#38bdf8"
          scale={[6, 12, 1]}
          position={[-8, 2, -2]}
          rotation={[0, Math.PI / 2.2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.9}
          color="#cbd5e1"
          scale={[6, 10, 1]}
          position={[8, 3, 2]}
          rotation={[0, -Math.PI / 2.2, 0]}
        />
        <Lightformer
          form="ring"
          intensity={3.4}
          color="#dc2626"
          scale={[5, 5, 1]}
          position={[0, -4.5, 1]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Atmospheric obsidian / cool-slate / surgical-crimson lighting rig */}
      <ambientLight color="#cbd5e1" intensity={0.44} />
      <directionalLight color="#f1f5f9" intensity={2.2} position={[6, 8, 6]} />
      <directionalLight color="#38bdf8" intensity={1.05} position={[-6, 3, -5]} />
      <OrbitalAccentLights scrollRef={scrollRef} />

      <CenterpieceRig scrollRef={scrollRef} modelUrl={modelUrl} />
      <OrbitingSatellites scrollRef={scrollRef} />
      <AtmosphericParticles scrollRef={scrollRef} count={particleCount} />
      <VelocityWarpStreaks scrollRef={scrollRef} count={streakCount} />
      <CameraRig scrollRef={scrollRef} fogRef={fogRef} />

      {!isMobile && (
        <EffectComposer multisampling={0}>
          <Bloom
            luminanceThreshold={0.78}
            mipmapBlur
            intensity={0.72}
          />
          <Noise opacity={0.028} blendFunction={BlendFunction.OVERLAY} />
          <Vignette offset={0.2} darkness={0.68} />
        </EffectComposer>
      )}
    </>
  );
}

/**
 * Persistent full-viewport atmospheric 3D stage mounted behind all 7 chapters.
 * Automatically pauses when document.hidden is true, simplifies on mobile (< 768px),
 * and falls back cleanly to ObsidianFogFallback on reduced motion or WebGL failure.
 */
export default function AtmosphericStage({ scrollRef, modelUrl = null }) {
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );
  const [isVisible, setIsVisible] = useState(() =>
    typeof document !== "undefined" ? !document.hidden : true
  );
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = (e) => setReducedMotion(e.matches);
    const onVisibilityChange = () => setIsVisible(!document.hidden);
    const onResize = () => setIsMobile(window.innerWidth < 768);

    mq.addEventListener("change", onMotionChange);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      mq.removeEventListener("change", onMotionChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  if (reducedMotion || contextLost) {
    return <ObsidianFogFallback />;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#07090d]"
    >
      <WebGLErrorBoundary>
        <Canvas
          dpr={motionConfig.dpr}
          frameloop={isVisible ? "always" : "never"}
          camera={{ position: [-0.85, 2.5, 14.2], fov: motionConfig.baseFov, near: 0.1, far: 75 }}
          gl={{
            antialias: !isMobile,
            alpha: false,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const onLost = (event) => {
              event.preventDefault();
              setContextLost(true);
            };
            canvas.addEventListener("webglcontextlost", onLost, false);
          }}
        >
          <StageScene
            scrollRef={scrollRef}
            modelUrl={modelUrl}
            isMobile={isMobile}
          />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
