// Prefer a safe point alongside an actual mapped road, not an arbitrary empty lawn.
// All distances are approximate local metres and the facades remain generated.
export function findStreetSpawn(roads, proj, navigation, maxDistance = 100) {
  let best = null;
  for (const road of roads) {
    if (road.tunnel || road.bridge || road.kind !== 'road' || !Array.isArray(road.line)) continue;
    for (let i=1; i<road.line.length; i++) {
      const [ax, an] = proj.toLocal(...road.line[i-1]);
      const [bx, bn] = proj.toLocal(...road.line[i]);
      const az = -an, bz = -bn, dx=bx-ax, dz=bz-az, length=Math.hypot(dx,dz);
      if (length < 2 || !Number.isFinite(length)) continue;
      const t = Math.max(0, Math.min(1, -(ax*dx+az*dz)/(length*length)));
      const cx=ax+t*dx, cz=az+t*dz;
      const gap=(road.width || 6)/2 + .8;
      // OpenGeoWorld may omit a sidewalk on one-way roads or highways.
      // A missing sides object is allowed for other callers; explicit false is not.
      const sides = [...(road.sides?.left === false ? [] : [-1]), ...(road.sides?.right === false ? [] : [1])];
      for (const side of sides) {
        const x=cx-side*dz/length*gap, z=cz+side*dx/length*gap, distance=Math.hypot(x,z);
        if (distance>maxDistance || (best && distance>=best.distance) || navigation.blocked(x,z)) continue;
        // Looking along the mapped road. This is a camera orientation, not a route.
        best={x,z,distance,yaw:Math.atan2(-dx,-dz)};
      }
    }
  }
  return best;
}
