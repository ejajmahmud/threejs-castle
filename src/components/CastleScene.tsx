'use client';

import { Suspense, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { AdaptiveDpr, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { CASTLE_CENTER } from '@/lib/castleConfig';
import { lerp } from '@/lib/math';
import { getFogColor } from '@/lib/sun';
import { suppressKnownWarnings } from '@/lib/suppressKnownWarnings';
import { SceneContext } from './castle/sceneContext';

// Install the warning filter at module load, before R3F's Canvas (and its
// internal THREE.Clock) is constructed.
suppressKnownWarnings();
import { useCastleMaterials } from './castle/useCastleMaterials';
import { Castle } from './castle/Castle';
import { Terrain } from './environment/Terrain';
import { Forest } from './environment/Forest';
import { Mountains } from './environment/Mountains';
import { Water } from './environment/Water';
import { Gorge } from './environment/Gorge';
import { Atmosphere } from './environment/Atmosphere';
import { Lighting } from './environment/Lighting';
import { Effects } from './environment/Effects';
import { SkyEnvironment } from './environment/SkyEnvironment';

export interface CastleSceneProps {
  timeOfDay: number;
  fogginess: number;
  autoRotate: boolean;
  showLabels: boolean;
  selectedHotspotId: string | null;
  onSelectHotspot: (id: string | null) => void;
}

function SceneContents({
  timeOfDay,
  fogginess,
  showLabels,
  selectedHotspotId,
  onSelectHotspot,
}: Omit<CastleSceneProps, 'autoRotate'>) {
  const materials = useCastleMaterials(timeOfDay);
  const fog = useMemo(() => getFogColor(timeOfDay), [timeOfDay]);
  // Map the slider from clear (thin haze, distant peaks crisp) to heavy fog
  // (the ranges fade and the valley softens, but the castle stays legible — the
  // top end deliberately stops short of a full whiteout). fogExp2 is very
  // sensitive, so the usable band is narrow.
  const fogDensity = lerp(0.00018, 0.0021, fogginess);
  // Note: timeOfDay is deliberately NOT part of the context value. The static
  // castle tree reads only `materials`/selection from it, and the night window
  // glow is applied imperatively inside useCastleMaterials. Keeping timeOfDay
  // out keeps the context referentially stable so the whole castle tree does
  // not re-render on every day/night tick or slider frame.
  const ctx = useMemo(
    () => ({ materials, selectedHotspotId, onSelectHotspot, showLabels }),
    [materials, selectedHotspotId, onSelectHotspot, showLabels],
  );

  return (
    <SceneContext.Provider value={ctx}>
      <fogExp2 attach="fog" args={[fog, fogDensity]} />
      <color attach="background" args={[fog]} />

      <Lighting timeOfDay={timeOfDay} />
      <SkyEnvironment timeOfDay={timeOfDay} />
      <Atmosphere timeOfDay={timeOfDay} fogginess={fogginess} />

      <Terrain />
      <Forest />
      <Mountains />
      <Water />
      <Gorge />
      <Castle />

      <Effects timeOfDay={timeOfDay} />
    </SceneContext.Provider>
  );
}

export default function CastleScene({
  timeOfDay,
  fogginess,
  autoRotate,
  showLabels,
  selectedHotspotId,
  onSelectHotspot,
}: CastleSceneProps) {
  return (
    <Canvas
      // PCFShadowMap (not the boolean default PCFSoftShadowMap, which Three
      // 0.185 has deprecated and silently downgrades to PCFShadowMap anyway).
      shadows="percentage"
      dpr={[1, 1.8]}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
        powerPreference: 'high-performance',
      }}
      camera={{ position: [78, 52, 104], fov: 44, near: 1, far: 6000 }}
      onPointerMissed={() => onSelectHotspot(null)}
      onCreated={({ gl }) => {
        // Give the WebGL surface an accessible name/role. role="img" is safe
        // here because the canvas element itself has no DOM children (drei <Html>
        // hotspots portal into the container as siblings, not into the canvas).
        gl.domElement.setAttribute('role', 'img');
        gl.domElement.setAttribute(
          'aria-label',
          'Interactive 3D model of Neuschwanstein Castle. Drag to orbit, scroll to zoom.',
        );
      }}
    >
      <Suspense fallback={null}>
        <SceneContents
          timeOfDay={timeOfDay}
          fogginess={fogginess}
          showLabels={showLabels}
          selectedHotspotId={selectedHotspotId}
          onSelectHotspot={onSelectHotspot}
        />
      </Suspense>

      <OrbitControls
        makeDefault
        target={[CASTLE_CENTER[0], CASTLE_CENTER[1] - 6, CASTLE_CENTER[2]]}
        autoRotate={autoRotate}
        autoRotateSpeed={0.3}
        enableDamping
        dampingFactor={0.06}
        minDistance={55}
        maxDistance={540}
        minPolarAngle={0.12}
        maxPolarAngle={Math.PI / 2.05}
      />
      <AdaptiveDpr pixelated />
    </Canvas>
  );
}
