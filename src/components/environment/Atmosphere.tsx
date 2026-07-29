'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Sky } from '@react-three/drei';
import * as THREE from 'three';
import { palette } from '@/lib/palette';
import { clamp, mixHex, makeRng, smoothstep } from '@/lib/math';
import {
  getDaylight,
  getStarOpacity,
  getSunPosition,
  getSkyHorizon,
  sunElevation,
} from '@/lib/sun';
import { softSpriteTexture } from './softTexture';

/**
 * A deep night-sky dome that fades in once the sun is well below the horizon and
 * covers drei's `<Sky>` (which never goes truly dark). It only ramps up *after*
 * dusk — keyed on sun elevation, not daylight — so the colourful dawn/dusk skies
 * are left intact. Stars and the moon sit inside it (smaller radius) and show on
 * top.
 */
function NightDome({ timeOfDay }: { timeOfDay: number }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        fog: false,
        uniforms: {
          uOpacity: { value: 0 },
          uTop: { value: new THREE.Color(palette.skyNight) },
          uBottom: { value: new THREE.Color('#141d36') },
        },
        vertexShader: `
          varying vec3 vP;
          void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: `
          varying vec3 vP;
          uniform vec3 uTop, uBottom;
          uniform float uOpacity;
          void main() {
            float h = clamp(normalize(vP).y, 0.0, 1.0);
            gl_FragColor = vec4(mix(uBottom, uTop, pow(h, 0.55)), uOpacity);
          }
        `,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  const opacity = clamp(smoothstep(-0.28, -0.62, sunElevation(timeOfDay)));
  material.uniforms.uOpacity.value = opacity;
  if (opacity <= 0.001) return null;
  return (
    <mesh material={material} renderOrder={-10}>
      <sphereGeometry args={[4200, 32, 16]} />
    </mesh>
  );
}

/** A fading point-cloud starfield on a far shell. */
function Stars({ timeOfDay }: { timeOfDay: number }) {
  const geometry = useMemo(() => {
    const rng = makeRng(8675309);
    const count = 1600;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Upper hemisphere only.
      const u = rng();
      const v = rng() * 0.55 + 0.02;
      const theta = u * Math.PI * 2;
      const phi = Math.acos(1 - v);
      const r = 1500;
      positions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      positions[i * 3 + 1] = Math.cos(phi) * r;
      positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return g;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  const opacity = getStarOpacity(timeOfDay);
  if (opacity <= 0.001) return null;
  return (
    <points geometry={geometry}>
      <pointsMaterial
        color="#fff7e0"
        size={3.1}
        sizeAttenuation={false}
        transparent
        opacity={opacity}
        depthWrite={false}
      />
    </points>
  );
}

/**
 * The moon: a bright self-lit disc with a soft additive halo. It fades in with
 * the stars and, being emissive above 1, blooms into a soft glow — the scene's
 * apparent light source on a dark night. It drifts low across the northern sky
 * (see below for why it isn't placed at the true antipode).
 */
function Moon({ timeOfDay }: { timeOfDay: number }) {
  const tex = useMemo(() => softSpriteTexture(), []);
  // setRGB writes the linear working values straight through, so > 1 reads as
  // HDR and blooms; the disc is a touch brighter than pure white moonlight.
  const discColor = useMemo(() => new THREE.Color().setRGB(1.4, 1.45, 1.62), []);
  const haloColor = useMemo(() => new THREE.Color(palette.moon), []);

  const opacity = getStarOpacity(timeOfDay);
  const moonTime = (timeOfDay + 0.5) % 1;
  // Sit at a fixed low elevation and drift E→W across the *northern* sky — the
  // band the castle camera actually looks at. (drei's sun/moon arc is biased
  // south and rides the zenith at midnight, so it would never be in frame.) The
  // moonlight rig in Lighting is unchanged; this is the visible disc.
  const pos = useMemo<[number, number, number]>(() => {
    const r = 2400;
    const elev = 0.14; // ~8° — clears the ridgelines, sits comfortably in view
    const arc = (moonTime - 0.25) * Math.PI * 2;
    let dx = Math.cos(arc) * 0.7;
    let dz = -0.72; // northward
    const h = Math.hypot(dx, dz);
    dx /= h;
    dz /= h;
    const cosE = Math.cos(elev);
    return [dx * cosE * r, Math.sin(elev) * r, dz * cosE * r];
  }, [moonTime]);

  if (opacity <= 0.001) return null;
  return (
    <group position={pos}>
      {/* Soft glow halo. */}
      <Billboard>
        <mesh>
          <planeGeometry args={[680, 680]} />
          <meshBasicMaterial
            map={tex}
            color={haloColor}
            transparent
            opacity={opacity * 0.55}
            depthWrite={false}
            fog={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </Billboard>
      {/* The disc itself. */}
      <mesh>
        <sphereGeometry args={[95, 32, 24]} />
        <meshBasicMaterial
          color={discColor}
          transparent
          opacity={opacity}
          depthWrite={false}
          fog={false}
        />
      </mesh>
    </group>
  );
}

/**
 * The sun: a bright warm disc with a strong glow, riding low across the sky so
 * it stays in the castle camera's shallow view band, rising in the east and
 * setting in the west. Like the moon it drifts through the *northern* sky (the
 * true arc is biased south, behind the default viewpoint); the directional
 * sunlight rig in Lighting is unchanged. Blooms into a bright flare.
 */
function Sun({ timeOfDay, fogginess }: { timeOfDay: number; fogginess: number }) {
  const tex = useMemo(() => softSpriteTexture(), []);
  // Far brighter than the daytime sky so it stays a white-hot, blooming flare
  // against it rather than washing into the bright horizon.
  const discColor = useMemo(() => new THREE.Color().setRGB(4.4, 3.9, 2.9), []);
  const haloColor = useMemo(() => new THREE.Color(palette.sunWarm), []);

  // Bright and clear through clear/hazy skies; as cloud cover thickens toward
  // the foggy end the sun is swallowed by it, so fade the disc out.
  const clear = 1 - smoothstep(0.34, 0.82, fogginess);
  const opacity = clamp(smoothstep(-0.06, 0.08, sunElevation(timeOfDay))) * clear;
  const pos = useMemo<[number, number, number]>(() => {
    const r = 2600;
    const arc = (timeOfDay - 0.25) * Math.PI * 2;
    // Sit well clear of the hazy horizon band so the disc reads against open
    // blue sky, climbing higher still toward midday.
    const elev = clamp(0.1 + Math.max(0, Math.sin(arc)) * 0.2, 0.1, 0.32);
    let dx = Math.cos(arc) * 0.55; // gentle east → west drift
    let dz = -0.78; // strongly north — the band of open sky this camera looks into
    const h = Math.hypot(dx, dz);
    dx /= h;
    dz /= h;
    const cosE = Math.cos(elev);
    return [dx * cosE * r, Math.sin(elev) * r, dz * cosE * r];
  }, [timeOfDay]);

  if (opacity <= 0.001) return null;
  return (
    <group position={pos}>
      {/* Warm glow — kept fairly tight so the sun reads as a defined disc with
          a halo rather than a broad white wash across the sky. */}
      <Billboard>
        <mesh>
          <planeGeometry args={[900, 900]} />
          <meshBasicMaterial
            map={tex}
            color={haloColor}
            transparent
            opacity={opacity * 0.7}
            depthWrite={false}
            fog={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </Billboard>
      {/* The disc itself. */}
      <mesh>
        <sphereGeometry args={[165, 32, 24]} />
        <meshBasicMaterial
          color={discColor}
          transparent
          opacity={opacity}
          depthWrite={false}
          fog={false}
        />
      </mesh>
    </group>
  );
}

/** A layer of drifting billboard clouds; coverage and opacity track the slider. */
function CloudLayer({ timeOfDay, fogginess }: { timeOfDay: number; fogginess: number }) {
  const tex = useMemo(() => softSpriteTexture(), []);
  const ref = useRef<THREE.Group>(null);
  const puffs = useMemo(() => {
    const rng = makeRng(4242);
    return Array.from({ length: 20 }, () => ({
      x: (rng() - 0.5) * 1100,
      y: 140 + rng() * 150,
      z: (rng() - 0.5) * 1100 - 150,
      scale: 120 + rng() * 170,
      speed: 4 + rng() * 6,
    }));
  }, []);

  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.children.forEach((child, i) => {
      child.position.x += puffs[i].speed * delta;
      if (child.position.x > 650) child.position.x = -650;
    });
  });

  const day = getDaylight(timeOfDay);
  const color = mixHex('#ffffff', getSkyHorizon(timeOfDay), 0.35);
  // Coverage scales straight off the slider so clear (0) is a genuinely empty
  // blue sky — no residual wisps — ramping up to broken, larger cover when
  // foggy (kept short of a solid overcast so the castle still reads).
  const opacity = clamp((0.05 + day * 0.14) * fogginess * 2.6, 0, 0.6);
  const sizeMul = 0.9 + fogginess * 0.6;

  return (
    <group ref={ref}>
      {puffs.map((p, i) => (
        <Billboard key={i} position={[p.x, p.y, p.z]}>
          <mesh scale={[sizeMul, sizeMul, 1]}>
            <planeGeometry args={[p.scale, p.scale * 0.55]} />
            <meshBasicMaterial
              map={tex}
              color={color}
              transparent
              opacity={opacity}
              depthWrite={false}
            />
          </mesh>
        </Billboard>
      ))}
    </group>
  );
}

export function Atmosphere({ timeOfDay, fogginess }: { timeOfDay: number; fogginess: number }) {
  const sunPos = useMemo(() => getSunPosition(timeOfDay, 1), [timeOfDay]);
  const day = getDaylight(timeOfDay);

  return (
    <group>
      <Sky
        distance={4500}
        sunPosition={sunPos}
        // Turbidity is the haze (Mie) term — it, not the scene fog, is what
        // milks out the sky. Tie it to the slider so clear weather drops to a
        // very low turbidity (clean, deep blue) and heavy fog climbs to a
        // milky overcast.
        turbidity={1.8 + fogginess * 8.2}
        // Rayleigh is the blue-scattering term: low at night (so the NightDome
        // can take over) and high by day. It has to be pushed hard because the
        // ACES tone-map desaturates bright highlights toward white — a strong
        // Rayleigh keeps the daytime sky a saturated blue through it.
        rayleigh={0.18 + day * 4.5}
        mieCoefficient={0.004}
        mieDirectionalG={0.82}
      />
      <NightDome timeOfDay={timeOfDay} />
      <Stars timeOfDay={timeOfDay} />
      <Sun timeOfDay={timeOfDay} fogginess={fogginess} />
      <Moon timeOfDay={timeOfDay} />
      <CloudLayer timeOfDay={timeOfDay} fogginess={fogginess} />
    </group>
  );
}
