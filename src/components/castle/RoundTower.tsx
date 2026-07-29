'use client';

import type { RoundTower as RoundTowerConfig } from '@/lib/castleConfig';
import { useScene } from './sceneContext';
import { ArchedWindow } from './ArchedWindow';
import { Finial, Flag } from './Ornaments';

/**
 * A slender cylindrical stair turret with a tall conical spire, a gilded
 * finial, a few slit windows and (optionally) a pennant — the bristling
 * verticals that give Neuschwanstein its fairytale skyline.
 */
export function RoundTower({ tower }: { tower: RoundTowerConfig }) {
  const { materials } = useScene();
  const { center, radius, height, spireHeight, flag } = tower;

  return (
    <group position={center}>
      {/* Drum. */}
      <mesh material={materials.wall} position={[0, height / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius * 1.05, height, 20]} />
      </mesh>
      {/* Corbelled ring just under the eaves. */}
      <mesh material={materials.wall} position={[0, height - 0.5, 0]} castShadow>
        <cylinderGeometry args={[radius * 1.2, radius * 1.06, 1.1, 20]} />
      </mesh>
      {/* Conical spire. */}
      <mesh material={materials.roof} position={[0, height + spireHeight / 2, 0]} castShadow>
        <coneGeometry args={[radius * 1.22, spireHeight, 20]} />
      </mesh>
      {/* Finial + optional flag. */}
      <group position={[0, height + spireHeight, 0]}>
        <Finial scale={radius * 0.22} />
        {flag && (
          <group position={[0, radius * 0.7, 0]}>
            <Flag height={Math.max(4, spireHeight * 0.55)} />
          </group>
        )}
      </group>
      {/* Slit windows up the shaft. */}
      {[0.4, 0.62, 0.82].map((f, i) => (
        <group key={i} position={[0, height * f, radius + 0.02]}>
          <ArchedWindow width={radius * 0.75} height={radius * 1.6} />
        </group>
      ))}
    </group>
  );
}
