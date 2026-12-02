import { bbox, inPolygon } from './vendor/opengeoworld/nature.js';
import { buildSpatialIndex } from './spatial-index.js';

// Metric coordinates are east/north; Three.js uses negative Z for north.
function segmentDistanceSquared(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / length)) : 0;
  return (x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2;
}
function ringClose(x, y, ring, radius) {
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    if (segmentDistanceSquared(x, y, ring[j], ring[i]) < radius * radius) return true;
  }
  return false;
}
function touchesPolygon(x, y, p, radius) {
  const b = p.box;
  if (x < b[0] - radius || x > b[2] + radius || y < b[1] - radius || y > b[3] + radius) return false;
  return inPolygon(x, y, p) || ringClose(x, y, p.outer, radius) || p.holes.some(h => ringClose(x, y, h, radius));
}
export function createNavigation({ buildings, water, roads, proj, radius }) {
  const convert = p => {
    const outer = p.outer.map(([lat, lon]) => proj.toLocal(lat, lon));
    return { outer, holes: (p.holes || []).map(r => r.map(([lat, lon]) => proj.toLocal(lat, lon))), box: bbox(outer), min: p.minHeight || 0, max: (p.minHeight || 0) + (p.height || 0) };
  };
  const obstacles = buildings.map(convert), waters = water.map(convert);
  const nearbyObstacles = buildSpatialIndex(obstacles, radius, .35), nearbyWaters = buildSpatialIndex(waters, radius, .35);
  const bridges = roads.filter(r => r.bridge && !r.tunnel).map(r => ({ width: r.width || 4, line: r.line.map(([lat, lon]) => proj.toLocal(lat, lon)) }));
  const onBridge = (x, n) => bridges.some(({width, line}) => line.some((p, i) => i > 0 && segmentDistanceSquared(x, n, line[i-1], p) <= (width / 2) ** 2));
  function blocked(x, z, altitude = 0, flying = false) {
    const north = -z, bodyRadius = .35;
    if (Math.hypot(x, z) >= radius - bodyRadius) return true;
    if (nearbyObstacles(x, north).some(p => altitude < p.max && altitude + 1.7 > p.min && touchesPolygon(x, north, p, bodyRadius))) return true;
    return !flying && !onBridge(x, north) && nearbyWaters(x, north).some(p => touchesPolygon(x, north, p, bodyRadius));
  }
  // Substeps prevent tunnelling through narrow walls. If the diagonal is blocked, slide along it.
  function move(x, z, dx, dz, altitude = 0, flying = false) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .25));
    dx /= steps; dz /= steps;
    for (let i = 0; i < steps; i++) {
      if (!blocked(x + dx, z + dz, altitude, flying)) { x += dx; z += dz; }
      else {
        if (!blocked(x + dx, z, altitude, flying)) x += dx;
        if (!blocked(x, z + dz, altitude, flying)) z += dz;
      }
    }
    return {x, z};
  }
  function nearestFree(x, z) {
    if (!blocked(x, z)) return {x, z};
    for (let distance = 2; distance < radius; distance += 2) {
      const steps = Math.max(8, Math.ceil(2 * Math.PI * distance / 3));
      for (let i = 0; i < steps; i++) {
        const a = i / steps * 2 * Math.PI, nx = x + Math.cos(a) * distance, nz = z + Math.sin(a) * distance;
        if (!blocked(nx, nz)) return {x: nx, z: nz};
      }
    }
    return null;
  }
  // Walk the view ray from the character toward the camera, stopping before a wall.
  function cameraDistance(x, z, headY, dirX, dirY, dirZ, wanted, ground) {
    for (let d = .4; d <= wanted; d += .25) {
      const cx = x + dirX * d, cz = z + dirZ * d;
      const height = headY + dirY * d - ground(cx, -cz);
      if (blocked(cx, cz, height, true)) return Math.max(.4, d - .4);
    }
    return wanted;
  }
  return { blocked, move, nearestFree, cameraDistance };
}
