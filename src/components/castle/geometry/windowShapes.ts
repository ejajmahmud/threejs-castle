import * as THREE from 'three';

/**
 * Cached geometry for a unit Romanesque round-arched window: a rectangle topped
 * by a semicircle. Built once and shared by every window in the scene (origin at
 * the bottom-centre, lying in the XY plane facing +Z; components scale it).
 *
 * Unit dimensions: width = 1, straight height = 1.35, arch radius = 0.5, so the
 * total height is 1.85.
 *
 * The **frame** is an *extruded ring* — an arched stone surround with a real
 * opening punched through it. Crucially it stands **proud of the wall** (the
 * walls are solid boxes with no cut-outs), so the glass pane set just in front of
 * the wall surface shows through the opening and glows warm at night, instead of
 * being buried inside the solid wall as a flush/recessed pane would be. The
 * surround's inner reveal walls catch ambient occlusion and shadow, which is what
 * reads as a real recessed window.
 */
const STRAIGHT = 1.35;
const HALF_W = 0.5;
export const WINDOW_UNIT_HEIGHT = STRAIGHT + HALF_W;

/** Stone surround thickness, in unit space. */
const BORDER = 0.13;
/** How far the surround stands proud of the wall face, in unit space. */
export const FRAME_DEPTH = 0.24;
/** Local +Z of the glass pane: just proud of the wall, set back within the surround. */
export const GLASS_Z = 0.05;

/** An arched outline (rectangle + semicircular head) traced onto a path. */
function archOutline(path: THREE.Path | THREE.Shape, w: number, yBottom: number) {
  path.moveTo(-w, yBottom);
  path.lineTo(-w, STRAIGHT);
  path.absarc(0, STRAIGHT, w, Math.PI, 0, true);
  path.lineTo(w, yBottom);
  path.lineTo(-w, yBottom);
}

/** Filled arched plate (used for the glass pane). */
function buildArchedPlate(w: number, yBottom: number): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  archOutline(shape, w, yBottom);
  return new THREE.ShapeGeometry(shape, 16);
}

/** Extruded arched ring (the stone surround), standing proud of the wall. */
function buildFrame(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  archOutline(shape, HALF_W, 0);
  const iw = HALF_W - BORDER;
  const hole = new THREE.Path();
  archOutline(hole, iw, BORDER);
  shape.holes.push(hole);

  // Extrudes from z = 0 (on the wall) to z = +FRAME_DEPTH (proud, outward).
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: FRAME_DEPTH,
    bevelEnabled: false,
    curveSegments: 16,
  });
  geo.computeVertexNormals();
  return geo;
}

let frameGeo: THREE.ExtrudeGeometry | null = null;
let glassGeo: THREE.ShapeGeometry | null = null;

/** Full-size extruded stone surround with a punched opening, standing proud. */
export function archedFrameGeometry(): THREE.ExtrudeGeometry {
  if (!frameGeo) frameGeo = buildFrame();
  return frameGeo;
}

/**
 * Glass pane that fills the opening, sized a hair larger than the hole on every
 * side so its edges tuck behind the surround (no see-through gap).
 */
export function archedGlassGeometry(): THREE.ShapeGeometry {
  if (!glassGeo) glassGeo = buildArchedPlate(HALF_W - BORDER + 0.03, BORDER - 0.03);
  return glassGeo;
}
