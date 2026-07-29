'use client';

import { useMemo } from 'react';
import type { Building as BuildingConfig } from '@/lib/castleConfig';
import { windowBandOffsets } from '@/lib/scatter';
import { useScene } from './sceneContext';
import { WindowBand } from './ArchedWindow';
import { gablePrismGeometry } from './geometry/roofGeometry';

/** A single pitched roof with the ridge running along local X. */
function GableRoof({ width, depth, height }: { width: number; depth: number; height: number }) {
  const { materials } = useScene();
  const geom = useMemo(() => gablePrismGeometry(width, depth, height), [width, depth, height]);
  return <mesh geometry={geom} material={materials.roof} castShadow receiveShadow />;
}

interface BuildingProps {
  building: BuildingConfig;
  storeys?: number;
  windowsPerRow?: number;
  /** Render windows on the short (±X) end walls too. */
  endWindows?: boolean;
}

/**
 * A castle wing: a stone (or brick) block with a base course, rows of arched
 * windows on its long faces, and a gabled or twin-gabled roof — the workhorse
 * for the Knights' House, Bower, Gatehouse and the two Palas halls.
 */
export function Building({ building, storeys, windowsPerRow, endWindows = false }: BuildingProps) {
  const { materials } = useScene();
  const [w, h, d] = building.size;
  const wallMat = building.material === 'brick' ? materials.brick : materials.wall;

  const rows = storeys ?? Math.max(2, Math.round(h / 6));
  const perRow = windowsPerRow ?? Math.max(2, Math.round(w / 5));
  const offsets = useMemo(() => windowBandOffsets(w, perRow, 3), [w, perRow]);
  const endOffsets = useMemo(() => windowBandOffsets(d, Math.max(1, Math.round(d / 5)), 2.5), [d]);

  const storeyHeight = (h - 4) / rows;
  const winH = Math.min(storeyHeight * 0.62, 4.2);
  const winW = Math.min((w / perRow) * 0.55, 2.6);

  const rowYs = Array.from({ length: rows }, (_, i) => 3 + i * storeyHeight + storeyHeight * 0.15);

  const roofH = building.roofHeight ?? 6;

  return (
    <group position={building.center} rotation={[0, building.rotationY ?? 0, 0]}>
      {/* Main block. */}
      <mesh material={wallMat} position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
      </mesh>
      {/* Base course (slightly proud, darker stone). */}
      <mesh position={[0, 1, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 0.6, 2, d + 0.6]} />
        <meshStandardMaterial color="#cfc8ba" roughness={0.95} />
      </mesh>

      {/* Window rows on the two long faces. */}
      {rowYs.map((y, i) => (
        <group key={i}>
          <WindowBand
            offsets={offsets}
            y={y}
            z={d / 2 + 0.02}
            facing={1}
            width={winW}
            height={winH}
          />
          <WindowBand
            offsets={offsets}
            y={y}
            z={-d / 2 - 0.02}
            facing={-1}
            width={winW}
            height={winH}
          />
          {endWindows && (
            <group rotation={[0, Math.PI / 2, 0]}>
              <WindowBand
                offsets={endOffsets}
                y={y}
                z={w / 2 + 0.02}
                facing={1}
                width={winW}
                height={winH}
              />
              <WindowBand
                offsets={endOffsets}
                y={y}
                z={-w / 2 - 0.02}
                facing={-1}
                width={winW}
                height={winH}
              />
            </group>
          )}
        </group>
      ))}

      {/* Roof. */}
      <group position={[0, h, 0]}>
        {building.roof === 'twin-gable' ? (
          <>
            <group position={[0, 0, -d / 4]}>
              <GableRoof width={w + 1} depth={d / 2 + 0.6} height={roofH} />
            </group>
            <group position={[0, 0, d / 4]}>
              <GableRoof width={w + 1} depth={d / 2 + 0.6} height={roofH} />
            </group>
          </>
        ) : building.roof === 'gable' ? (
          <GableRoof width={w + 1} depth={d + 1} height={roofH} />
        ) : null}
      </group>
    </group>
  );
}

export { GableRoof };
