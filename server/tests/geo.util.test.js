const { haversineDistanceKm, sumPathDistanceKm, isPointInCircle, isPointInPolygon } = require('../src/utils/geo');

describe('utils/geo (unit)', () => {
  describe('haversineDistanceKm', () => {
    it('returns 0 for identical points', () => {
      expect(haversineDistanceKm({ lat: 10, lng: 20 }, { lat: 10, lng: 20 })).toBe(0);
    });

    it('matches a known real-world distance within a small tolerance', () => {
      // London (51.5074, -0.1278) to Paris (48.8566, 2.3522) is ~344km
      const distance = haversineDistanceKm({ lat: 51.5074, lng: -0.1278 }, { lat: 48.8566, lng: 2.3522 });
      expect(distance).toBeGreaterThan(340);
      expect(distance).toBeLessThan(348);
    });

    it('is symmetric regardless of point order', () => {
      const a = { lat: 10, lng: 20 };
      const b = { lat: 15, lng: 25 };
      expect(haversineDistanceKm(a, b)).toBeCloseTo(haversineDistanceKm(b, a), 10);
    });
  });

  describe('sumPathDistanceKm', () => {
    it('returns 0 for fewer than 2 points', () => {
      expect(sumPathDistanceKm([])).toBe(0);
      expect(sumPathDistanceKm([{ lat: 10, lng: 20 }])).toBe(0);
    });

    it('sums consecutive segment distances, not a direct start-to-end distance', () => {
      const straight = [{ lat: 10, lng: 20 }, { lat: 10.1, lng: 20 }];
      const zigzag = [{ lat: 10, lng: 20 }, { lat: 10.1, lng: 20.1 }, { lat: 10.1, lng: 20 }];

      const straightDistance = sumPathDistanceKm(straight);
      const zigzagDistance = sumPathDistanceKm(zigzag);
      const zigzagDirect = haversineDistanceKm(zigzag[0], zigzag[zigzag.length - 1]);

      expect(straightDistance).toBeGreaterThan(0);
      // the zig-zag path covers more ground than a direct line between its endpoints
      expect(zigzagDistance).toBeGreaterThan(zigzagDirect);
    });
  });

  describe('isPointInCircle', () => {
    const center = { lat: 10, lng: 20 };

    it('is true for the center point itself and false far outside the radius', () => {
      expect(isPointInCircle(center, center, 5)).toBe(true);
      expect(isPointInCircle({ lat: 20, lng: 30 }, center, 5)).toBe(false);
    });

    it('is true exactly at the radius boundary (inclusive)', () => {
      // ~1km north of center
      const nearBoundary = { lat: 10.009, lng: 20 };
      const distance = haversineDistanceKm(nearBoundary, center);
      expect(isPointInCircle(nearBoundary, center, distance)).toBe(true);
    });
  });

  describe('isPointInPolygon', () => {
    const square = [
      { lat: 10, lng: 20 },
      { lat: 10, lng: 20.1 },
      { lat: 10.1, lng: 20.1 },
      { lat: 10.1, lng: 20 },
    ];

    it('detects a point clearly inside and clearly outside a square', () => {
      expect(isPointInPolygon({ lat: 10.05, lng: 20.05 }, square)).toBe(true);
      expect(isPointInPolygon({ lat: 11, lng: 21 }, square)).toBe(false);
    });

    it('handles a concave (non-convex) polygon correctly', () => {
      // an L-shape: the notch at (10.05, 20.05)-(10.1, 20.1) is cut out
      const lShape = [
        { lat: 10, lng: 20 },
        { lat: 10, lng: 20.1 },
        { lat: 10.05, lng: 20.1 },
        { lat: 10.05, lng: 20.05 },
        { lat: 10.1, lng: 20.05 },
        { lat: 10.1, lng: 20 },
      ];
      expect(isPointInPolygon({ lat: 10.02, lng: 20.02 }, lShape)).toBe(true); // inside the "foot" of the L
      expect(isPointInPolygon({ lat: 10.08, lng: 20.08 }, lShape)).toBe(false); // inside the cut-out notch
    });
  });
});
