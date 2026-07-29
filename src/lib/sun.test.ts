import { describe, expect, it } from 'vitest';
import {
  formatClock,
  getDaylight,
  getFogColor,
  getPhaseLabel,
  getSkyHorizon,
  getSkyZenith,
  getStarOpacity,
  getSunColor,
  getSunIntensity,
  getSunPosition,
  getWindowLightIntensity,
  isNight,
  normalizeTime,
  sunElevation,
} from './sun';

const HEX = /^#[0-9a-f]{6}$/i;

describe('normalizeTime', () => {
  it('wraps into [0, 1)', () => {
    expect(normalizeTime(0)).toBe(0);
    expect(normalizeTime(1)).toBe(0);
    expect(normalizeTime(1.25)).toBeCloseTo(0.25, 6);
    expect(normalizeTime(-0.25)).toBeCloseTo(0.75, 6);
  });
});

describe('sun geometry', () => {
  it('puts the sun overhead at noon and below ground at midnight', () => {
    const noon = getSunPosition(0.5, 100);
    expect(noon[1]).toBeGreaterThan(90); // high in the sky
    const midnight = getSunPosition(0, 100);
    expect(midnight[1]).toBeLessThan(-90); // below the horizon
  });

  it('rises in the east (+X) and sets in the west (-X)', () => {
    expect(getSunPosition(0.25, 100)[0]).toBeGreaterThan(50); // sunrise east
    expect(getSunPosition(0.75, 100)[0]).toBeLessThan(-50); // sunset west
  });

  it('elevation is positive by day and negative by night', () => {
    expect(sunElevation(0.5)).toBeGreaterThan(0.9);
    expect(sunElevation(0)).toBeLessThan(-0.9);
    expect(sunElevation(0.25)).toBeCloseTo(0, 5);
  });
});

describe('daylight & night', () => {
  it('is full daylight at noon and dark at midnight', () => {
    expect(getDaylight(0.5)).toBeCloseTo(1, 2);
    expect(getDaylight(0)).toBe(0);
  });

  it('flags night around midnight, not midday', () => {
    expect(isNight(0)).toBe(true);
    expect(isNight(0.5)).toBe(false);
  });

  it('sun intensity is brightest at noon and dim at night', () => {
    expect(getSunIntensity(0.5)).toBeGreaterThan(getSunIntensity(0.25));
    expect(getSunIntensity(0)).toBeLessThan(0.3);
  });
});

describe('window lights & stars are inverse to daylight', () => {
  it('windows are lit at night and off at noon', () => {
    expect(getWindowLightIntensity(0)).toBeGreaterThan(0.8);
    expect(getWindowLightIntensity(0.5)).toBe(0);
  });

  it('stars are visible at night and hidden by day', () => {
    expect(getStarOpacity(0)).toBeGreaterThan(0.8);
    expect(getStarOpacity(0.5)).toBe(0);
  });
});

describe('formatClock', () => {
  it('formats the normalized time as HH:MM', () => {
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(0.5)).toBe('12:00');
    expect(formatClock(0.25)).toBe('06:00');
    expect(formatClock(0.75)).toBe('18:00');
  });
});

describe('getPhaseLabel', () => {
  it('labels the key parts of the cycle', () => {
    expect(getPhaseLabel(0)).toBe('Night');
    expect(getPhaseLabel(0.5)).toBe('Midday');
    expect(getPhaseLabel(0.27)).toBe('Dawn');
    expect(getPhaseLabel(0.78)).toBe('Dusk');
  });
});

describe('color helpers return valid hex', () => {
  it('produces #rrggbb across the whole cycle', () => {
    for (let t = 0; t < 1; t += 0.05) {
      expect(getSkyZenith(t)).toMatch(HEX);
      expect(getSkyHorizon(t)).toMatch(HEX);
      expect(getFogColor(t)).toMatch(HEX);
      expect(getSunColor(t)).toMatch(HEX);
    }
  });
});
