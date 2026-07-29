import * as THREE from 'three';

let cached: THREE.Texture | null = null;

/**
 * A soft radial-gradient sprite texture (opaque white centre fading to
 * transparent) used for billboard clouds and drifting mist. Built once on the
 * client via a canvas; returns a 1x1 fallback if no DOM is available.
 */
export function softSpriteTexture(): THREE.Texture {
  if (cached) return cached;
  if (typeof document === 'undefined') {
    cached = new THREE.Texture();
    return cached;
  }
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.65)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cached = tex;
  return tex;
}
