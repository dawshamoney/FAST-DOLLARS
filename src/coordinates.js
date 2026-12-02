// Geographic coordinates accepted by the Web Mercator tile providers used here.
export function parseCoordinates(latitude, longitude) {
  const normalize = value => String(value).trim().replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x6f0)).replace('٫','.');
  const a=normalize(latitude), b=normalize(longitude);
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(a) || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(b)) return null;
  const lat=Number(a), lng=Number(b);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat)>84.9 || Math.abs(lng)>180) return null;
  return {lat,lng};
}
