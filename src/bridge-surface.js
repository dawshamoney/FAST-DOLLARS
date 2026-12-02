// Surface shared by the drawn bridge deck and characters/vehicles. Road pieces
// are already in local east/north metres and have an assigned end-height pair.
export function bridgeSurface(terrain, roads, waterFloor = () => -Infinity) {
  const segments=[];
  for(const road of roads) {
    if(!road.bridge || road.tunnel || !road.deck || road.line.length<2) continue;
    const cumulative=[0];
    for(let i=1;i<road.line.length;i++) cumulative.push(cumulative[i-1]+Math.hypot(road.line[i][0]-road.line[i-1][0],road.line[i][1]-road.line[i-1][1]));
    const total=cumulative.at(-1); if(!total) continue;
    for(let i=1;i<road.line.length;i++) {
      const a=road.line[i-1],b=road.line[i],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
      if(length) segments.push({a,dx,dy,length,start:cumulative[i-1],total,deck:road.deck,width:(road.width||4)/2+(road.sides?.left||road.sides?.right?2.2:0)});
    }
  }
  return (east,north) => {
    let height=terrain(east,north);
    for(const s of segments) {
      const t=Math.max(0,Math.min(1,((east-s.a[0])*s.dx+(north-s.a[1])*s.dy)/(s.length*s.length)));
      if(Math.hypot(east-s.a[0]-t*s.dx,north-s.a[1]-t*s.dy)>s.width)continue;
      const deck=s.deck[0]+(s.deck[1]-s.deck[0])*(s.start+t*s.length)/s.total;
      height=Math.max(height,waterFloor(east,north)+.16,deck+.56);
    }
    return height;
  };
}
