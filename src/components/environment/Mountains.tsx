'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { palette } from '@/lib/palette';
import { clamp, makeRng, smoothstep } from '@/lib/math';

interface Peak {
  position: [number, number, number];
  radius: number;
  height: number;
  rotation: number;
  /** Bluer for the far ring (aerial perspective). */
  rock: THREE.Color;
  /** Per-peak snow-line jitter in world Y. */
  snowBias: number;
  seed: number;
}

const C_FOREST = new THREE.Color(palette.forestDeep);
const C_SNOW = new THREE.Color(palette.snow);

/** Build two concentric rings of peaks: a darker near ridge and a bluer far one. */
function buildPeaks(): Peak[] {
  const rng = makeRng(2024);
  const peaks: Peak[] = [];
  const near = new THREE.Color(palette.ridgeNear);
  const far = new THREE.Color(palette.ridgeFar);

  // Bases sit well below the valley floor so the peaks emerge from the ground
  // rather than floating; wide radii keep them massif-like instead of spiky.
  const rings = [
    { count: 26, dist: 880, base: -95, hMin: 150, hMax: 235, color: near },
    { count: 34, dist: 1280, base: -95, hMin: 200, hMax: 340, color: far },
  ];

  for (const ring of rings) {
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + rng() * 0.22;
      const d = ring.dist * (0.84 + rng() * 0.34);
      const height = ring.hMin + rng() * (ring.hMax - ring.hMin);
      peaks.push({
        position: [Math.cos(a) * d + 5, ring.base, Math.sin(a) * d],
        radius: height * (0.72 + rng() * 0.4),
        height,
        rotation: rng() * Math.PI,
        rock: ring.color
          .clone()
          .offsetHSL((rng() - 0.5) * 0.03, (rng() - 0.5) * 0.08, (rng() - 0.5) * 0.06),
        snowBias: (rng() - 0.5) * 36,
        seed: Math.floor(rng() * 1e6),
      });
    }
  }
  // A prominent pointed peak to the south-east (the Säuling).
  peaks.push({
    position: [320, -95, 640],
    radius: 200,
    height: 460,
    rotation: 0.4,
    rock: near.clone(),
    snowBias: -30,
    seed: 7,
  });
  return peaks;
}

/** Deterministic ridge displacement as a function of azimuth and height fraction. */
function ridgeNoise(a: number, t: number, seed: number): number {
  const s = seed * 0.013;
  return (
    Math.sin(a * 3 + t * 3.5 + s) * 0.5 +
    Math.sin(a * 6 - 1.3 + s * 1.7) * 0.27 +
    Math.sin(a * 11 + 2.1 - s) * 0.13
  );
}

export function Mountains() {
  const peaks = useMemo(() => buildPeaks(), []);
  const rockMat = useMemo(
    () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }),
    [],
  );

  // Bake every displaced, vertex-coloured peak into a single geometry. The snow
  // caps follow each ridge's real silhouette (coloured by world height) instead
  // of being separate cones perched on top.
  const geo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const v = new THREE.Vector3();
    const c = new THREE.Color();

    for (const p of peaks) {
      const cone = new THREE.ConeGeometry(p.radius, p.height, 9, 5, true);
      const pos = cone.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const halfH = p.height / 2;

      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        // Height fraction 0 (base) .. 1 (apex), before translation.
        const t = clamp((v.y + halfH) / p.height);
        const a = Math.atan2(v.z, v.x) + p.rotation;
        // Ridged radial displacement, strongest low down so the summit stays sharp.
        const disp = ridgeNoise(a, t, p.seed) * (1 - t * 0.7);
        const scale = 1 + disp * 0.34;
        v.x *= scale;
        v.z *= scale;
        // Break the cone profile so faces tilt into real facets.
        v.y += disp * p.height * 0.04;
        pos.setXYZ(i, v.x, v.y, v.z);

        // Colour by world height: forested foot → bare rock → snow cap.
        const worldY = v.y + halfH + p.position[1];
        const rockMix = smoothstep(p.position[1] + 12, p.position[1] + p.height * 0.4, worldY);
        c.copy(C_FOREST).lerp(p.rock, rockMix);
        const snow = smoothstep(108 + p.snowBias, 168 + p.snowBias, worldY);
        c.lerp(C_SNOW, snow);
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }

      cone.rotateY(p.rotation);
      cone.translate(p.position[0], p.position[1] + halfH, p.position[2]);
      cone.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      parts.push(cone);
    }
    return mergeSimple(parts);
  }, [peaks]);

  useEffect(
    () => () => {
      geo.dispose();
      rockMat.dispose();
    },
    [geo, rockMat],
  );

  return <mesh geometry={geo} material={rockMat} />;
}

/** Minimal geometry merge (positions + optional color), recomputing flat normals. */
function mergeSimple(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  let hasColor = false;
  for (const g of geos) {
    const ng = g.index ? g.toNonIndexed() : g;
    const p = ng.attributes.position;
    const col = ng.attributes.color;
    if (col) hasColor = true;
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      if (col) colors.push(col.getX(i), col.getY(i), col.getZ(i));
    }
    if (ng !== g) ng.dispose();
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (hasColor) merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  merged.computeVertexNormals();
  return merged;
}
