// Samples a finite set of Terrarium tiles in global pixel coordinates. A road
// or building can extend beyond the loaded neighborhood; extrapolate its edge
// rather than inventing 0m sea level for missing pixels (which creates ramps).
export function sampleTilePixels(tiles, x0, x1, y0, y1, gx, gy) {
  const px = (x, y) => {
    x = Math.max(x0 * 256, Math.min((x1 + 1) * 256 - 1, x));
    y = Math.max(y0 * 256, Math.min((y1 + 1) * 256 - 1, y));
    const tx = Math.floor(x / 256), ty = Math.floor(y / 256);
    const tile = tiles.get(`${tx}/${ty}`);
    if (!tile) throw new Error('Missing elevation tile');
    return tile[(y - ty * 256) * 256 + x - tx * 256];
  };
  const x = Math.floor(gx), y = Math.floor(gy), ax = gx - x, ay = gy - y;
  return (px(x,y)*(1-ax)+px(x+1,y)*ax)*(1-ay)+(px(x,y+1)*(1-ax)+px(x+1,y+1)*ax)*ay;
}
