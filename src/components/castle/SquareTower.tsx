'use client';

import type { SquareTower as SquareTowerConfig } from '@/lib/castleConfig';
import { windowBandOffsets } from '@/lib/scatter';
import { useScene } from './sceneContext';
import { WindowBand } from './ArchedWindow';
import { Crenellation, Finial } from './Ornaments';

/**
 * A square masonry tower with a crenellated viewing platform and a steep cap.
 * The `pinnacle` variant adds the ring of corner spirelets that crowns the
 * castle's tallest (~65 m) stair tower, modelled on the château of Pierrefonds.
 */
export function SquareTower({ tower }: { tower: SquareTowerConfig }) {
  const { materials } = useScene();
  const { center, side, height, capHeight, capKind } = tower;
  const half = side / 2;
  const offsets = windowBandOffsets(side, 1, side * 0.25);

  return (
    <group position={center}>
      {/* Shaft. */}
      <mesh material={materials.wall} position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[side, height, side]} />
      </mesh>

      {/* Window bands on all four faces, every few storeys. */}
      {[0.45, 0.62, 0.78, 0.9].map((f, i) => (
        <group key={i}>
          <WindowBand
            offsets={offsets}
            y={height * f}
            z={half + 0.02}
            facing={1}
            width={side * 0.4}
            height={side * 0.85}
          />
          <WindowBand
            offsets={offsets}
            y={height * f}
            z={-half - 0.02}
            facing={-1}
            width={side * 0.4}
            height={side * 0.85}
          />
          <group rotation={[0, Math.PI / 2, 0]}>
            <WindowBand
              offsets={offsets}
              y={height * f}
              z={half + 0.02}
              facing={1}
              width={side * 0.4}
              height={side * 0.85}
            />
            <WindowBand
              offsets={offsets}
              y={height * f}
              z={-half - 0.02}
              facing={-1}
              width={side * 0.4}
              height={side * 0.85}
            />
          </group>
        </group>
      ))}

      {/* Crenellated viewing platform. */}
      <Crenellation halfX={half + 0.4} halfZ={half + 0.4} y={height + 0.8} spacing={1.6} />

      {/* Cap. */}
      {capKind === 'pyramidal' ? (
        <group position={[0, height + 1.2, 0]}>
          <mesh
            material={materials.roof}
            position={[0, capHeight / 2, 0]}
            rotation={[0, Math.PI / 4, 0]}
            castShadow
          >
            <coneGeometry args={[side * 0.74, capHeight, 4]} />
          </mesh>
          <group position={[0, capHeight, 0]}>
            <Finial scale={0.7} />
          </group>
        </group>
      ) : (
        <group position={[0, height + 1.2, 0]}>
          {/* Central spire. */}
          <mesh
            material={materials.roof}
            position={[0, capHeight / 2, 0]}
            rotation={[0, Math.PI / 4, 0]}
            castShadow
          >
            <coneGeometry args={[side * 0.62, capHeight, 4]} />
          </mesh>
          <group position={[0, capHeight, 0]}>
            <Finial scale={0.8} />
          </group>
          {/* Ring of corner spirelets. */}
          {[
            [half, half],
            [half, -half],
            [-half, half],
            [-half, -half],
          ].map(([cx, cz], i) => (
            <group key={i} position={[cx, 0, cz]}>
              <mesh material={materials.roof} position={[0, capHeight * 0.42, 0]} castShadow>
                <coneGeometry args={[1.1, capHeight * 0.85, 12]} />
              </mesh>
              <group position={[0, capHeight * 0.85, 0]}>
                <Finial scale={0.32} />
              </group>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}
