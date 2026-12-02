// A bounded broad-phase grid; exact polygon tests still decide collision.
// Boxes and query points use the same local east/north metre coordinates.
export function buildSpatialIndex(items, extent, margin = 0, cellSize = 32) {
  const cells = new Map();
  for (const item of items) {
    const [minX,minY,maxX,maxY]=item.box;
    const x0=Math.floor(Math.max(-extent,minX-margin)/cellSize), x1=Math.floor(Math.min(extent,maxX+margin)/cellSize);
    const y0=Math.floor(Math.max(-extent,minY-margin)/cellSize), y1=Math.floor(Math.min(extent,maxY+margin)/cellSize);
    for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
      const key=`${x},${y}`;let cell=cells.get(key);if(!cell)cells.set(key,cell=[]);cell.push(item);
    }
  }
  return (x,y)=>cells.get(`${Math.floor(x/cellSize)},${Math.floor(y/cellSize)}`) || [];
}
