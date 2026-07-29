import { describe, expect, it } from 'vitest';
import { isTreePlantable, terrainHeight, WORLD } from './terrain';
import { ringMerlons, scatterTrees, windowBandOffsets } from './scatter';

describe('terrainHeight', () => {
  it('is deterministic', () => {
    expect(terrainHeight(40, -20)).toBe(terrainHeight(40, -20));
  });

  it('rises toward the castle summit and falls off into the valley', () => {
    const summit = terrainHeight(WORLD.center[0], WORLD.center[1]);
    const farAway = terrainHeight(WORLD.center[0] + 400, WORLD.center[1] + 400);
    expect(summit).toBeGreaterThan(farAway);
  });

  it('clamps the plateau under the castle so the crag has a base', () => {
    expect(terrainHeight(WORLD.center[0], WORLD.center[1])).toBeLessThanOrEqual(-2);
  });
});

describe('isTreePlantable', () => {
  it('rejects the bare rock right under the castle', () => {
    expect(isTreePlantable(WORLD.center[0], WORLD.center[1])).toBe(false);
  });

  it('accepts at least some mid-slope ground', () => {
    let planted = 0;
    for (let x = -300; x <= 300; x += 20) {
      for (let z = -300; z <= 300; z += 20) {
        if (isTreePlantable(x, z)) planted++;
      }
    }
    expect(planted).toBeGreaterThan(20);
  });
});

describe('scatterTrees', () => {
  const area = { minX: -250, maxX: 250, minZ: -250, maxZ: 250 };

  it('is deterministic for a fixed seed', () => {
    const a = scatterTrees(area, 12, 99);
    const b = scatterTrees(area, 12, 99);
    expect(a.length).toBe(b.length);
    expect(a[0]).toEqual(b[0]);
  });

  it('only plants on plantable ground and within the area', () => {
    const trees = scatterTrees(area, 14, 5);
    expect(trees.length).toBeGreaterThan(0);
    for (const t of trees) {
      const [x, y, z] = t.position;
      expect(x).toBeGreaterThanOrEqual(area.minX - 14);
      expect(x).toBeLessThanOrEqual(area.maxX + 14);
      expect(isTreePlantable(x, z)).toBe(true);
      expect(y).toBeCloseTo(terrainHeight(x, z), 5);
      expect(t.scale).toBeGreaterThan(0);
    }
  });

  it('respects the max count', () => {
    const trees = scatterTrees(area, 2, 1, 50);
    expect(trees.length).toBeLessThanOrEqual(50);
  });
});

describe('ringMerlons', () => {
  it('wraps the full perimeter with no gaps at the corners', () => {
    const merlons = ringMerlons(10, 6, 5, 2);
    expect(merlons.length).toBeGreaterThan(8);
    // Every merlon sits on the perimeter of the 10 x 6 rectangle.
    for (const m of merlons) {
      const [x, , z] = m.position;
      const onX = Math.abs(Math.abs(x) - 10) < 1e-6;
      const onZ = Math.abs(Math.abs(z) - 6) < 1e-6;
      expect(onX || onZ).toBe(true);
    }
  });
});

describe('windowBandOffsets', () => {
  it('centres a symmetric band', () => {
    const offs = windowBandOffsets(20, 4, 2);
    expect(offs).toHaveLength(4);
    const sum = offs.reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(0, 6);
  });

  it('handles the single-window and empty cases', () => {
    expect(windowBandOffsets(10, 1)).toEqual([0]);
    expect(windowBandOffsets(10, 0)).toEqual([]);
  });
});
