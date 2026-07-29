import * as THREE from 'three';

/**
 * A gable-roof prism: a ridge running along the local X axis with two pitched
 * faces falling to the eaves at ±depth/2 and triangular gable ends at ±width/2.
 * The base sits at y = 0 so it can be dropped straight onto a building's eaves.
 */
export function gablePrismGeometry(
  width: number,
  depth: number,
  height: number,
): THREE.BufferGeometry {
  const hw = width / 2;
  const hd = depth / 2;
  const h = height;

  // Corner vertices.
  const A: THREE.Vector3Tuple = [-hw, 0, -hd];
  const B: THREE.Vector3Tuple = [hw, 0, -hd];
  const C: THREE.Vector3Tuple = [hw, 0, hd];
  const D: THREE.Vector3Tuple = [-hw, 0, hd];
  const R0: THREE.Vector3Tuple = [-hw, h, 0]; // ridge, west end
  const R1: THREE.Vector3Tuple = [hw, h, 0]; // ridge, east end

  const tris: THREE.Vector3Tuple[][] = [
    // North pitch (faces -Z): A -> R0 -> R1, A -> R1 -> B
    [A, R0, R1],
    [A, R1, B],
    // South pitch (faces +Z): D -> C -> R1, D -> R1 -> R0
    [D, C, R1],
    [D, R1, R0],
    // West gable triangle (faces -X)
    [A, D, R0],
    // East gable triangle (faces +X)
    [B, R1, C],
  ];

  const positions: number[] = [];
  const uvs: number[] = [];
  for (const tri of tris) {
    for (const v of tri) {
      positions.push(v[0], v[1], v[2]);
      // Planar UV: u along the ridge (X), v from eave (0) up to ridge (1), so
      // slate courses run horizontally regardless of which pitch/gable it is.
      uvs.push((v[0] + hw) / width, v[1] / h);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * A four-sided "crow-stepped" gable wall outline used on the gatehouse: a
 * stepped triangular plate in the XY plane (origin at bottom-centre).
 */
export function crowStepGableShape(width: number, height: number, steps = 4): THREE.ShapeGeometry {
  const hw = width / 2;
  const stepH = height / steps;
  const stepW = hw / steps;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-hw, 0);
  // Left side stepping up to the apex.
  for (let i = 0; i < steps; i++) {
    const x = -hw + i * stepW;
    const y = i * stepH;
    shape.lineTo(x, y + stepH);
    shape.lineTo(x + stepW, y + stepH);
  }
  // Right side stepping down.
  for (let i = 0; i < steps; i++) {
    const x = hw - i * stepW;
    const y = height - i * stepH;
    shape.lineTo(x, y - stepH);
    shape.lineTo(x - stepW, y - stepH);
  }
  shape.lineTo(hw, 0);
  shape.lineTo(-hw, 0);
  return new THREE.ShapeGeometry(shape);
}
