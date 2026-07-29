'use client';

import { BUILDINGS, COURTYARDS, ROUND_TOWERS, SQUARE_TOWERS } from '@/lib/castleConfig';
import { useScene } from './sceneContext';
import { Building } from './Building';
import { Gatehouse } from './Gatehouse';
import { Palas } from './Palas';
import { SquareTower } from './SquareTower';
import { RoundTower } from './RoundTower';
import { HotspotMarkers } from './HotspotMarker';

/** A colonnade of "tree-trunk" columns under round arches (Knights' House loggia). */
function Arcade({
  center,
  length,
  faceZ,
  height,
}: {
  center: [number, number, number];
  length: number;
  faceZ: number;
  height: number;
}) {
  const { materials } = useScene();
  const bays = Math.max(3, Math.round(length / 4));
  const gap = length / bays;
  return (
    <group position={[center[0], center[1], center[2] + faceZ]}>
      {Array.from({ length: bays + 1 }, (_, i) => {
        const x = -length / 2 + i * gap;
        return (
          <mesh key={i} material={materials.wall} position={[x, height / 2, 0]} castShadow>
            <cylinderGeometry args={[0.55, 0.7, height, 8]} />
          </mesh>
        );
      })}
      {/* Lintel beam over the columns. */}
      <mesh material={materials.wall} position={[0, height, 0]} castShadow>
        <boxGeometry args={[length + 1.4, 1.4, 1.6]} />
      </mesh>
    </group>
  );
}

/** The complete castle: every wing, tower, courtyard and hotspot. */
export function Castle() {
  const knights = BUILDINGS.find((b) => b.id === 'knights-house')!;

  return (
    <group>
      {BUILDINGS.map((b) => {
        if (b.id === 'gatehouse') return <Gatehouse key={b.id} building={b} />;
        if (b.id.startsWith('palas')) return null; // handled by <Palas />
        return <Building key={b.id} building={b} storeys={3} endWindows />;
      })}

      <Palas />

      {/* Loggia on the court (south) face of the Knights' House. */}
      <Arcade
        center={knights.center}
        length={knights.size[0] * 0.85}
        faceZ={knights.size[2] / 2 + 1}
        height={6}
      />

      {SQUARE_TOWERS.map((t) => (
        <SquareTower key={t.id} tower={t} />
      ))}
      {ROUND_TOWERS.map((t) => (
        <RoundTower key={t.id} tower={t} />
      ))}

      {/* Flagstone courtyards. */}
      {COURTYARDS.map((c) => (
        <mesh
          key={c.id}
          position={[c.center[0], c.center[1] + 0.06, c.center[2]]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={c.size} />
          <meshStandardMaterial color="#9a9384" roughness={1} />
        </mesh>
      ))}

      <HotspotMarkers />
    </group>
  );
}
