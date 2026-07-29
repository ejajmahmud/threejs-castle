'use client';

import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CASTLE_CENTER } from '@/lib/castleConfig';
import {
  getAmbientIntensity,
  getHemisphereColors,
  getSunColor,
  getSunIntensity,
  getSunPosition,
  sunElevation,
} from '@/lib/sun';

/**
 * The full lighting rig: a warm key light that follows the sun (and swaps to a
 * cool moon below the horizon) casting tight shadows over the castle, plus a
 * hemisphere fill (sky above, forest below) and a low ambient floor.
 */
export function Lighting({ timeOfDay }: { timeOfDay: number }) {
  // Keep a single target object so the directional light always aims at the castle.
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(CASTLE_CENTER[0], CASTLE_CENTER[1], CASTLE_CENTER[2]);
    return o;
  }, []);

  // The only shadow-casting geometry is static (castle, crag, terrain); the
  // sun is the only thing that moves shadows. So stop re-rendering the 2048²
  // shadow map every frame and flag it dirty only when the time of day changes.
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    return () => {
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl]);
  useEffect(() => {
    gl.shadowMap.needsUpdate = true;
  }, [gl, timeOfDay]);

  const sunUp = sunElevation(timeOfDay) > -0.05;
  // At night, light from the moon (the sun's antipode) so shadows stay sane.
  const keyTime = sunUp ? timeOfDay : (timeOfDay + 0.5) % 1;
  const pos = getSunPosition(keyTime, 520);
  const intensity = getSunIntensity(timeOfDay);
  const color = getSunColor(timeOfDay);
  const hemi = getHemisphereColors(timeOfDay);

  return (
    <group>
      <primitive object={target} />
      <directionalLight
        position={pos}
        intensity={intensity}
        color={color}
        target={target}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-normalBias={0.6}
        shadow-camera-near={1}
        shadow-camera-far={1400}
        shadow-camera-left={-130}
        shadow-camera-right={130}
        shadow-camera-top={150}
        shadow-camera-bottom={-60}
      />
      <hemisphereLight
        color={hemi.sky}
        groundColor={hemi.ground}
        intensity={getAmbientIntensity(timeOfDay)}
      />
      <ambientLight intensity={0.12} />
    </group>
  );
}
