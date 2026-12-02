// Approximate solar position (NOAA fractional-year equations); not live weather.
// Azimuth is clockwise from north. Calculated from UTC so the viewer's time zone
// does not change lighting at a chosen destination.
export function solarPosition(date, latitude, longitude) {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime()) || !Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90) throw new RangeError('Invalid solar input');
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const day = Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - start) / 86400000);
  const hour = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const leap = ((date.getUTCFullYear() % 4 === 0 && date.getUTCFullYear() % 100 !== 0) || date.getUTCFullYear() % 400 === 0);
  const gamma = 2 * Math.PI / (leap ? 366 : 365) * (day - 1 + (hour - 12) / 24);
  const equation = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) - 0.014615 * Math.cos(2*gamma) - 0.040849 * Math.sin(2*gamma));
  const declination = 0.006918 - 0.399912*Math.cos(gamma) + 0.070257*Math.sin(gamma) - 0.006758*Math.cos(2*gamma) + 0.000907*Math.sin(2*gamma) - 0.002697*Math.cos(3*gamma) + 0.00148*Math.sin(3*gamma);
  const trueMinutes = ((hour * 60 + equation + 4 * longitude) % 1440 + 1440) % 1440;
  const hourAngle = (trueMinutes / 4 - 180) * Math.PI / 180, lat = latitude * Math.PI / 180;
  const east = -Math.cos(declination) * Math.sin(hourAngle);
  const north = Math.sin(declination)*Math.cos(lat) - Math.cos(declination)*Math.cos(hourAngle)*Math.sin(lat);
  const up = Math.sin(lat)*Math.sin(declination) + Math.cos(lat)*Math.cos(declination)*Math.cos(hourAngle);
  return { east, north, up, altitude: Math.asin(Math.max(-1, Math.min(1, up))), azimuth: (Math.atan2(east, north) + 2*Math.PI) % (2*Math.PI) };
}
