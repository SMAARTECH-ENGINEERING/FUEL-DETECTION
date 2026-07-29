const { linearRegression, mean } = require('../src/utils/statistics');

describe('utils/statistics (unit)', () => {
  describe('linearRegression', () => {
    it('returns null for fewer than 2 points', () => {
      expect(linearRegression([])).toBeNull();
      expect(linearRegression([{ x: 0, y: 5 }])).toBeNull();
    });

    it('returns null when all x values are identical (no meaningful trend line)', () => {
      expect(linearRegression([{ x: 1, y: 5 }, { x: 1, y: 10 }, { x: 1, y: 15 }])).toBeNull();
    });

    it('fits a perfect line exactly (y = 2x + 3)', () => {
      const points = [0, 1, 2, 3, 4].map((x) => ({ x, y: 2 * x + 3 }));
      const result = linearRegression(points);
      expect(result.slope).toBeCloseTo(2, 10);
      expect(result.intercept).toBeCloseTo(3, 10);
    });

    it('returns a near-zero slope for flat (no-trend) data', () => {
      const points = [0, 1, 2, 3].map((x) => ({ x, y: 10 }));
      const result = linearRegression(points);
      expect(result.slope).toBeCloseTo(0, 10);
      expect(result.intercept).toBeCloseTo(10, 10);
    });

    it('fits a reasonable trend line through noisy data', () => {
      // roughly increasing by ~2 per step, with small noise
      const points = [{ x: 0, y: 10 }, { x: 1, y: 11 }, { x: 2, y: 14 }, { x: 3, y: 15 }, { x: 4, y: 18 }];
      const result = linearRegression(points);
      expect(result.slope).toBeGreaterThan(1);
      expect(result.slope).toBeLessThan(3);
    });
  });

  describe('mean', () => {
    it('returns 0 for an empty array', () => {
      expect(mean([])).toBe(0);
    });

    it('returns the value itself for a single-element array', () => {
      expect(mean([42])).toBe(42);
    });

    it('averages several values correctly', () => {
      expect(mean([1, 2, 3, 4, 5])).toBe(3);
      expect(mean([10, 20])).toBe(15);
    });
  });
});
