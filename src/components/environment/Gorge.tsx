'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import * as THREE from 'three';
import { palette } from '@/lib/palette';
import { terrainHeight } from '@/lib/terrain';
import { softSpriteTexture } from './softTexture';

// The Pöllat gorge is a trench running along X at z ≈ -46; its bottom sits near
// y ≈ -56. The bridge therefore CROSSES it along Z: it springs from the high
// south cliff (around z = -29, where the ground is ~y +11) and is carried north
// over the chasm on stone piers founded on the real gorge floor.
const GORGE_X = 5;
const DECK_Y = 11;
const DECK_W = 5;
const SOUTH_Z = -29;
const NORTH_Z = -62;
const PIER_Z = [-39, -49, -58];

/** The Marienbrücke: a footbridge spanning the gorge on tall stone piers. */
function Bridge() {
  const wood = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#6b5436', roughness: 0.9 }),
    [],
  );
  const iron = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#2b2b2e', roughness: 0.7, metalness: 0.4 }),
    [],
  );
  const stone = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#8a8276', roughness: 1, flatShading: true }),
    [],
  );
  useEffect(
    () => () => {
      wood.dispose();
      iron.dispose();
      stone.dispose();
    },
    [wood, iron, stone],
  );

  const span = SOUTH_Z - NORTH_Z; // 33
  const midZ = (SOUTH_Z + NORTH_Z) / 2;
  const railX = DECK_W / 2 - 0.1;

  // Each pier descends from the deck to ~4 units below the actual ground it
  // stands on, so it always reads as founded on the gorge floor, not floating.
  const piers = useMemo(
    () =>
      PIER_Z.map((z) => {
        const base = terrainHeight(GORGE_X, z) - 4;
        return { z, base, height: DECK_Y - base };
      }),
    [],
  );

  const balusters = Math.max(8, Math.round(span / 2.6));

  return (
    <group>
      {/* Deck. */}
      <mesh position={[GORGE_X, DECK_Y, midZ]} material={wood} castShadow receiveShadow>
        <boxGeometry args={[DECK_W, 0.8, span]} />
      </mesh>

      {/* Side rails. */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[GORGE_X + s * railX, DECK_Y + 1.1, midZ]} material={iron}>
          <boxGeometry args={[0.18, 0.18, span]} />
        </mesh>
      ))}

      {/* Balusters. */}
      {Array.from({ length: balusters + 1 }, (_, i) => {
        const z = SOUTH_Z - (span / balusters) * i;
        return (
          <group key={i}>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[GORGE_X + s * railX, DECK_Y + 0.6, z]} material={iron}>
                <boxGeometry args={[0.14, 1.2, 0.14]} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Stone piers founded on the gorge floor. */}
      {piers.map((p, i) => (
        <group key={i}>
          <mesh
            position={[GORGE_X, p.base + p.height / 2, p.z]}
            material={stone}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[DECK_W * 0.78, p.height, 3.2]} />
          </mesh>
          {/* Widened footing where the pier meets the rock. */}
          <mesh position={[GORGE_X, p.base + 2, p.z]} material={stone} castShadow>
            <boxGeometry args={[DECK_W * 1.05, 4, 4.6]} />
          </mesh>
        </group>
      ))}

      {/* South abutment: anchors the deck into the castle-side cliff edge. */}
      <mesh
        position={[GORGE_X, DECK_Y - 3, SOUTH_Z + 1.5]}
        material={stone}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[DECK_W + 2, 10, 6]} />
      </mesh>

      {/* North abutment: lands the deck on the far rim (the Marienbrücke knoll),
          embedded into the rising hillside so the span no longer ends in mid-air. */}
      <mesh
        position={[GORGE_X, DECK_Y - 4, NORTH_Z - 1.6]}
        material={stone}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[DECK_W + 2, 13, 7]} />
      </mesh>
    </group>
  );
}

/** A thin falling-water sheet beside the bridge, dropping into the gorge. */
function Waterfall() {
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const offsetRef = useRef(0);

  useFrame((_, delta) => {
    offsetRef.current += delta * 0.9;
    if (matRef.current) {
      matRef.current.opacity = 0.55 + Math.sin(offsetRef.current * 3) * 0.1;
    }
  });

  return (
    <group position={[-16, -26, -46]}>
      <mesh>
        <planeGeometry args={[6, 60]} />
        <meshStandardMaterial
          ref={matRef}
          color="#dfeaf2"
          emissive="#9fc4dd"
          emissiveIntensity={0.25}
          transparent
          opacity={0.6}
          roughness={0.3}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

/** Slowly rising, drifting mist along the gorge floor. */
function GorgeMist() {
  const tex = useMemo(() => softSpriteTexture(), []);
  const ref = useRef<THREE.Group>(null);

  const puffs = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        position: [-34 + ((i * 53) % 90), -52 + ((i * 17) % 22), -38 - ((i * 29) % 26)] as [
          number,
          number,
          number,
        ],
        scale: 26 + ((i * 13) % 18),
        speed: 0.3 + (i % 5) * 0.08,
        phase: i,
      })),
    [],
  );

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.children.forEach((child, i) => {
      const p = puffs[i];
      child.position.y = p.position[1] + Math.sin(t * p.speed + p.phase) * 4 + 6;
      child.position.x = p.position[0] + Math.sin(t * 0.1 + p.phase) * 8;
    });
  });

  return (
    <group ref={ref}>
      {puffs.map((p, i) => (
        <Billboard key={i} position={p.position}>
          <mesh>
            <planeGeometry args={[p.scale, p.scale * 0.6]} />
            <meshBasicMaterial
              map={tex}
              color={palette.skyHorizon}
              transparent
              opacity={0.22}
              depthWrite={false}
            />
          </mesh>
        </Billboard>
      ))}
    </group>
  );
}

export function Gorge() {
  return (
    <group>
      <Bridge />
      <Waterfall />
      <GorgeMist />
    </group>
  );
}
