import { describe, expect, it } from 'vitest';
import {
  BUILDINGS,
  CASTLE_BOUNDS,
  CASTLE_CENTER,
  ROUND_TOWERS,
  SQUARE_TOWERS,
  TERRACE,
} from './castleConfig';
import { HOTSPOTS } from './hotspots';

describe('building massing', () => {
  it('runs east → west along the ridge (gatehouse highest X, Palas lowest)', () => {
    const gatehouse = BUILDINGS.find((b) => b.id === 'gatehouse')!;
    const palasWest = BUILDINGS.find((b) => b.id === 'palas-west')!;
    expect(gatehouse.center[0]).toBeGreaterThan(palasWest.center[0]);
  });

  it('puts the Palas (west) on the higher terrace than the gatehouse (east)', () => {
    const gatehouse = BUILDINGS.find((b) => b.id === 'gatehouse')!;
    const palasEast = BUILDINGS.find((b) => b.id === 'palas-east')!;
    expect(gatehouse.center[1]).toBe(TERRACE.lower);
    expect(palasEast.center[1]).toBe(TERRACE.upper);
    expect(TERRACE.upper).toBeGreaterThan(TERRACE.lower);
  });

  it('only the gatehouse is brick; the rest is limestone', () => {
    const brick = BUILDINGS.filter((b) => b.material === 'brick');
    expect(brick).toHaveLength(1);
    expect(brick[0].id).toBe('gatehouse');
  });

  it('bends the two Palas halls relative to each other', () => {
    const east = BUILDINGS.find((b) => b.id === 'palas-east')!;
    const west = BUILDINGS.find((b) => b.id === 'palas-west')!;
    expect((east.rotationY ?? 0) !== (west.rotationY ?? 0)).toBe(true);
  });

  it('gives every building positive dimensions', () => {
    for (const b of BUILDINGS) {
      expect(b.size.every((s) => s > 0)).toBe(true);
    }
  });
});

describe('towers', () => {
  it('makes the Palas stair tower the tallest element', () => {
    const stair = SQUARE_TOWERS.find((t) => t.id === 'palas-stair-tower')!;
    const square = SQUARE_TOWERS.find((t) => t.id === 'square-tower')!;
    expect(stair.height).toBeGreaterThan(square.height);
    expect(stair.capKind).toBe('pinnacle');
  });

  it('has slim, tall round stair turrets', () => {
    expect(ROUND_TOWERS.length).toBeGreaterThanOrEqual(4);
    for (const t of ROUND_TOWERS) {
      expect(t.radius).toBeLessThan(t.height); // slender
      expect(t.spireHeight).toBeGreaterThan(0);
    }
  });
});

describe('CASTLE_BOUNDS / CENTER', () => {
  it('spans the whole ridge and reaches the tower peak', () => {
    expect(CASTLE_BOUNDS.east).toBeGreaterThan(CASTLE_BOUNDS.west);
    expect(CASTLE_BOUNDS.peakY).toBeGreaterThan(70);
    expect(CASTLE_CENTER[0]).toBeGreaterThan(CASTLE_BOUNDS.west);
    expect(CASTLE_CENTER[0]).toBeLessThan(CASTLE_BOUNDS.east);
  });
});

describe('hotspots', () => {
  it('has unique ids and non-empty copy', () => {
    const ids = new Set(HOTSPOTS.map((h) => h.id));
    expect(ids.size).toBe(HOTSPOTS.length);
    for (const h of HOTSPOTS) {
      expect(h.title.length).toBeGreaterThan(0);
      expect(h.detail.length).toBeGreaterThan(20);
      expect(h.position).toHaveLength(3);
    }
  });
});
