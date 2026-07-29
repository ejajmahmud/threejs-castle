/**
 * Day/night model.
 *
 * `timeOfDay` is a normalized clock in [0, 1):
 *   0.00 = midnight, 0.25 = sunrise, 0.50 = noon, 0.75 = sunset.
 *
 * Every function here is pure and Three.js-free: it returns plain numbers,
 * tuples or hex strings. The render layer converts these into THREE.Color /
 * THREE.Vector3 instances. This keeps the lighting logic fully unit-testable.
 */
import { palette } from './palette';
import { clamp, lerp, mixHex, smoothstep } from './math';

export type Vec3 = [number, number, number];

/** Wrap any time value into the [0, 1) day cycle. */
export function normalizeTime(timeOfDay: number): number {
  return ((timeOfDay % 1) + 1) % 1;
}

/**
 * The sun's angle along its arc. Returns 0 at sunrise, +π/2 at noon, π at
 * sunset and -π/2 (i.e. straight down) at midnight.
 */
export function sunArcAngle(timeOfDay: number): number {
  return (normalizeTime(timeOfDay) - 0.25) * Math.PI * 2;
}

/**
 * World-space position of the sun on a dome of the given radius. The arc is
 * biased slightly to the south (+Z) so shadows rake across the castle rather
 * than sitting directly behind it.
 */
export function getSunPosition(timeOfDay: number, radius = 600): Vec3 {
  const a = sunArcAngle(timeOfDay);
  return [Math.cos(a) * radius, Math.sin(a) * radius, radius * 0.22];
}

/** Sun elevation as a signed factor: +1 overhead, 0 at the horizon, -1 below. */
export function sunElevation(timeOfDay: number): number {
  return Math.sin(sunArcAngle(timeOfDay));
}

/**
 * Daylight factor in [0, 1]. Eases up through dawn and down through dusk using
 * the sun's elevation, with a soft transition band around the horizon.
 */
export function getDaylight(timeOfDay: number): number {
  return smoothstep(-0.12, 0.18, sunElevation(timeOfDay));
}

/** True once the scene has crossed into night (window lights, stars). */
export function isNight(timeOfDay: number): boolean {
  return getDaylight(timeOfDay) < 0.25;
}

/**
 * "Goldenness" of the light in [0, 1] — peaks when the sun is near the horizon
 * (sunrise / sunset) and falls to 0 at high noon and deep night.
 */
export function getGoldenFactor(timeOfDay: number): number {
  const e = sunElevation(timeOfDay);
  const nearHorizon = 1 - smoothstep(0, 0.35, Math.abs(e));
  const aboveGround = smoothstep(-0.18, 0.05, e);
  return clamp(nearHorizon * aboveGround);
}

/** Directional (sun/moon) light intensity. */
export function getSunIntensity(timeOfDay: number): number {
  const day = getDaylight(timeOfDay);
  const moon = (1 - day) * 0.22; // soft moonlight at night
  return day * 1.5 + moon;
}

/** Ambient/hemisphere fill intensity — never fully black so night stays legible. */
export function getAmbientIntensity(timeOfDay: number): number {
  return lerp(0.26, 0.55, getDaylight(timeOfDay));
}

/** Warm-to-white sun color, shifting amber near the horizon; cool at night. */
export function getSunColor(timeOfDay: number): string {
  const day = getDaylight(timeOfDay);
  if (day <= 0) return palette.moon;
  const golden = getGoldenFactor(timeOfDay);
  const daytime = mixHex(palette.sunNoon, palette.sunWarm, golden);
  return mixHex(palette.moon, daytime, day);
}

/** Sky dome top color for the current time. */
export function getSkyZenith(timeOfDay: number): string {
  return mixHex(palette.skyNight, palette.skyZenith, getDaylight(timeOfDay));
}

/** Sky horizon color, warmed toward amber at golden hour. */
export function getSkyHorizon(timeOfDay: number): string {
  const day = getDaylight(timeOfDay);
  const base = mixHex(palette.skyNightHorizon, palette.skyHorizon, day);
  return mixHex(base, palette.sunWarm, getGoldenFactor(timeOfDay) * 0.6);
}

/** Fog color — tracks the horizon so distant ridges dissolve seamlessly. */
export function getFogColor(timeOfDay: number): string {
  return getSkyHorizon(timeOfDay);
}

/** Strength of the warm glow in the castle windows (bright at night, off by day). */
export function getWindowLightIntensity(timeOfDay: number): number {
  return clamp(1 - getDaylight(timeOfDay) / 0.45);
}

/** Star-field opacity (visible only at night). */
export function getStarOpacity(timeOfDay: number): number {
  return clamp(1 - getDaylight(timeOfDay) / 0.3);
}

/** Hemisphere-light sky/ground colors for the current time. */
export function getHemisphereColors(timeOfDay: number): { sky: string; ground: string } {
  const day = getDaylight(timeOfDay);
  return {
    sky: mixHex(palette.skyNightHorizon, palette.skyDay, day),
    ground: mixHex('#0a0f1a', palette.forest, day),
  };
}

/** Human-readable clock time, e.g. `06:30`. */
export function formatClock(timeOfDay: number): string {
  const totalMinutes = Math.round(normalizeTime(timeOfDay) * 24 * 60) % (24 * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Coarse phase label for the time-of-day control. */
export function getPhaseLabel(timeOfDay: number): string {
  const t = normalizeTime(timeOfDay);
  if (t < 0.2 || t >= 0.85) return 'Night';
  if (t < 0.32) return 'Dawn';
  if (t < 0.44) return 'Morning';
  if (t < 0.6) return 'Midday';
  if (t < 0.72) return 'Afternoon';
  if (t < 0.85) return 'Dusk';
  return 'Night';
}
