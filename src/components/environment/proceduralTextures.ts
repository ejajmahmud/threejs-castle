import * as THREE from 'three';

/**
 * Procedurally generated PBR detail maps, built once on a 2D canvas and shared.
 *
 * These exist purely to break the "flat matte plastic" read of large untextured
 * MeshStandardMaterial surfaces: a fine tileable normal map gives stone and
 * slate some micro-relief, and a matching roughness map mottles the sheen so the
 * key light grazes them unevenly. Everything is seamlessly tileable and cached.
 *
 * Client-only (canvas): returns a blank 1×1 texture under SSR.
 */

function blankTexture(): THREE.Texture {
  return new THREE.Texture();
}

/** Tileable value noise: hashed lattice with smoothstep interpolation, period-wrapped. */
function makeNoise(period: number, seed: number) {
  const hash = (ix: number, iy: number) => {
    const x = ((ix % period) + period) % period;
    const y = ((iy % period) + period) % period;
    const s = Math.sin((x * 127.1 + y * 311.7 + seed * 53.7) * 0.0241) * 43758.5453;
    return s - Math.floor(s);
  };
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return (fx: number, fy: number) => {
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const tx = smooth(fx - x0);
    const ty = smooth(fy - y0);
    const a = hash(x0, y0);
    const b = hash(x0 + 1, y0);
    const c = hash(x0, y0 + 1);
    const d = hash(x0 + 1, y0 + 1);
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  };
}

interface FieldOptions {
  size: number;
  /** Octaves: [latticePeriod, amplitude] pairs (period is in lattice cells). */
  octaves: [number, number][];
  /** Optional warp applied to the sampling coordinate (for stratified rock/slate). */
  warp?: (u: number, v: number) => [number, number];
  seed?: number;
}

/** Build a seamless [0,1] height field as a Float array (row-major, size×size). */
function buildHeightField({ size, octaves, warp, seed = 1 }: FieldOptions): Float32Array {
  const noises = octaves.map(([period], i) => makeNoise(period, seed + i * 17));
  const field = new Float32Array(size * size);
  let min = Infinity;
  let max = -Infinity;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let u = x / size;
      let v = y / size;
      if (warp) [u, v] = warp(u, v);
      let h = 0;
      octaves.forEach(([period, amp], i) => {
        h += amp * noises[i](u * period, v * period);
      });
      field[y * size + x] = h;
      if (h < min) min = h;
      if (h > max) max = h;
    }
  }
  const inv = max > min ? 1 / (max - min) : 1;
  for (let i = 0; i < field.length; i++) field[i] = (field[i] - min) * inv;
  return field;
}

/** Convert a tileable height field to a normal-map CanvasTexture (Sobel). */
function normalTextureFromField(
  field: Float32Array,
  size: number,
  strength: number,
): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const at = (x: number, y: number) =>
    field[(((y % size) + size) % size) * size + (((x % size) + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      // Normal = normalize(-dx, -dy, 1), encoded to [0,255].
      const len = Math.hypot(dx, dy, 1);
      const nx = -dx / len;
      const ny = -dy / len;
      const nz = 1 / len;
      const o = (y * size + x) * 4;
      img.data[o] = (nx * 0.5 + 0.5) * 255;
      img.data[o + 1] = (ny * 0.5 + 0.5) * 255;
      img.data[o + 2] = (nz * 0.5 + 0.5) * 255;
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  // Normal maps must stay in linear space.
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

/** Convert a height field to a greyscale roughness CanvasTexture in [lo, hi]. */
function roughnessTextureFromField(
  field: Float32Array,
  size: number,
  lo: number,
  hi: number,
): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < field.length; i++) {
    const g = (lo + (hi - lo) * field[i]) * 255;
    const o = i * 4;
    img.data[o] = img.data[o + 1] = img.data[o + 2] = g;
    img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

let stoneN: THREE.Texture | null = null;
let stoneR: THREE.Texture | null = null;
let slateN: THREE.Texture | null = null;
let rockN: THREE.Texture | null = null;
let waterN: THREE.Texture | null = null;

/** Fine limestone micro-relief (ashlar courses + grain). */
export function stoneNormalTexture(): THREE.Texture {
  if (stoneN) return stoneN;
  if (typeof document === 'undefined') return (stoneN = blankTexture());
  const size = 256;
  // Faint horizontal coursing plus isotropic grain.
  const field = buildHeightField({
    size,
    seed: 11,
    octaves: [
      [4, 0.5],
      [9, 0.28],
      [24, 0.16],
      [64, 0.08],
    ],
    warp: (u, v) => [u, v * 1.0 + Math.sin(u * Math.PI * 8) * 0.004],
  });
  stoneN = normalTextureFromField(field, size, 2.2);
  return stoneN;
}

/** Mottled stone roughness (slightly polished hollows, rougher proud grain). */
export function stoneRoughnessTexture(): THREE.Texture {
  if (stoneR) return stoneR;
  if (typeof document === 'undefined') return (stoneR = blankTexture());
  const size = 256;
  const field = buildHeightField({
    size,
    seed: 4,
    octaves: [
      [6, 0.6],
      [18, 0.3],
      [48, 0.1],
    ],
  });
  stoneR = roughnessTextureFromField(field, size, 0.78, 1.0);
  return stoneR;
}

/** Slate roof relief: strong horizontal rows of overlapping tiles. */
export function slateNormalTexture(): THREE.Texture {
  if (slateN) return slateN;
  if (typeof document === 'undefined') return (slateN = blankTexture());
  const size = 256;
  // Strong banding in v (rows) with a little break-up in u (individual slates).
  const rows = makeNoise(32, 3);
  const grain = makeNoise(48, 9);
  const field = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = y / size;
      const u = x / size;
      const band = Math.abs(((v * 14) % 1) - 0.5) * 2; // sawtooth rows
      const h = band * 0.7 + grain(u * 48, v * 14) * 0.18 + rows(u * 6, v * 14) * 0.12;
      field[y * size + x] = h;
    }
  }
  slateN = normalTextureFromField(field, size, 3.2);
  return slateN;
}

/** Gentle wind-ripple relief for water (a scrolling normal map). */
export function waterNormalTexture(): THREE.Texture {
  if (waterN) return waterN;
  if (typeof document === 'undefined') return (waterN = blankTexture());
  const size = 256;
  // Soft crossed wave trains plus a little chop, kept tileable.
  const chop = makeNoise(40, 5);
  const field = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const h =
        Math.sin(u * 3 + Math.cos(v * 2) * 0.6) * 0.5 +
        Math.sin(v * 4 - Math.sin(u * 2) * 0.5) * 0.35 +
        chop((x / size) * 40, (y / size) * 40) * 0.18;
      field[y * size + x] = h;
    }
  }
  waterN = normalTextureFromField(field, size, 1.4);
  return waterN;
}

/** Coarse, blocky rock relief for the crag and bare ground. */
export function rockNormalTexture(): THREE.Texture {
  if (rockN) return rockN;
  if (typeof document === 'undefined') return (rockN = blankTexture());
  const size = 256;
  const field = buildHeightField({
    size,
    seed: 21,
    octaves: [
      [3, 0.6],
      [7, 0.32],
      [16, 0.2],
      [40, 0.12],
    ],
  });
  rockN = normalTextureFromField(field, size, 3.0);
  return rockN;
}
