/**
 * Centralized tunable configuration for the persistent 3D atmospheric stage,
 * camera scroll choreography, sculptural morph states, particle densities,
 * palette, and spatial audio.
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
  baseFov: 42,
  maxFovBoost: 5.5,
  fogColor: "#07090d",
  accentColor: "#dc2626",
  slateColor: "#94a3b8",
  waypoints: [
    {
      id: "01 identity",
      stop: 0.0,
      pos: [0.0, 0.4, 6.2],
      target: [0.0, 0.1, 0.0],
      fogNear: 5.2,
      fogFar: 18.0,
      audioFreq: 220,
      shardSpread: 0.08,
      ringEnergy: 0.65,
      pylonPulse: 0.5,
    },
    {
      id: "02 manifesto",
      stop: 0.14,
      pos: [2.8, 0.9, 4.8],
      target: [0.0, 0.0, 0.0],
      fogNear: 4.6,
      fogFar: 16.5,
      audioFreq: 280,
      shardSpread: 0.54,
      ringEnergy: 1.05,
      pylonPulse: 0.88,
    },
    {
      id: "03 academic",
      stop: 0.3,
      pos: [-2.6, 1.4, 5.0],
      target: [-0.4, 0.2, 0.0],
      fogNear: 4.8,
      fogFar: 17.0,
      audioFreq: 320,
      shardSpread: 0.28,
      ringEnergy: 0.78,
      pylonPulse: 0.72,
    },
    {
      id: "04 honours",
      stop: 0.45,
      pos: [0.0, 2.2, 4.4],
      target: [0.0, 0.3, 0.0],
      fogNear: 4.4,
      fogFar: 16.0,
      audioFreq: 390,
      shardSpread: 0.68,
      ringEnergy: 1.2,
      pylonPulse: 1.0,
    },
    {
      id: "05 domains",
      stop: 0.62,
      pos: [3.4, -0.3, 4.6],
      target: [0.3, -0.1, 0.0],
      fogNear: 4.6,
      fogFar: 16.5,
      audioFreq: 350,
      shardSpread: 0.44,
      ringEnergy: 0.96,
      pylonPulse: 0.84,
    },
    {
      id: "06 systems",
      stop: 0.8,
      pos: [-3.1, -0.5, 4.2],
      target: [0.0, 0.0, 0.0],
      fogNear: 4.2,
      fogFar: 15.5,
      audioFreq: 440,
      shardSpread: 0.78,
      ringEnergy: 1.28,
      pylonPulse: 1.12,
    },
    {
      id: "07 finale",
      stop: 1.0,
      pos: [0.0, 0.2, 7.4],
      target: [0.0, 0.0, 0.0],
      fogNear: 5.5,
      fogFar: 20.0,
      audioFreq: 240,
      shardSpread: 0.2,
      ringEnergy: 1.4,
      pylonPulse: 0.98,
    },
  ],
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Pure smoothstep waypoint sampler shared by AtmosphericStage and SpatialAudioEngine
 * so camera choreography, sculptural morphing, depth fog, and audio register stay locked.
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
  };
}
