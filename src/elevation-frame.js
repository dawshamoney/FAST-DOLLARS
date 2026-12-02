// Terrain tiles may contain building-sized spikes in urban surface models.
// Smooth over ~24 m for a less jagged visual approximation; this deliberately
// reduces detail and must not be presented as a survey-accurate elevation.
export function createElevationFrame() {
  let datum;
  return (elevation, projection) => {
    if (!elevation) return () => 0;
    const sample=(east,north) => {
      let sum=0;
      for(const [dx,wx] of [[-12,1],[0,2],[12,1]]) for(const [dy,wy] of [[-12,1],[0,2],[12,1]]) {
        const [lat,lon]=projection.toLatLon(east+dx,north+dy);
        sum+=elevation(lat,lon)*wx*wy;
      }
      return sum/16;
    };
    datum ??= sample(0,0);
    return (east,north)=>sample(east,north)-datum;
  };
}
