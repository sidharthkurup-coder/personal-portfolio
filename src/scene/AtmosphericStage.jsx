import { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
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

/**
 * Swappable GLB model slot using drei's useGLTF. Pass `modelUrl="/models/custom.glb"`
 * to <AtmosphericStage /> to swap the centerpiece without touching camera/scroll rigs.
 */
function CustomModel({ url }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
}

/**
 * Default procedural obsidian monolith + cool-slate wireframe cage + counter-rotating
 * emissive crimson telemetry core + inclined orbital precision ring.
 */
function ProceduralMonolith({ scrollRef }) {
  const outerRef = useRef(null);
  const cageRef = useRef(null);
  const coreRef = useRef(null);
  const ringRef = useRef(null);
  const ringSecondaryRef = useRef(null);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const vel = scrollRef?.current?.velocity ?? 0;
    const velBoost = Math.min(Math.abs(vel) * 0.015, 0.9);

    if (outerRef.current) {
      outerRef.current.rotation.y += delta * (0.14 + velBoost * 0.45);
      outerRef.current.rotation.x = Math.sin(t * 0.25) * 0.08;
    }
    if (cageRef.current) {
      cageRef.current.rotation.y -= delta * (0.09 + velBoost * 0.25);
      cageRef.current.rotation.z += delta * 0.05;
    }
    if (coreRef.current) {
      coreRef.current.rotation.y -= delta * (0.42 + velBoost * 0.8);
      coreRef.current.rotation.x += delta * 0.28;
      const pulse = 1 + Math.sin(t * 1.9) * 0.055;
      coreRef.current.scale.setScalar(pulse);
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * (0.22 + velBoost * 0.35);
      ringRef.current.rotation.x = Math.PI * 0.38 + Math.sin(t * 0.3) * 0.06;
    }
    if (ringSecondaryRef.current) {
      ringSecondaryRef.current.rotation.z -= delta * 0.12;
      ringSecondaryRef.current.rotation.y = Math.cos(t * 0.22) * 0.18;
    }
  });

  return (
    <group>
      {/* Faceted obsidian monolith */}
      <mesh ref={outerRef} castShadow receiveShadow>
        <icosahedronGeometry args={[1.18, 0]} />
        <meshStandardMaterial
          color="#111622"
          flatShading
          metalness={0.86}
          roughness={0.22}
        />
      </mesh>

      {/* Cool-slate geodesic wireframe cage */}
      <mesh ref={cageRef}>
        <icosahedronGeometry args={[1.38, 1]} />
        <meshBasicMaterial
          color={motionConfig.slateColor}
          wireframe
          transparent
          opacity={0.14}
        />
      </mesh>

      {/* Counter-rotating emissive crimson telemetry core */}
      <mesh ref={coreRef}>
        <octahedronGeometry args={[0.62, 0]} />
        <meshStandardMaterial
          color={motionConfig.accentColor}
          emissive={motionConfig.accentColor}
          emissiveIntensity={2.2}
          wireframe
          toneMapped={false}
        />
      </mesh>

      {/* Primary inclined orbital precision ring */}
      <mesh ref={ringRef} rotation={[Math.PI * 0.38, 0.24, 0]}>
        <torusGeometry args={[1.88, 0.012, 16, 128]} />
        <meshStandardMaterial
          color={motionConfig.slateColor}
          metalness={0.9}
          roughness={0.25}
          emissive={motionConfig.accentColor}
          emissiveIntensity={0.28}
        />
      </mesh>

      {/* Secondary faint outer meridian ring */}
      <mesh ref={ringSecondaryRef} rotation={[Math.PI * 0.18, -0.45, 0]}>
        <torusGeometry args={[2.22, 0.006, 12, 128]} />
        <meshBasicMaterial
          color={motionConfig.slateColor}
          transparent
          opacity={0.18}
        />
      </mesh>
    </group>
  );
}

/**
 * Animated centerpiece container handling idle breathing, pointer parallax,
 * scroll-velocity tilt, pedestal, and swappable modelUrl slot.
 */
