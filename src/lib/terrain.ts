/**
 * Procedural landscape heightfield.
 *
 * `terrainHeight(x, z)` is a pure, deterministic function (layered sines — no
 * `Math.random`) describing the broad valley around the castle: rolling
 * forested foothills that climb toward a flattened summit, a basin to the
 * north holding the lakes, and a narrow gorge slot behind the ridge. The bare
 * rock crag the castle actually stands on is modelled separately; here we just
 * clamp the summit so that crag has something to sit on.
 *
 * Both the terrain mesh and the forest scatter sample this function, which is
 * what keeps the trees planted exactly on the ground.
 */
import { smoothstep } from './math';

export const WORLD = {
  /** Lake surface height in the valley basin. */
  waterLevel: -70,
  /** Above this, terrain reads as snow-capped peaks. */
  snowLine: 58,
  /** Nominal valley floor before noise. */
  valleyFloor: -86,
  /** Horizontal centre of the castle massif (matches the crag pedestal). */
  center: [5, 0] as [number, number],
} as const;

/** A few octaves of cheap value-ish noise built from sines (deterministic). */
function layeredNoise(x: number, z: number): number {
  let h = 0;
  h += Math.sin(x * 0.012 + 1.7) * Math.cos(z * 0.0105 - 0.5) * 24;
  h += Math.sin(x * 0.03 - 2.1) * Math.cos(z * 0.026 + 1.2) * 10;
  h += Math.sin(x * 0.065 + 0.3) * Math.cos(z * 0.058 + 2.4) * 4;
  h += Math.sin(x * 0.15 - 1.1) * Math.cos(z * 0.13 + 0.7) * 1.6;
  return h;
}

/** Normalized elliptical distance from the castle centre (elongated along X). */
function massifDistance(x: number, z: number): number {
  const dx = (x - WORLD.center[0]) / 185;
  const dz = (z - WORLD.center[1]) / 140;
  return Math.sqrt(dx * dx + dz * dz);
}

export function terrainHeight(x: number, z: number): number {
  let h = WORLD.valleyFloor + layeredNoise(x, z);

  // Broad hill rising toward the castle summit.
  const d = massifDistance(x, z);
  const hill = (1 - smoothstep(0.12, 1.0, d)) * 96;
  h += hill;

  // Flatten the very top so the rock crag / courtyards have a base to rest on.
  const plateauMask = 1 - smoothstep(0.0, 0.17, d);
  h = h * (1 - plateauMask) + Math.min(h, -2) * plateauMask;

  // Raise the far (north) rim of the gorge into a forested knoll — the high
  // ground the Marienbrücke lands on (the famous viewpoint). Without it the
  // north bank falls straight away into the valley and the bridge would project
  // out to nothing. Localised in x near the bridge and falling away to the north.
  const northRim =
    Math.exp(-Math.pow((z + 67) / 11, 2)) * smoothstep(85, 26, Math.abs(x - WORLD.center[0]));
  h += northRim * 44;

  // Carve the Pöllat gorge: a narrow deep slot between the castle ridge and that
  // north rim. Applied after the rim so the slot stays deep where they meet.
  const gorge =
    Math.exp(-Math.pow((z + 46) / 12, 2)) * smoothstep(70, 28, Math.abs(x - WORLD.center[0]));
  h -= gorge * 58;

  return h;
}

/** Surface normal-ish steepness proxy, sampled by finite differences. */
export function terrainSlope(x: number, z: number, eps = 3): number {
  const hx = terrainHeight(x + eps, z) - terrainHeight(x - eps, z);
  const hz = terrainHeight(x, z + eps) - terrainHeight(x, z - eps);
  return Math.sqrt(hx * hx + hz * hz) / (2 * eps);
}

/**
 * Whether a conifer may grow at (x, z): on vegetated slopes between the
 * shoreline and the tree line, off the bare castle crag, and not on the
 * steepest cliffs.
 */
export function isTreePlantable(x: number, z: number): boolean {
  const h = terrainHeight(x, z);
  if (h < WORLD.waterLevel + 3 || h > WORLD.snowLine - 6) return false;
  const d = massifDistance(x, z);
  if (d < 0.19) return false; // bare rock around the castle
  if (terrainSlope(x, z) > 1.15) return false; // sheer cliff faces
  return true;
}
