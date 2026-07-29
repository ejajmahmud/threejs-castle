'use client';

import { BUILDINGS } from '@/lib/castleConfig';
import { useScene } from './sceneContext';
import { Building } from './Building';
import { ArchedWindow, WindowBand } from './ArchedWindow';

/** Projecting two-storey stone balcony with a baluster rail. */
function Balcony({ width, levels }: { width: number; levels: number[] }) {
  const { materials } = useScene();
  const balusters = Math.max(4, Math.round(width / 1.4));
  return (
    <>
      {levels.map((y, li) => (
        <group key={li} position={[0, y, 0]}>
          {/* Floor slab. */}
          <mesh material={materials.wall} position={[1.4, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.8, 0.5, width]} />
          </mesh>
          {/* Top rail. */}
          <mesh material={materials.wall} position={[2.7, 1.5, 0]}>
            <boxGeometry args={[0.4, 0.3, width]} />
          </mesh>
          {/* Balusters. */}
          {Array.from({ length: balusters }, (_, i) => {
            const z = -width / 2 + (width / (balusters - 1)) * i;
            return (
              <mesh key={i} material={materials.wall} position={[2.7, 0.85, z]}>
                <cylinderGeometry args={[0.12, 0.12, 1.3, 6]} />
              </mesh>
            );
          })}
        </group>
      ))}
    </>
  );
}

/**
 * The Palas — the five-storey royal palace that crowns the western prow. Two
 * halls bent at a shallow angle, each under a steep twin-gable roof, with a
 * two-storey balcony over the gorge, oversized hall windows and gable accents.
 */
export function Palas() {
  const { materials } = useScene();
  const east = BUILDINGS.find((b) => b.id === 'palas-east')!;
  const west = BUILDINGS.find((b) => b.id === 'palas-west')!;

  return (
    <group>
      <Building building={east} storeys={5} windowsPerRow={4} endWindows />
      <Building building={west} storeys={5} windowsPerRow={3} endWindows />

      {/* West hall local detailing. */}
      <group position={west.center} rotation={[0, west.rotationY ?? 0, 0]}>
        {/* Balcony over the gorge on the west face. */}
        <group position={[-west.size[0] / 2 - 0.2, 0, 0]} rotation={[0, Math.PI, 0]}>
          <Balcony width={west.size[2] * 0.7} levels={[west.size[1] * 0.42, west.size[1] * 0.64]} />
        </group>
        {/* Knight relief on the west gable. */}
        <mesh
          material={materials.wallWarm}
          position={[-west.size[0] / 2 - 0.05, west.size[1] + 4, 0]}
          rotation={[0, -Math.PI / 2, 0]}
        >
          <boxGeometry args={[5, 7, 0.4]} />
        </mesh>
      </group>

      {/* East hall local detailing. */}
      <group position={east.center} rotation={[0, east.rotationY ?? 0, 0]}>
        {/* Oversized triple hall windows on the sunny (+Z) face. */}
        <group position={[0, east.size[1] * 0.5, east.size[2] / 2 + 0.04]}>
          {[-6, 0, 6].map((x, i) => (
            <group key={i} position={[x, 0, 0]}>
              <ArchedWindow width={4} height={9} />
            </group>
          ))}
        </group>
        {/* A high clerestory band. */}
        <WindowBand
          offsets={[-7, -2.3, 2.3, 7]}
          y={east.size[1] * 0.8}
          z={east.size[2] / 2 + 0.04}
          facing={1}
          width={2.4}
          height={3.6}
        />
        {/* Copper lion plaque on the court-facing (east) gable. */}
        <mesh
          material={materials.copper}
          position={[east.size[0] / 2 + 0.05, east.size[1] + 4, 0]}
          rotation={[0, Math.PI / 2, 0]}
        >
          <boxGeometry args={[4.5, 5, 0.4]} />
        </mesh>
      </group>
    </group>
  );
}
