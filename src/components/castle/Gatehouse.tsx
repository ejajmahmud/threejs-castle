'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { Building as BuildingConfig } from '@/lib/castleConfig';
import { useScene } from './sceneContext';
import { Building } from './Building';
import { archedGlassGeometry, WINDOW_UNIT_HEIGHT } from './geometry/windowShapes';
import { crowStepGableShape } from './geometry/roofGeometry';

/**
 * The Gatehouse: the castle's only red-brick building, with a tall arched
 * carriage entrance on its east face and crow-stepped gables. Reuses the
 * generic Building for the block and roof, then adds the distinctive details.
 */
export function Gatehouse({ building }: { building: BuildingConfig }) {
  const { materials } = useScene();
  const [w, h, d] = building.size;
  const roofH = building.roofHeight ?? 7;

  const archMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#1c1712', roughness: 1 }),
    [],
  );
  const crowGeo = useMemo(() => crowStepGableShape(d * 0.96, roofH, 4), [d, roofH]);
  useEffect(
    () => () => {
      archMat.dispose();
      crowGeo.dispose();
    },
    [archMat, crowGeo],
  );

  const archW = 6;
  const archH = 11;
  const archScaleY = archH / WINDOW_UNIT_HEIGHT;

  return (
    <group>
      <Building building={building} storeys={3} windowsPerRow={3} endWindows />

      <group position={building.center}>
        {/* Carriage archway on the east (+X) face. */}
        <group position={[w / 2 + 0.05, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          {/* Pale stone surround. */}
          <mesh material={materials.wallWarm} position={[0, archH / 2 + 0.4, 0]}>
            <boxGeometry args={[archW + 2.4, archH + 1.2, 1.2]} />
          </mesh>
          {/* Dark opening. */}
          <mesh
            geometry={archedGlassGeometry()}
            material={archMat}
            scale={[archW, archScaleY, 1]}
            position={[0, 0.5, 0.7]}
          />
        </group>

        {/* Crow-stepped gables, brick, on both ends. */}
        <group position={[w / 2 + 0.06, h, 0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh geometry={crowGeo} material={materials.brick} />
        </group>
        <group position={[-w / 2 - 0.06, h, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh geometry={crowGeo} material={materials.brick} />
        </group>

        {/* Yellow-limestone string course marking the courtyard front. */}
        <mesh material={materials.wallWarm} position={[-w / 2 - 0.05, h * 0.55, 0]}>
          <boxGeometry args={[0.4, 1.4, d * 0.9]} />
        </mesh>
      </group>
    </group>
  );
}
