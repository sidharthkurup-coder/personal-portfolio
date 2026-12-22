/**
 * Centralized tunable configuration for the persistent 3D atmospheric stage,
 * camera scroll choreography, sculptural morph states, orbiting satellites,
 * particle densities, palette, and spatial audio.
 */
export const motionConfig = {
  dpr: [1, 1.75],
  cameraDamping: 4.2,
  targetDamping: 5.0,
  idleBreathSpeed: 0.55,
  idleBreathAmp: 0.14,
  particleCountDesktop: 480,
  particleCountMobile: 150,
  warpStreakCountDesktop: 84,
  warpStreakCountMobile: 32,
  pylonCount: 12,
  baseFov: 44,
  maxFovBoost: 8.0,
  fogColor: "#07090d",
  accentColor: "#dc2626",
  slateColor: "#94a3b8",
  waypoints: [
    {
      id: "01 identity",
      stop: 0.0,
      pos: [-0.85, 0.35, 5.75],
      target: [0.35, 0.12, 0.0],
      fogNear: 5.4,
      fogFar: 19.0,
      audioFreq: 220,
      shardSpread: 0.22,
      ringEnergy: 0.92,
      pylonPulse: 0.72,
      cameraRoll: -0.03,
      satelliteRadius: 2.95,
      monolithScale: 1.06,
    },
    {
      id: "02 manifesto",
      stop: 0.14,
      pos: [3.2, 1.05, 4.45],
      target: [0.0, 0.0, 0.0],
      fogNear: 4.6,
      fogFar: 17.0,
      audioFreq: 280,
      shardSpread: 0.64,
      ringEnergy: 1.25,
      pylonPulse: 0.96,
      cameraRoll: 0.07,
      satelliteRadius: 3.45,
      monolithScale: 1.12,
    },
    {
      id: "03 academic",
      stop: 0.3,
      pos: [-3.0, 1.75, 4.75],
      target: [-0.35, 0.15, 0.0],
      fogNear: 4.8,
      fogFar: 17.5,
      audioFreq: 320,
      shardSpread: 0.32,
      ringEnergy: 0.88,
      pylonPulse: 0.82,
      cameraRoll: -0.05,
      satelliteRadius: 3.15,
      monolithScale: 0.96,
    },
    {
      id: "04 honours",
      stop: 0.45,
      pos: [0.0, 2.45, 4.35],
      target: [0.0, 0.28, 0.0],
      fogNear: 4.5,
      fogFar: 16.5,
      audioFreq: 390,
      shardSpread: 0.74,
      ringEnergy: 1.32,
      pylonPulse: 1.08,
      cameraRoll: 0.0,
      satelliteRadius: 3.6,
      monolithScale: 1.08,
    },
    {
      id: "05 domains",
      stop: 0.62,
      pos: [3.75, -0.25, 4.35],
      target: [0.3, -0.1, 0.0],
      fogNear: 4.6,
      fogFar: 17.0,
      audioFreq: 350,
      shardSpread: 0.52,
      ringEnergy: 1.12,
      pylonPulse: 0.92,
      cameraRoll: 0.08,
      satelliteRadius: 3.3,
      monolithScale: 1.02,
    },
    {
      id: "06 systems",
      stop: 0.8,
      pos: [-3.4, -0.45, 3.95],
      target: [0.0, 0.0, 0.0],
      fogNear: 4.2,
      fogFar: 16.0,
      audioFreq: 440,
      shardSpread: 0.88,
      ringEnergy: 1.48,
      pylonPulse: 1.24,
      cameraRoll: -0.08,
      satelliteRadius: 3.75,
      monolithScale: 1.15,
    },
    {
      id: "07 finale",
      stop: 1.0,
      pos: [0.0, 0.35, 7.6],
      target: [0.0, 0.0, 0.0],
      fogNear: 5.8,
      fogFar: 21.0,
      audioFreq: 240,
      shardSpread: 0.28,
      ringEnergy: 1.52,
      pylonPulse: 1.06,
      cameraRoll: 0.0,
      satelliteRadius: 4.1,
      monolithScale: 1.18,
    },
  ],
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Pure smoothstep waypoint sampler shared by AtmosphericStage and SpatialAudioEngine
 * so camera choreography, banking roll, sculptural morphing, satellites, depth fog,
 * and audio register stay locked.
 */
export function sampleWaypoint(rawProgress) {
  const waypoints = motionConfig.waypoints;
  const p = Math.min(1, Math.max(0, Number.isFinite(rawProgress) ? rawProgress : 0));

  if (p <= waypoints[0].stop) {
    const first = waypoints[0];
    return {
      pos: [...first.pos],
      target: [...first.target],
      fogNear: first.fogNear,
      fogFar: first.fogFar,
      audioFreq: first.audioFreq,
      shardSpread: first.shardSpread,
      ringEnergy: first.ringEnergy,
      pylonPulse: first.pylonPulse,
      cameraRoll: first.cameraRoll,
      satelliteRadius: first.satelliteRadius,
      monolithScale: first.monolithScale,
    };
  }

  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    if (p <= b.stop || i === waypoints.length - 2) {
      const span = Math.max(1e-6, b.stop - a.stop);
      const u = Math.min(1, Math.max(0, (p - a.stop) / span));
      const s = u * u * (3 - 2 * u); // smoothstep
      return {
        pos: [
          lerp(a.pos[0], b.pos[0], s),
          lerp(a.pos[1], b.pos[1], s),
          lerp(a.pos[2], b.pos[2], s),
        ],
        target: [
          lerp(a.target[0], b.target[0], s),
          lerp(a.target[1], b.target[1], s),
          lerp(a.target[2], b.target[2], s),
        ],
        fogNear: lerp(a.fogNear, b.fogNear, s),
        fogFar: lerp(a.fogFar, b.fogFar, s),
        audioFreq: lerp(a.audioFreq, b.audioFreq, s),
        shardSpread: lerp(a.shardSpread, b.shardSpread, s),
        ringEnergy: lerp(a.ringEnergy, b.ringEnergy, s),
        pylonPulse: lerp(a.pylonPulse, b.pylonPulse, s),
        cameraRoll: lerp(a.cameraRoll, b.cameraRoll, s),
        satelliteRadius: lerp(a.satelliteRadius, b.satelliteRadius, s),
        monolithScale: lerp(a.monolithScale, b.monolithScale, s),
      };
    }
  }

  const last = waypoints[waypoints.length - 1];
  return {
    pos: [...last.pos],
    target: [...last.target],
    fogNear: last.fogNear,
    fogFar: last.fogFar,
    audioFreq: last.audioFreq,
    shardSpread: last.shardSpread,
    ringEnergy: last.ringEnergy,
    pylonPulse: last.pylonPulse,
    cameraRoll: last.cameraRoll,
    satelliteRadius: last.satelliteRadius,
    monolithScale: last.monolithScale,
  };
}
