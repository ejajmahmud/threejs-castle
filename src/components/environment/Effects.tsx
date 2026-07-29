'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import {
  EffectComposer,
  N8AO,
  Bloom,
  ToneMapping,
  Vignette,
  SMAA,
} from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { getDaylight } from '@/lib/sun';

/**
 * Full-screen post-processing stack. This is where most of the "realism" lives:
 *
 * - **N8AO** — screen-space ambient occlusion. Grounds every mass into the
 *   terrain and darkens recesses (under eaves, between merlons, tree hollows),
 *   which a flat-lit polygon scene otherwise lacks entirely.
 * - **Bloom** — HDR glow. The lit windows and gilded finials are emissive above
 *   1.0 at night, so they bleed light the way real lit windows do; by day it
 *   only catches sun-glare on the sky and metal.
 * - **ToneMapping (Neutral)** — the EffectComposer renders the scene to a linear
 *   HDR buffer (three only tone-maps when drawing straight to the canvas), so the
 *   tone-map is applied here. It uses Khronos PBR **Neutral**, not ACES: ACES
 *   desaturated the bright daytime sky to white, while Neutral keeps it blue.
 * - **Vignette + SMAA** — a gentle lens falloff and edge antialiasing on the
 *   final tone-mapped image.
 *
 * Bloom strength tracks the day/night cycle so nights glow warmly without the
 * daytime sky blooming out.
 */
export function Effects({ timeOfDay }: { timeOfDay: number }) {
  const day = getDaylight(timeOfDay);

  // Glow harder at night (lit windows, finials), gentler by day (sun/metal only).
  const bloomIntensity = 0.4 + (1 - day) * 0.55;
  const bloomThreshold = 0.62 + day * 0.28;

  // Vignette deepens at night for a cinematic, moonlit frame; kept lighter by
  // day so a clear sky doesn't darken to navy in the corners.
  const vignetteDarkness = 0.4 + (1 - day) * 0.32;

  // HalfFloat lets bloom and tone mapping work in HDR rather than clipping at 1.
  const frameBufferType = useMemo(() => THREE.HalfFloatType, []);

  return (
    <EffectComposer multisampling={0} frameBufferType={frameBufferType}>
      <N8AO
        aoRadius={9}
        distanceFalloff={1.4}
        intensity={2.2}
        quality="medium"
        halfRes
        screenSpaceRadius={false}
        color="#0a0c12"
      />
      <Bloom
        mipmapBlur
        intensity={bloomIntensity}
        luminanceThreshold={bloomThreshold}
        luminanceSmoothing={0.22}
        radius={0.72}
      />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <Vignette eskil={false} offset={0.28} darkness={vignetteDarkness} />
      <SMAA />
    </EffectComposer>
  );
}
