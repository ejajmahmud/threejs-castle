'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { palette } from '@/lib/palette';
import { clamp, smoothstep } from '@/lib/math';
import { terrainHeight, terrainSlope, WORLD } from '@/lib/terrain';
import { rockNormalTexture } from './proceduralTextures';

const TERRAIN_SIZE = 1600;
const TERRAIN_SEG = 220;

// Palette colours are constant, so build them once at module scope rather than
// allocating ~6 THREE.Color objects per vertex across ~48k terrain vertices.
const C_FOREST = new THREE.Color(palette.forest);
const C_FOREST_DEEP = new THREE.Color(palette.forestDeep);
const C_ROCK = new THREE.Color(palette.rock);
const C_ROCK_DARK = new THREE.Color(palette.rockDark);
const C_SNOW = new THREE.Color(palette.snow);
const C_LAKEBED = new THREE.Color('#33505d');
const C_SCRATCH = new THREE.Color();

/** Pick a vertex colour from altitude and steepness (forest → rock → snow). */
function landColor(x: number, z: number, h: number, target: THREE.Color) {
  if (h < WORLD.waterLevel + 2) {
    target.copy(C_LAKEBED);
    return;
  }
  const slope = terrainSlope(x, z);
  const rockiness = smoothstep(0.45, 1.0, slope);
  const altitude = smoothstep(WORLD.snowLine - 30, WORLD.snowLine - 4, h);

  // Base ground: deep forest in hollows, lighter green on open slopes.
  const shade = smoothstep(WORLD.waterLevel, 10, h);
  target.copy(C_FOREST_DEEP).lerp(C_FOREST, shade);
  // Expose rock on steep ground and high altitude.
  const rockMix = clamp(Math.max(rockiness, altitude * 0.8));
  const rockShade = C_SCRATCH.copy(C_ROCK_DARK).lerp(C_ROCK, smoothstep(0, 60, h));
  target.lerp(rockShade, rockMix);
  // Snow caps.
  if (h > WORLD.snowLine - 10) {
    target.lerp(C_SNOW, smoothstep(WORLD.snowLine - 10, WORLD.snowLine + 6, h));
  }
}

function BroadTerrain() {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, TERRAIN_SEG, TERRAIN_SEG);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = terrainHeight(x, z);
      pos.setY(i, h);
      landColor(x, z, h, c);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors roughness={1} metalness={0} />
    </mesh>
  );
}

/** Deterministic ridged noise for the crag faces. */
function cragNoise(x: number, y: number, z: number): number {
  return (
    Math.sin(x * 0.4 + y * 0.2) * 1.4 +
    Math.sin(z * 0.5 - y * 0.3) * 1.4 +
    Math.sin(x * 0.9 + z * 0.7) * 0.7
  );
}

/** The bare rock outcrop the castle grows out of. */
function Crag() {
  const geometry = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(1, 5);
    // Stretch into a long ridge so it carries the whole castle: long in X,
    // narrow in Z, tall in Y.
    geo.scale(98, 32, 38);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = cragNoise(v.x, v.y, v.z);
      // Push out along the horizontal for craggy faces, flatten the very top.
      const topFactor = smoothstep(18, 30, v.y);
      v.x += n * 2.1 * (1 - topFactor);
      v.z += n * 1.8 * (1 - topFactor);
      v.y += n * 1.0 * (1 - topFactor) - topFactor * 2.5;
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      color: palette.rock,
      roughness: 1,
      flatShading: true,
    });
    // Blocky rock relief across the bare outcrop the castle stands on.
    const n = rockNormalTexture();
    n.repeat.set(7, 7);
    m.normalMap = n;
    m.normalScale = new THREE.Vector2(1.1, 1.1);
    return m;
  }, []);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  // Positioned so the flattened top sits just under the courtyards.
  return (
    <mesh geometry={geometry} material={material} position={[5, -22, 0]} castShadow receiveShadow />
  );
}

export function Terrain() {
  return (
    <group>
      <BroadTerrain />
      <Crag />
    </group>
  );
}
