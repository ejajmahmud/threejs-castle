import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { palette } from '@/lib/palette';
import { getWindowLightIntensity } from '@/lib/sun';
import {
  slateNormalTexture,
  stoneNormalTexture,
  stoneRoughnessTexture,
} from '@/components/environment/proceduralTextures';

export interface CastleMaterials {
  wall: THREE.MeshStandardMaterial;
  wallWarm: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  roof: THREE.MeshStandardMaterial;
  roofRidge: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  frame: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  rock: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  flag: THREE.MeshStandardMaterial;
}

/**
 * Builds the set of shared `MeshStandardMaterial`s used across the castle.
 * Sharing one instance per surface type keeps draw-call state changes (and
 * memory) down versus declaring a material per mesh. The window glass picks up
 * a warm emissive glow as night falls, driven by `timeOfDay`.
 */
export function useCastleMaterials(timeOfDay: number): CastleMaterials {
  const materials = useMemo<CastleMaterials>(() => {
    const std = (color: string, roughness: number, metalness = 0) =>
      new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness, metalness });

    const m: CastleMaterials = {
      wall: std(palette.walls, 0.92),
      wallWarm: std(palette.limestoneWarm, 0.9),
      brick: std(palette.brick, 0.95),
      roof: (() => {
        const r = std(palette.roof, 0.62, 0.05);
        r.flatShading = true;
        r.side = THREE.DoubleSide;
        return r;
      })(),
      roofRidge: std(palette.roofHighlight, 0.55, 0.05),
      gold: (() => {
        const g = std(palette.gold, 0.32, 0.85);
        g.emissive = new THREE.Color(palette.gold);
        g.emissiveIntensity = 0.18;
        return g;
      })(),
      frame: std(palette.windowFrame, 0.85),
      glass: (() => {
        const g = std(palette.windowGlass, 0.25, 0.1);
        g.emissive = new THREE.Color(palette.windowLit);
        g.emissiveIntensity = 0;
        return g;
      })(),
      rock: std(palette.rock, 0.98),
      wood: std('#5a4632', 0.85),
      copper: std('#4f8f7a', 0.5, 0.4),
      flag: (() => {
        const f = std(palette.brick, 0.7);
        f.side = THREE.DoubleSide;
        return f;
      })(),
    };

    // Procedural PBR detail so the big stone/slate masses aren't flat matte.
    // Shared singleton textures; repeat is moderate so the grain reads at roughly
    // a consistent physical scale across differently-sized blocks.
    const stoneN = stoneNormalTexture();
    const stoneR = stoneRoughnessTexture();
    stoneN.repeat.set(2, 2);
    stoneR.repeat.set(2, 2);
    for (const sm of [m.wall, m.wallWarm, m.brick]) {
      sm.normalMap = stoneN;
      sm.roughnessMap = stoneR;
      sm.normalScale = new THREE.Vector2(0.6, 0.6);
    }

    const slateN = slateNormalTexture();
    slateN.repeat.set(2, 2);
    m.roof.normalMap = slateN;
    m.roof.normalScale = new THREE.Vector2(0.55, 0.55);

    return m;
  }, []);

  // Time-dependent updates: warm window glow at night. Done in an effect so the
  // shared (memoized) materials are mutated as a side effect, not during render.
  useEffect(() => {
    const windowGlow = getWindowLightIntensity(timeOfDay);
    materials.glass.emissiveIntensity = windowGlow * 1.7;
    materials.gold.emissiveIntensity = 0.12 + windowGlow * 0.3;
  }, [materials, timeOfDay]);

  // Dispose GPU resources when the scene unmounts.
  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  return materials;
}