function CenterpieceRig({ scrollRef, modelUrl }) {
  const groupRef = useRef(null);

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
    const clampedVel = Math.max(-18, Math.min(18, vel));

    group.position.y = THREE.MathUtils.damp(group.position.y, 0.18 + breathY, 4.0, delta);
    group.position.x = THREE.MathUtils.damp(group.position.x, px * 0.18, 3.2, delta);

    const targetRotX = py * 0.16 + clampedVel * 0.012;
    const targetRotY = px * 0.24 + clampedVel * 0.018;
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetRotX, 4.0, delta);
    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetRotY, 4.0, delta);
  });

  return (
    <group>
      <group ref={groupRef} position={[0, 0.18, 0]}>
        {modelUrl ? (
          <Suspense fallback={<ProceduralMonolith scrollRef={scrollRef} />}>
            <CustomModel url={modelUrl} />
          </Suspense>
        ) : (
          <ProceduralMonolith scrollRef={scrollRef} />
        )}
      </group>

      {/* Dark circular pedestal + fine floor grid at y = -1.85 */}
      <group position={[0, -1.85, 0]}>
        <mesh position={[0, -0.08, 0]} receiveShadow>
          <cylinderGeometry args={[2.35, 2.65, 0.16, 48]} />
          <meshStandardMaterial
            color="#0b0f18"
            metalness={0.82}
            roughness={0.34}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
          <ringGeometry args={[2.3, 2.34, 64]} />
          <meshStandardMaterial
            color={motionConfig.accentColor}
            emissive={motionConfig.accentColor}
            emissiveIntensity={1.45}
            transparent
            opacity={0.55}
            toneMapped={false}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
          <ringGeometry args={[3.4, 3.43, 64]} />
          <meshBasicMaterial
            color={motionConfig.slateColor}
            transparent
            opacity={0.14}
          />
        </mesh>
        <gridHelper args={[26, 36, "#1e293b", "#0f172a"]} position={[0, 0, 0]} />
      </group>
    </group>
  );
}

/**
 * Instanced atmospheric particle field whose upward drift scales smoothly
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
      arr[i] = {
        x: (rand() - 0.5) * 20,
        y: rand() * 10 - 4,
        z: (rand() - 0.5) * 16,
        speed: 0.45 + rand() * 0.9,
        scale: 0.015 + rand() * 0.028,
        phase: rand() * Math.PI * 2,
        isCrimson: rand() > 0.88,
      };
    }
    return arr;
  }, [count]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const slate = new THREE.Color(motionConfig.slateColor);
    const crimson = new THREE.Color(motionConfig.accentColor);
    for (let i = 0; i < particles.length; i++) {
      mesh.setColorAt(i, particles[i].isCrimson ? crimson : slate);
    }
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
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
    const velDrift = Math.min(Math.abs(scrollRef?.current?.velocity ?? 0) * 0.08, 2.4);
    driftOffsetRef.current += delta * (0.28 + velDrift * 0.55);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const wrappedY = (((p.y + 4 + driftOffsetRef.current * p.speed) % 10.2) + 10.2) % 10.2 - 4;
      const driftX = p.x + Math.sin(t * 0.35 + p.phase) * 0.18;
      dummy.position.set(driftX, wrappedY, p.z);
      dummy.rotation.set(t * 0.4 + p.phase, t * 0.25 + p.phase, 0);
      dummy.scale.setScalar(p.scale * (1 + velDrift * 0.22));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial transparent opacity={0.55} />
    </instancedMesh>
  );
}

/**
 * Zero-re-render camera and depth-fog waypoint rig reading mutable scrollRef in useFrame.
 */
function CameraRig({ scrollRef, fogRef }) {
  const targetRef = useRef(null);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const progress = scrollRef?.current?.progress ?? 0;
    const wp = sampleWaypoint(progress);

    if (!targetRef.current) {
      targetRef.current = new THREE.Vector3(0, 0.1, 0);
    }
    const cam = state.camera;
    const targetVec = targetRef.current;

    cam.position.x = THREE.MathUtils.damp(
      cam.position.x,
      wp.pos[0],
      motionConfig.cameraDamping,
      delta
    );
    cam.position.y = THREE.MathUtils.damp(
      cam.position.y,
      wp.pos[1],
      motionConfig.cameraDamping,
      delta
    );
    cam.position.z = THREE.MathUtils.damp(
      cam.position.z,
      wp.pos[2],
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

  return (
    <>
      <color attach="background" args={[motionConfig.fogColor]} />
      <fog
        ref={fogRef}
        attach="fog"
        args={[motionConfig.fogColor, 4.5, 15.0]}
      />

      {/* Atmospheric obsidian / cool-slate / surgical-crimson lighting rig */}
      <ambientLight color="#cbd5e1" intensity={0.38} />
      <directionalLight color="#e2e8f0" intensity={1.8} position={[5, 7, 5]} />
      <directionalLight color="#38bdf8" intensity={0.75} position={[-5, 2.5, -4]} />
      <pointLight
        color={motionConfig.accentColor}
        intensity={2.2}
        distance={10}
        decay={2}
        position={[0, 0.2, 1.2]}
      />

      <CenterpieceRig scrollRef={scrollRef} modelUrl={modelUrl} />
      <AtmosphericParticles scrollRef={scrollRef} count={particleCount} />
      <CameraRig scrollRef={scrollRef} fogRef={fogRef} />

      {!isMobile && (
        <EffectComposer multisampling={0}>
          <Bloom
            luminanceThreshold={0.85}
            mipmapBlur
            intensity={0.55}
          />
          <Noise opacity={0.032} blendFunction={BlendFunction.OVERLAY} />
          <Vignette offset={0.22} darkness={0.72} />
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
          camera={{ position: [0.0, 0.4, 6.2], fov: 42, near: 0.1, far: 60 }}
          gl={{
            antialias: !isMobile,
            alpha: false,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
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
