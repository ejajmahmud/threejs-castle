/**
 * Deterministic instance-placement helpers for instanced meshes.
 *
 * Everything is seeded through `makeRng`, so the same inputs always produce the
 * same layout — important for SSR/hydration stability and for unit testing.
 */
import { makeRng } from './math';
import { isTreePlantable, terrainHeight } from './terrain';
import type { Vec3 } from './sun';

export interface TreeInstance {
  position: Vec3;
  /** Uniform-ish scale (height multiplier). */
  scale: number;
  rotationY: number;
  /** 0..1 tint mix toward a lighter/golden green for variation. */
  tint: number;
  /** Slightly squashed/stretched look. */
  slant: number;
}

export interface ScatterArea {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * Plant conifers across `area` on a jittered grid, keeping only points the
 * terrain accepts. `step` controls density; `seed` makes it reproducible.
 */
export function scatterTrees(
  area: ScatterArea,
  step: number,
  seed: number,
  maxCount = 4000,
): TreeInstance[] {
  const rng = makeRng(seed);
  const trees: TreeInstance[] = [];
  for (let x = area.minX; x < area.maxX; x += step) {
    for (let z = area.minZ; z < area.maxZ; z += step) {
      if (trees.length >= maxCount) return trees;
      const jx = x + (rng() - 0.5) * step * 1.4;
      const jz = z + (rng() - 0.5) * step * 1.4;
      // Thin out the canopy a little so it isn't a perfect lattice.
      if (rng() < 0.18) continue;
      if (!isTreePlantable(jx, jz)) continue;
      const y = terrainHeight(jx, jz);
      trees.push({
        position: [jx, y, jz],
        scale: 0.7 + rng() * 0.9,
        rotationY: rng() * Math.PI * 2,
        tint: rng(),
        slant: 0.85 + rng() * 0.3,
      });
    }
  }
  return trees;
}

export interface MerlonInstance {
  position: Vec3;
  rotationY: number;
}

/**
 * Evenly spaced merlons (the raised blocks of a crenellated parapet) around a
 * rectangular wall top of the given half-extents, at height `y`.
 */
export function ringMerlons(
  halfX: number,
  halfZ: number,
  y: number,
  spacing: number,
): MerlonInstance[] {
  const out: MerlonInstance[] = [];
  const countX = Math.max(2, Math.round((halfX * 2) / spacing));
  const countZ = Math.max(2, Math.round((halfZ * 2) / spacing));
  const stepX = (halfX * 2) / countX;
  const stepZ = (halfZ * 2) / countZ;
  for (let i = 0; i <= countX; i++) {
    const x = -halfX + i * stepX;
    out.push({ position: [x, y, -halfZ], rotationY: 0 });
    out.push({ position: [x, y, halfZ], rotationY: 0 });
  }
  for (let j = 1; j < countZ; j++) {
    const z = -halfZ + j * stepZ;
    out.push({ position: [-halfX, y, z], rotationY: Math.PI / 2 });
    out.push({ position: [halfX, y, z], rotationY: Math.PI / 2 });
  }
  return out;
}

/**
 * Positions for a horizontal band of `count` window units centred on a wall of
 * the given width, leaving `margin` at each end. Returned values are local X
 * offsets from the wall centre.
 */
export function windowBandOffsets(width: number, count: number, margin = 2): number[] {
  if (count <= 0) return [];
  const usable = width - margin * 2;
  if (count === 1) return [0];
  const gap = usable / (count - 1);
  return Array.from({ length: count }, (_, i) => -usable / 2 + i * gap);
}
