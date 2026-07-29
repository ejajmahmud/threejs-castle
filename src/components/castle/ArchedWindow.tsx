'use client';

import { useScene } from './sceneContext';
import {
  archedFrameGeometry,
  archedGlassGeometry,
  GLASS_Z,
  WINDOW_UNIT_HEIGHT,
} from './geometry/windowShapes';

interface ArchedWindowProps {
  /** Overall window width. */
  width?: number;
  /** Overall window height (including the arched top). */
  height?: number;
}

/**
 * A single round-arched window: a pale stone surround with recessed dark glass
 * and a small sill. Lies in the XY plane facing +Z; the parent positions and
 * rotates it onto a wall. The glass glows warm at night (shared material).
 */
export function ArchedWindow({ width = 2, height = 3.4 }: ArchedWindowProps) {
  const { materials } = useScene();
  const sx = width;
  const sy = height / WINDOW_UNIT_HEIGHT;

  return (
    <group>
      {/* Extruded stone surround with a punched opening; front flush with wall. */}
      <mesh
        geometry={archedFrameGeometry()}
        material={materials.frame}
        scale={[sx, sy, 1]}
        castShadow
        receiveShadow
      />
      {/* Glass pane within the surround (dark by day, glows warm at night). */}
      <mesh
        geometry={archedGlassGeometry()}
        material={materials.glass}
        scale={[sx, sy, 1]}
        position={[0, 0, GLASS_Z]}
      />
      {/* Sill. */}
      <mesh material={materials.frame} position={[0, -0.12, 0.08]} castShadow>
        <boxGeometry args={[width * 1.12, 0.22, 0.45]} />
      </mesh>
    </group>
  );
}

interface WindowBandProps {
  /** Local X offsets at which to place windows (e.g. from `windowBandOffsets`). */
  offsets: number[];
  /** Y of the window sills. */
  y: number;
  /** Z of the wall face the windows sit on. */
  z: number;
  /** Facing: +1 for a +Z wall, -1 for a -Z wall. */
  facing?: 1 | -1;
  width?: number;
  height?: number;
}

/** A horizontal row of identical arched windows along one wall face. */
export function WindowBand({ offsets, y, z, facing = 1, width, height }: WindowBandProps) {
  return (
    <group position={[0, y, z]} rotation={[0, facing === 1 ? 0 : Math.PI, 0]}>
      {offsets.map((x, i) => (
        <group key={i} position={[facing === 1 ? x : -x, 0, 0]}>
          <ArchedWindow width={width} height={height} />
        </group>
      ))}
    </group>
  );
}
