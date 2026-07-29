'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { palette } from '@/lib/palette';
import { smoothstep } from '@/lib/math';
import { scatterTrees } from '@/lib/scatter';

const TRUNK_H = 2.2;

interface BuiltForest {
  meshes: THREE.InstancedMesh[];
  dispose: () => void;
}

/** Stable per-tree hash in [0,1) from world position (for occasional larches). */
function hash01(x: number, z: number): number {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Builds four InstancedMeshes (trunk + three foliage tiers) sharing one tree
 * layout. Each tree gets a deterministic position, scale, slight lean and a
 * per-instance colour: dark blue-green conifers with subtle variation, the
 * occasional muted autumn larch, and a dusting of snow on the highest trees near
 * the tree line. A few thousand conifers still cost only four draws.
 */
function buildForest(): BuiltForest {
  const trees = scatterTrees({ minX: -620, maxX: 620, minZ: -620, maxZ: 620 }, 11, 1337, 2600);

  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.42, TRUNK_H, 5).translate(0, TRUNK_H / 2, 0);
  // Three stacked tiers make a fuller, pointier fir than two.
  const lowerGeo = new THREE.ConeGeometry(3, 6.2, 8).translate(0, TRUNK_H + 3.0, 0);
  const midGeo = new THREE.ConeGeometry(2.2, 5.0, 8).translate(0, TRUNK_H + 6.0, 0);
  const upperGeo = new THREE.ConeGeometry(1.3, 3.6, 8).translate(0, TRUNK_H + 8.7, 0);
  const foliageGeo = [lowerGeo, midGeo, upperGeo];

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4a3a2a', roughness: 1 });
  const foliageMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.92,
    flatShading: true,
  });

  const n = trees.length;
  const trunk = new THREE.InstancedMesh(trunkGeo, trunkMat, n);
  const foliage = foliageGeo.map((g) => new THREE.InstancedMesh(g, foliageMat, n));

  const matrix = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const color = new THREE.Color();

  const forest = new THREE.Color(palette.forest);
  const deep = new THREE.Color(palette.forestDeep);
  const larch = new THREE.Color('#7e7e3a'); // muted olive — autumn larch
  const snow = new THREE.Color('#d3dadb');

  trees.forEach((t, i) => {
    euler.set(0, t.rotationY, 0);
    quat.setFromEuler(euler);
    pos.set(t.position[0], t.position[1], t.position[2]);
    scl.set(t.scale * t.slant, t.scale, t.scale * t.slant);
    matrix.compose(pos, quat, scl);
    trunk.setMatrixAt(i, matrix);

    // Base conifer green with per-tree variation.
    color.copy(deep).lerp(forest, t.tint);
    // ~7% of trees turn a muted larch gold (deterministic on position).
    const larchPick = hash01(t.position[0], t.position[2]);
    if (larchPick > 0.93) color.lerp(larch, (larchPick - 0.93) * 5 * 0.7);
    // Frost the highest trees near the tree line.
    const frost = smoothstep(40, 54, t.position[1]);
    if (frost > 0) color.lerp(snow, frost * 0.6);

    foliage.forEach((m) => {
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, color);
    });
  });

  [trunk, ...foliage].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.castShadow = true;
    m.receiveShadow = true;
    // An InstancedMesh culls against the base geometry's bounding sphere (a
    // single tree at the origin), which would wrongly hide the whole forest
    // when the origin leaves the frustum. Disable culling so it always draws.
    m.frustumCulled = false;
  });
  foliage.forEach((m) => {
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return {
    meshes: [trunk, ...foliage],
    dispose: () => {
      [trunkGeo, ...foliageGeo].forEach((g) => g.dispose());
      [trunkMat, foliageMat].forEach((m) => m.dispose());
      [trunk, ...foliage].forEach((m) => m.dispose());
    },
  };
}

export function Forest() {
  const forest = useMemo(() => buildForest(), []);
  useEffect(() => forest.dispose, [forest]);
  return (
    <group>
      {forest.meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </group>
  );
}
