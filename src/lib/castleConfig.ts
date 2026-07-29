/**
 * Layout configuration for the castle.
 *
 * Coordinate convention (1 unit ≈ 1 metre):
 *   +X = east  (the low Gatehouse end of the ridge)
 *   -X = west  (the high Palas end, the prow over the gorge)
 *   +Z = south (the Bower / sunny side)
 *   -Z = north (the Knights' House, Square Tower and gorge side)
 *    Y = up
 *
 * The real castle sits on a blasted-flat summit with two terraces: a lower
 * eastern courtyard and a higher western one. Buildings step UP and WEST from
 * the dark red Gatehouse toward the towering white Palas — that asymmetric
 * crescendo is the whole silhouette, so the numbers below encode it directly.
 */
import type { Vec3 } from './sun';

export type { Vec3 };

/** Ground heights of the two courtyard terraces. */
export const TERRACE = {
  lower: 0,
  upper: 7,
} as const;

export type BuildingMaterial = 'limestone' | 'brick';
export type RoofKind = 'twin-gable' | 'gable' | 'flat-parapet' | 'none';

export interface Building {
  id: string;
  label: string;
  /** Base-centre position; `y` is the ground level the building rises from. */
  center: Vec3;
  /** [width (X), height to eaves, depth (Z)]. */
  size: Vec3;
  rotationY?: number;
  material: BuildingMaterial;
  roof: RoofKind;
  /** Roof apex height above the eaves (for gabled roofs). */
  roofHeight?: number;
}

/** The masses that make up the castle, ordered east → west along the ridge. */
export const BUILDINGS: Building[] = [
  {
    id: 'gatehouse',
    label: 'Gatehouse (Torhaus)',
    center: [60, TERRACE.lower, 0],
    size: [17, 22, 23],
    material: 'brick',
    roof: 'gable',
    roofHeight: 7,
  },
  {
    id: 'knights-house',
    label: "Knights' House (Ritterhaus)",
    center: [-1, TERRACE.upper, -13.5],
    size: [36, 21, 10],
    material: 'limestone',
    roof: 'gable',
    roofHeight: 7,
  },
  {
    id: 'bower',
    label: 'Bower (Kemenate)',
    center: [-4, TERRACE.upper, 13.5],
    size: [27, 17, 9],
    material: 'limestone',
    roof: 'gable',
    roofHeight: 6,
  },
  {
    id: 'palas-east',
    label: 'Palas — east hall',
    center: [-29, TERRACE.upper, -0.5],
    size: [22, 39, 27],
    rotationY: 0,
    material: 'limestone',
    roof: 'twin-gable',
    roofHeight: 13,
  },
  {
    id: 'palas-west',
    label: 'Palas — west hall',
    center: [-50.5, TERRACE.upper + 1.5, 2.5],
    size: [20, 42, 27],
    rotationY: 0.22, // ~12.5° bend so the plan is not collinear
    material: 'limestone',
    roof: 'twin-gable',
    roofHeight: 13,
  },
];

export interface SquareTower {
  id: string;
  label: string;
  center: Vec3;
  /** Side length of the square shaft. */
  side: number;
  /** Height of the shaft to the parapet. */
  height: number;
  /** Height of the spire/cap above the parapet. */
  capHeight: number;
  /** 'pinnacle' adds a ring of corner spirelets (the iconic 65 m tower). */
  capKind: 'pyramidal' | 'pinnacle';
}

export const SQUARE_TOWERS: SquareTower[] = [
  {
    id: 'square-tower',
    label: 'Square Tower',
    center: [13, TERRACE.upper, -15],
    side: 9,
    height: 45,
    capHeight: 14,
    capKind: 'pyramidal',
  },
  {
    id: 'palas-stair-tower',
    label: 'Palas Stair Tower',
    center: [-39, TERRACE.upper, -11.5],
    side: 8.5,
    height: 62,
    capHeight: 18,
    capKind: 'pinnacle',
  },
];

export interface RoundTower {
  id: string;
  label?: string;
  center: Vec3;
  radius: number;
  /** Height of the cylindrical drum. */
  height: number;
  /** Height of the conical spire above the drum. */
  spireHeight: number;
  /** Optional flag flown from the finial. */
  flag?: boolean;
}

export const ROUND_TOWERS: RoundTower[] = [
  // Pair of slim stair towers flanking the gatehouse archway (east face).
  {
    id: 'gate-turret-n',
    label: 'Gatehouse turret',
    center: [64.5, TERRACE.lower, -8.5],
    radius: 3,
    height: 27,
    spireHeight: 11,
    flag: true,
  },
  {
    id: 'gate-turret-s',
    center: [64.5, TERRACE.lower, 8.5],
    radius: 3,
    height: 27,
    spireHeight: 11,
    flag: true,
  },
  // Slender stair turrets bristling around the Palas.
  {
    id: 'palas-turret-sw',
    center: [-58, TERRACE.upper + 1.5, -7],
    radius: 3.2,
    height: 50,
    spireHeight: 16,
    flag: true,
  },
  {
    id: 'palas-turret-se',
    center: [-55, TERRACE.upper + 1.5, 12],
    radius: 2.8,
    height: 44,
    spireHeight: 14,
  },
  {
    id: 'palas-turret-ne',
    center: [-20, TERRACE.upper, -12],
    radius: 2.6,
    height: 41,
    spireHeight: 13,
    flag: true,
  },
  {
    id: 'palas-turret-s',
    center: [-30, TERRACE.upper, 14],
    radius: 2.4,
    height: 36,
    spireHeight: 12,
  },
];

/** Paved courtyard planes (drawn as flagstone ground inside the walls). */
export const COURTYARDS = [
  { id: 'lower-court', center: [34, TERRACE.lower, 0] as Vec3, size: [34, 26] as [number, number] },
  { id: 'upper-court', center: [-6, TERRACE.upper, 0] as Vec3, size: [38, 30] as [number, number] },
];

/** Overall east–west footprint of the built structure (excludes terrain). */
export const CASTLE_BOUNDS = {
  east: 72,
  west: -62,
  north: -20,
  south: 20,
  baseY: TERRACE.lower,
  peakY: SQUARE_TOWERS[1].center[1] + SQUARE_TOWERS[1].height + SQUARE_TOWERS[1].capHeight,
} as const;

/** Approximate horizontal centre of the castle, handy for camera framing. */
export const CASTLE_CENTER: Vec3 = [
  (CASTLE_BOUNDS.east + CASTLE_BOUNDS.west) / 2,
  TERRACE.upper + 12,
  0,
];
