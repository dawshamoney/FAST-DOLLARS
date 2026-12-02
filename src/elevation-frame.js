// Keep one vertical datum for the entire session, so neighbourhood replacement
// does not reset every landscape to zero at its own centre. A missing elevation
// tile still falls back to an explicitly reported flat approximation.
export function createElevationFrame() {
  let datum;
  return (elevation, projection) => {
    if (!elevation) return () => 0;
    datum ??= elevation(projection.lat0, projection.lon0);
    return (east,north) => {
      const [lat,lon]=projection.toLatLon(east,north);
      return elevation(lat,lon)-datum;
    };
  };
}
