'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Instance, Instances } from '@react-three/drei';
import * as THREE from 'three';
import { palette } from '@/lib/palette';
import { ringMerlons } from '@/lib/scatter';
import { useScene } from './sceneContext';

/** A gilded ball-and-spike finial that caps every spire. */
export function Finial({ scale = 1 }: { scale?: number }) {
  const { materials } = useScene();
  return (
    <group scale={scale}>
      <mesh material={materials.gold} position={[0, 0.6, 0]}>
        <sphereGeometry args={[0.45, 12, 10]} />
      </mesh>
      <mesh material={materials.gold} position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.04, 0.12, 1.6, 8]} />
      </mesh>
      <mesh material={materials.gold} position={[0, 2.45, 0]}>
        <sphereGeometry args={[0.16, 8, 8]} />
      </mesh>
    </group>
  );
}

/** A small pennant flag on a pole that ripples in the wind (animated). */
export function Flag({ height = 5, color = palette.brick }: { height?: number; color?: string }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const baseRef = useRef<Float32Array | null>(null);
  const { materials } = useScene();

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const pos = mesh.geometry.attributes.position;
    if (!baseRef.current) baseRef.current = Float32Array.from(pos.array as Float32Array);
    const base = baseRef.current;
    const t = state.clock.elapsedTime * 4;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3];
      const y = base[i * 3 + 1];
      // Amplitude grows toward the free (trailing) edge of the flag.
      const amp = ((x + 1.5) / 3) * 0.45;
      pos.setZ(i, Math.sin(x * 2.2 + t) * amp + Math.sin(y * 3 + t * 0.7) * 0.08 * amp);
    }
    pos.needsUpdate = true;
  });

  return (
    <group>
      <mesh material={materials.gold}>
        <cylinderGeometry args={[0.07, 0.07, height, 8]} />
      </mesh>
      <mesh ref={meshRef} position={[1.5, height / 2 - 1, 0]}>
        <planeGeometry args={[3, 1.6, 12, 4]} />
        <meshStandardMaterial color={color} roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

interface CrenellationProps {
  halfX: number;
  halfZ: number;
  /** Height of the parapet base. */
  y: number;
  spacing?: number;
  merlonSize?: [number, number, number];
  color?: string;
}

/** An instanced ring of merlons forming a crenellated parapet. */
export function Crenellation({
  halfX,
  halfZ,
  y,
  spacing = 1.7,
  merlonSize = [1.1, 1.4, 0.7],
  color = palette.walls,
}: CrenellationProps) {
  const merlons = useMemo(() => ringMerlons(halfX, halfZ, 0, spacing), [halfX, halfZ, spacing]);
  const t = merlonSize[2] * 0.7; // parapet wall thickness
  return (
    <group position={[0, y, 0]}>
      {/* Continuous low parapet wall around the perimeter, below the merlons. */}
      <mesh position={[0, -0.4, -halfZ]}>
        <boxGeometry args={[halfX * 2 + t, 0.8, t]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.4, halfZ]}>
        <boxGeometry args={[halfX * 2 + t, 0.8, t]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      <mesh position={[-halfX, -0.4, 0]}>
        <boxGeometry args={[t, 0.8, halfZ * 2 - t]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      <mesh position={[halfX, -0.4, 0]}>
        <boxGeometry args={[t, 0.8, halfZ * 2 - t]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      <Instances limit={merlons.length} range={merlons.length}>
        <boxGeometry args={merlonSize} />
        <meshStandardMaterial color={color} roughness={0.9} />
        {merlons.map((m, i) => (
          <Instance key={i} position={m.position} rotation={[0, m.rotationY, 0]} />
        ))}
      </Instances>
    </group>
  );
}
