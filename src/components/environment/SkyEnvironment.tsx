'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getHemisphereColors, getSkyHorizon, getSkyZenith } from '@/lib/sun';
import { useScene } from '../castle/sceneContext';

/**
 * Image-based lighting from the sky. Builds a small PMREM-prefiltered
 * environment from a zenith→horizon→ground gradient that tracks the time of day,
 * and assigns it as the `envMap` of the castle's reflective materials so the
 * gilded finials, copper plaques and dark glass actually reflect the sky (metals
 * are pure reflection — without this they just read as flat dark paint). It is
 * applied per-material, NOT via `scene.environment`, so the matte landscape
 * keeps its hand-tuned direct/hemisphere lighting untouched.
 */
function buildGradientScene(zenith: THREE.Color, horizon: THREE.Color, ground: THREE.Color) {
  const scene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(50, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { top: { value: zenith }, mid: { value: horizon }, bot: { value: ground } },
    vertexShader: `
      varying vec3 vP;
      void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      varying vec3 vP;
      uniform vec3 top, mid, bot;
      void main() {
        float h = normalize(vP).y;
        vec3 c = h >= 0.0
          ? mix(mid, top, pow(clamp(h, 0.0, 1.0), 0.6))
          : mix(mid, bot, pow(clamp(-h, 0.0, 1.0), 0.5));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(geo, mat));
  return {
    scene,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

export function SkyEnvironment({ timeOfDay }: { timeOfDay: number }) {
  const gl = useThree((s) => s.gl);
  const { materials } = useScene();
  const pmrem = useMemo(() => new THREE.PMREMGenerator(gl), [gl]);
  const rtRef = useRef<THREE.WebGLRenderTarget | null>(null);

  useEffect(() => {
    pmrem.compileEquirectangularShader();
    return () => {
      pmrem.dispose();
      rtRef.current?.dispose();
    };
  }, [pmrem]);

  // Quantize so the (cheap) prefilter runs ~24×/day, not on every slider frame.
  const q = Math.round(timeOfDay * 24) / 24;

  useEffect(() => {
    // new THREE.Color(hex) already decodes sRGB → linear working space, which is
    // exactly what the gradient shader and the linear PMREM want.
    const { scene, dispose } = buildGradientScene(
      new THREE.Color(getSkyZenith(q)),
      new THREE.Color(getSkyHorizon(q)),
      new THREE.Color(getHemisphereColors(q).ground),
    );
    const rt = pmrem.fromScene(scene, 0.04);
    dispose();

    // Per-material reflection strength: full on the gilded/metal pieces, a faint
    // sheen on slate and stone, a soft sky in the glass.
    const targets: [THREE.MeshStandardMaterial, number][] = [
      [materials.gold, 1.0],
      [materials.copper, 0.9],
      [materials.glass, 0.55],
      [materials.roof, 0.28],
      [materials.frame, 0.18],
      [materials.wall, 0.12],
      [materials.wallWarm, 0.12],
      [materials.brick, 0.1],
    ];
    for (const [mat, intensity] of targets) {
      const firstAssign = !mat.envMap;
      mat.envMap = rt.texture;
      mat.envMapIntensity = intensity;
      if (firstAssign) mat.needsUpdate = true; // adding an envMap recompiles once
    }

    rtRef.current?.dispose();
    rtRef.current = rt;
  }, [pmrem, materials, q]);

  return null;
}
