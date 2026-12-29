// Planar shape model for projected gripper width, not contact/friction simulation.
export function shapeVertices(k,w,d){let v=k==='triangle'?[[0,-18],[18,18],[-18,18]]:k==='cross'?[[-6,-18],[6,-18],[6,-6],[18,-6],[18,6],[6,6],[6,18],[-6,18],[-6,6],[-18,6],[-18,-6],[-6,-6]]:k==='star'?Array.from({length:10},(_,i)=>{let a=-Math.PI/2+i*Math.PI/5,r=i%2?8:18;return [r*Math.cos(a),r*Math.sin(a)]}):Array.from({length:48},(_,i)=>[18*Math.cos(i*Math.PI/24),18*Math.sin(i*Math.PI/24)]);let X=v.map(a=>a[0]),Z=v.map(a=>a[1]),xmin=Math.min(...X),xmax=Math.max(...X),zmin=Math.min(...Z),zmax=Math.max(...Z);return v.map(([x,z])=>[(x-(xmin+xmax)/2)*w/(xmax-xmin),(z-(zmin+zmax)/2)*d/(zmax-zmin)])}
// Project the very same outline as the mesh onto the axis between the pads.
function bounds(k,w,d,rotation,yaw){
  const t=rotation*Math.PI/180-yaw;
  if(k==='circle'){
    const half=Math.hypot(w*Math.sin(t),d*Math.cos(t))/2;
    return {min:-half,max:half};
  }
  const lateral=shapeVertices(k,w,d).map(([x,z])=>x*Math.sin(t)+z*Math.cos(t));
  return {min:Math.min(...lateral),max:Math.max(...lateral)};
}
export function shapeWidth(...args){
  const {min,max}=bounds(...args);
  return max-min;
}

// With a fixed wrist, changing the pickup point also changes the jaw axis.
// Solve for the radial line bisecting the two support planes of the outline.
export function planGrip(k,p,c){
  const x=p.x-c.baseX,z=p.z-c.baseZ,r=Math.hypot(x,z);
  const bearing=Math.atan2(z,x);
  const projection=a=>bounds(k,p.w,p.d,p.r,a);
  let lo=bearing-Math.PI/2,hi=bearing+Math.PI/2;
  for(let i=0;i<42;i++){
    const a=(lo+hi)/2,{min,max}=projection(a);
    if(z*Math.cos(a)-x*Math.sin(a)+(min+max)/2>0)lo=a;
    else hi=a;
  }
  const a=(lo+hi)/2;
  const pick={x:c.baseX+r*Math.cos(a)+c.dx,y:c.boardY+p.h/2+c.tip+c.dy,
    z:c.baseZ+r*Math.sin(a)+c.dz};
  const yaw=Math.atan2(pick.z-c.baseZ,pick.x-c.baseX);
  const {min,max}=projection(yaw);
  const dx=p.x-pick.x,dz=p.z-pick.z;
  const along=dx*Math.cos(yaw)+dz*Math.sin(yaw);
  const lateral=dz*Math.cos(yaw)-dx*Math.sin(yaw);
  const error=lateral+(min+max)/2;
  // Transport the original local offset all the way to the centre of the bin.
  const bx=c.binX-c.baseX,bz=c.binZ-c.baseZ,br=Math.hypot(bx,bz);
  const turn=Math.atan2(bz,bx)-Math.asin(Math.max(-1,Math.min(1,lateral/(br||1))));
  const reach=Math.sqrt(Math.max(0,br*br-lateral*lateral))-along;
  const place={x:c.baseX+reach*Math.cos(turn),y:pick.y+c.binFloor,z:c.baseZ+reach*Math.sin(turn)};
  const width=max-min;
  const aligned=Math.abs(error)<0.1 && br>Math.abs(lateral) && reach>0 &&
    Math.abs(along)<=5 && c.tip+c.dy>=p.h/2+5 && Math.abs(c.dy)<p.h/2;
  return {pick,place,width,aligned,error,yaw,turn};
}
