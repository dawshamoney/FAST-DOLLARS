// Simple arcade handling, not a physics simulation or live traffic. Coordinates
// are local metres; heading zero points north (negative Z).
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const CAR_HALF_WIDTH = 1.0, CAR_HALF_LENGTH = 2.05;
export function carClear(navigation, x, z, heading) {
  const sin=Math.sin(heading), cos=Math.cos(heading);
  // Sample the footprint at sub-metre intervals. Navigation's own radius adds
  // another 0.35 m margin against building and water edges.
  for(let side=-2;side<=2;side++)for(let along=-5;along<=5;along++) {
    const s=side*CAR_HALF_WIDTH/2, f=along*CAR_HALF_LENGTH/5;
    if(navigation.blocked(x+s*cos-f*sin,z-s*sin-f*cos)) return false;
  }
  return true;
}
export function stepCar(car, input, dt, navigation) {
  dt=clamp(dt,0,.05);
  const throttle=clamp(input.throttle,-1,1), steering=clamp(input.steering,-1,1);
  let speed=car.speed;
  if(throttle) speed += throttle*(speed*throttle<0 ? 12 : 7)*dt;
  else speed *= Math.max(0,1-1.6*dt);
  speed=clamp(speed,-5,19);
  const turn=-steering * clamp(Math.abs(speed)/4,0,1) * Math.sign(speed) * .85 * dt;
  const dx=-Math.sin(car.heading+turn/2)*speed*dt, dz=-Math.cos(car.heading+turn/2)*speed*dt;
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.2));
  let x=car.x,z=car.z,heading=car.heading;
  for(let i=0;i<steps;i++){
    const nextHeading=heading+turn/steps, nx=x+dx/steps,nz=z+dz/steps;
    if(!carClear(navigation,nx,nz,nextHeading)) return {...car,x,z,heading,speed:0,blocked:true};
    x=nx;z=nz;heading=nextHeading;
  }
  return {...car,x,z,heading,speed,blocked:false};
}
export function findCarPlacement(x,z,heading,navigation) {
  const cos=Math.cos(heading),sin=Math.sin(heading);
  for(const side of [1,-1]) for(const distance of [3.1,4.5,6]) {
    const cx=x+side*cos*distance,cz=z-side*sin*distance;
    if(carClear(navigation,cx,cz,heading))return {x:cx,z:cz,heading,speed:0};
  }
  return null;
}
export function findCarExit(car,navigation) {
  const cos=Math.cos(car.heading),sin=Math.sin(car.heading);
  for(const side of [1,-1]) for(const distance of [2,2.7,3.5]) {
    const x=car.x+side*cos*distance,z=car.z-side*sin*distance;
    if(!navigation.blocked(x,z))return {x,z};
  }
  return null;
}
