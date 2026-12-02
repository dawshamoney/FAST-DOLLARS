import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solarPosition } from '../src/daylight.js';
const deg = rad => rad * 180 / Math.PI;
test('equatorial equinox noon is high, midnight is below horizon', () => {
  const noon = solarPosition(new Date('2026-03-20T12:00:00Z'), 0, 0);
  const midnight = solarPosition(new Date('2026-03-20T00:00:00Z'), 0, 0);
  assert.ok(deg(noon.altitude) > 85); assert.ok(deg(midnight.altitude) < -85);
});
test('Alexandria sunrise comes from east, sunset from west', () => {
  const morning = solarPosition(new Date('2026-06-21T04:00:00Z'), 31.21439, 29.91943);
  const evening = solarPosition(new Date('2026-06-21T17:00:00Z'), 31.21439, 29.91943);
  assert.ok(morning.east > .5); assert.ok(evening.east < -.5);
  assert.ok(Number.isFinite(morning.up));
});
test('invalid input is rejected', () => {
  assert.throws(() => solarPosition(new Date('bad'), 31, 29));
  assert.throws(() => solarPosition(new Date(), 91, 29));
});
