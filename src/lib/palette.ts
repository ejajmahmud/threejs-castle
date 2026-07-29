/**
 * Color palette for the Neuschwanstein scene.
 *
 * Hex values were derived from photographic reference of the real castle:
 * near-white limestone walls, steep blue-grey slate roofs, a lone red-brick
 * gatehouse, gilded finials, and a misty Bavarian-Alpine setting. The strong
 * value contrast between the pale walls and dark roofs is the single most
 * iconic read of the silhouette, so the constants are kept deliberately
 * separated rather than blended.
 */
export const palette = {
  // Main castle body — white/off-white limestone cladding.
  walls: '#EDE7DA',
  wallsShadow: '#B7B2A6',
  // Steep slate roofs and spires — dark blue-grey.
  roof: '#46505C',
  roofHighlight: '#6E7B89',
  // The gatehouse is the only warm-toned building (red brick).
  brick: '#9E4A3C',
  brickLight: '#B86552',
  // Yellow-limestone court-facing fronts of the gatehouse.
  limestoneWarm: '#D8C68A',
  // Gilded finials, weathervanes and trim.
  gold: '#C9A227',
  // Window dressings (pale stone frames) and dark recessed glass.
  windowFrame: '#F7F3EA',
  windowGlass: '#2C3A45',
  // Warm interior glow used for lit windows at night.
  windowLit: '#FFCB73',
  // Bare grey rock the castle grows out of.
  rock: '#8C8579',
  rockDark: '#6B655B',
  // Dense alpine conifer forest.
  forest: '#2F4A33',
  forestDeep: '#22381F',
  forestGold: '#B08A2E',
  // Distant ridgelines and snow caps.
  ridgeNear: '#5E6E78',
  ridgeFar: '#8FA6BC',
  snow: '#EAF1F6',
  // Water — alpine lakes.
  water: '#3C6E84',
  // Sky gradient (day).
  skyDay: '#7FB3DD',
  skyZenith: '#5C94C8',
  skyHorizon: '#CFE3F0',
  // Night tones (deep — the moon, stars and lit windows carry the scene).
  skyNight: '#05080F',
  skyNightHorizon: '#141B30',
  star: '#FFF7E0',
  // Sun/moon disc tints.
  sunWarm: '#FFE3B0',
  sunNoon: '#FFFBF0',
  moon: '#C9D6F0',
} as const;

export type PaletteKey = keyof typeof palette;
