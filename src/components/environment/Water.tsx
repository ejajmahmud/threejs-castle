'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { palette } from '@/lib/palette';
import { WORLD } from '@/lib/terrain';
import { waterNormalTexture } from './proceduralTextures';

interface Lake {
  position: [number, number, number];
  size: [number, number];
}

const LAKES: Lake[] = [
  { position: [-150, WORLD.waterLevel, -360], size: [260, 180] }, // Alpsee
  { position: [180, WORLD.waterLevel, -300], size: [200, 150] }, // Schwansee
  { position: [40, WORLD.waterLevel - 2, -560], size: [520, 300] }, // distant Forggensee
];

/**
 * Flat alpine lakes in the valley basin. A glossy, low-roughness surface picks
 * up a moving sun-glint, and a scrolling ripple normal map keeps that glint and
 * the shading alive so the water reads as a living surface rather than a flat
 * teal plane. The whole sheet still breathes very gently up and down.
 */
export function Water() {
  const ref = useRef<THREE.Group>(null);
  const normalMap = useMemo(() => {
    const t = waterNormalTexture();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(6, 6);
    return t;
  }, []);

  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(palette.water),
        roughness: 0.12,
        metalness: 0.1,
        transparent: true,
        opacity: 0.9,
        normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
      }),
    [normalMap],
  );

  useEffect(() => () => material.dispose(), [material]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    // Drift the ripple field so the sun-glint shimmers across the surface.
    normalMap.offset.set((t * 0.012) % 1, (t * 0.009) % 1);
    if (ref.current) {
      // Barely-perceptible breathing to suggest a living surface.
      ref.current.position.y = Math.sin(t * 0.4) * 0.15;
    }
  });

  return (
    <group ref={ref}>
      {LAKES.map((lake, i) => (
        <mesh
          key={i}
          material={material}
          position={lake.position}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={lake.size} />
        </mesh>
      ))}
    </group>
  );
}
