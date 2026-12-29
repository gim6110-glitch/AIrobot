import {shapeVertices} from './student-math.js';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {cameraPosition,cameraLensPosition,WORK_SURFACE} from './camera-layout.js';
export function createStudent3D(host){
 const scene=new THREE.Scene();scene.background=new THREE.Color(0xeaf1f5);
 const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));host.append(renderer.domElement);
 const camera=new THREE.PerspectiveCamera(45,1,1,3000);camera.position.set(700,620,660);
 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(210,100,0);controls.enableDamping=true;controls.mouseButtons={LEFT:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.ROTATE,RIGHT:THREE.MOUSE.PAN};renderer.domElement.addEventListener('pointerdown',e=>{
   if(e.button===1){e.preventDefault();if(camMode)cameraView(false)}
 },true);renderer.domElement.addEventListener('auxclick',e=>{if(e.button===1)e.preventDefault()});controls.update();
 scene.add(new THREE.HemisphereLight(0xffffff,0x708090,2.5));let light=new THREE.DirectionalLight(0xffffff,2.5);light.position.set(100,650,200);scene.add(light);
 const mount=new THREE.Group();scene.add(mount);
 const staticG=new THREE.Group(),arm=new THREE.Group(),objects=new THREE.Group(),pathG=new THREE.Group();scene.add(staticG,arm,objects,pathG);
 const clear=g=>{for(const o of [...g.children]){g.remove(o);o.traverse(n=>{n.geometry?.dispose();if(n.material){for(let m of Array.isArray(n.material)?n.material:[n.material]){m.map?.dispose();m.dispose()}}})}};
 const mat=c=>new THREE.MeshStandardMaterial({color:c});
 function box(g,w,h,d,x,y,z,c){let m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);g.add(m);return m}
 function cyl(g,r,h,x,y,z,c){let m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,32),mat(c));m.position.set(x,y,z);g.add(m);return m}
 function rod(g,a,b,r,c){let A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),v=B.clone().sub(A);let m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,Math.max(v.length(),.001),12),mat(c));m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());g.add(m)}
 function line(g,pts,c){let geom=new THREE.BufferGeometry().setFromPoints(pts.map(p=>new THREE.Vector3(...p)));g.add(new THREE.Line(geom,new THREE.LineBasicMaterial({color:c})))}
 function marker(g,p,k){let s=new THREE.Shape();const points=shapeVertices(k,p.w,p.d);
 points.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();
 let mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:p.h,bevelEnabled:false}),mat({circle:0x369ac7,triangle:0xe06455,cross:0xcf9e35,star:0x6d75bc}[k]));mesh.rotation.x=-Math.PI/2;
 let holder=new THREE.Group();holder.add(mesh);holder.rotation.y=-p.r*Math.PI/180;holder.position.set(p.x,p.y,p.z);g.add(holder);return holder}
 const grip=new THREE.Group(),jaws=new THREE.Group(),items={};
 grip.add(jaws);scene.add(grip);
 let current=null,camMode=false,animToken=0;
 function drawArm(q,gripWidth){clear(arm);clear(jaws);grip.visible=!!q?.reachable;let c=current.cfg;let A=[c.baseX,c.baseY+c.L1,c.baseZ];cyl(arm,48,10,c.baseX,c.baseY+5,c.baseZ,0x2a4b63);cyl(arm,28,c.L1,c.baseX,c.baseY+c.L1/2,c.baseZ,0xe36b35);
 if(!q?.reachable)return;let [a,b,d]=q.joint.map(v=>v*Math.PI/180);let pos=(r,h)=>[c.baseX+r*Math.cos(a),c.baseY+h,c.baseZ+r*Math.sin(a)];let r1=c.L2*Math.cos(b),h1=c.L1+c.L2*Math.sin(b),r2=r1+c.L3*Math.cos(b+d),h2=h1+c.L3*Math.sin(b+d);let B=pos(r1,h1),C=pos(r2,h2),T=pos(r2+c.L4,h2);rod(arm,A,B,10,0xe36b35);rod(arm,B,C,8,0xe36b35);rod(arm,C,T,5,0xaa4925);for(let p of [A,B,C])cyl(arm,11,12,...p,0x2a4b63);
 grip.position.set(...T);grip.rotation.y=-a;
 const depth=c.tip+Math.min(5,current.coords(current.slot).h/2-1);
 box(jaws,30,10,gripWidth+14,0,0,0,0x344e63);
 for(let sign of [-1,1])box(jaws,current.jawLength,depth,6,0,-depth/2,sign*(gripWidth/2+3),0x344e63);
 }
 function cameraView(on){camMode=on;mount.visible=pathG.visible=!on;if(!current)return;let c=current.cfg;if(on){let lens=cameraLensPosition({heightMm:c.camH,offsetXmm:c.camX,offsetZmm:c.camZ,fovDeg:c.fov,showFootprint:true});camera.position.set(lens.x,lens.y,lens.z);camera.up.set(1,0,0);camera.fov=c.fov;camera.lookAt(WORK_SURFACE.x,WORK_SURFACE.y,WORK_SURFACE.z);controls.enabled=false}else{camera.up.set(0,1,0);camera.fov=45;camera.position.set(700,620,660);controls.target.set(210,100,0);controls.enabled=true;controls.update()}resize()}
 function resize(){let w=Math.max(260,host.clientWidth),h=Math.max(260,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=camMode?16/9:w/h;camera.updateProjectionMatrix()}
 function redraw(data){animToken++;current=data;for(const holder of Object.values(items))objects.add(holder);clear(mount);clear(staticG);clear(objects);clear(pathG);let {cfg:c,shape,coords,fp,path}=data;
 box(staticG,640,12,470,195,-6,35,0xc8d4dc);box(staticG,WORK_SURFACE.widthX,Math.max(2,c.boardY),WORK_SURFACE.depthZ,WORK_SURFACE.x,c.boardY/2,WORK_SURFACE.z,0xe5eaf0);
 for(let slot of ['A','B','C']){let p=coords(slot);items[slot]=marker(objects,{...p,y:c.boardY},shape[slot])}
 const wall=6,bx=c.binX,bz=c.binZ,by=c.boardY;box(staticG,c.binW,Math.max(1,c.binFloor),c.binD,bx,by+c.binFloor/2,bz,0x577288);
 for(let sign of [-1,1]){box(staticG,c.binW,c.binH,wall,bx,by+c.binH/2,bz+sign*(c.binD-wall)/2,0x748d9e);box(staticG,wall,c.binH,c.binD,bx+sign*(c.binW-wall)/2,by+c.binH/2,bz,0x748d9e)}
 let p=cameraPosition({heightMm:c.camH,offsetXmm:c.camX,offsetZmm:c.camZ,fovDeg:c.fov,showFootprint:true});let lens=cameraLensPosition({heightMm:c.camH,offsetXmm:c.camX,offsetZmm:c.camZ,fovDeg:c.fov,showFootprint:true});rod(mount,[430,0,-165],[430,p.y+20,-165],5,0x677d8d);rod(mount,[430,p.y+20,-165],[p.x,p.y+20,p.z],5,0x677d8d);let cam=box(mount,40,20,30,p.x,p.y,p.z,0x243b50);cam.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),new THREE.Vector3(WORK_SURFACE.x-p.x,WORK_SURFACE.y-p.y,WORK_SURFACE.z-p.z).normalize());rod(mount,[p.x,p.y+20,p.z],[p.x,p.y,p.z],3,0x677d8d);rod(mount,[p.x,p.y,p.z],[lens.x,lens.y,lens.z],8,0x17354f);if(fp.length){line(mount,[...fp,fp[0]].map(a=>[a.x,c.boardY+1,a.z]),0x129d8c);for(let a of fp)line(mount,[[lens.x,lens.y,lens.z],[a.x,c.boardY,a.z]],0x65a8ab)}
 line(pathG,path.map(q=>[q.p.x,q.p.y,q.p.z]),0xc37e27);for(let q of path)cyl(pathG,3,3,q.p.x,q.p.y,q.p.z,q.ik.reachable?0x238c67:0xc63f37);drawArm(path[1]?.ik,c.grip);if(camMode)cameraView(true)}
 async function play(){
   if(!current?.ok)return false;
   redraw(current);
   const token=++animToken,{cfg:c,path,slot,ik,gripWidth}=current;
   const wait=ms=>new Promise(r=>setTimeout(r,ms));
   let carrying=false;
   for(let i=0;i<path.length;i++){
     const from=path[Math.max(0,i-1)].p,to=path[i].p;
     for(let j=0;j<=30;j++){
       if(token!==animToken)return false;
       const t=j/30,p={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:from.z+(to.z-from.z)*t};
       const q=ik(p);
       if(!q.reachable){redraw(current);return false}
       drawArm(q,carrying?gripWidth:c.grip);
       await wait(20);
     }
     if(token!==animToken)return false;
     if(i===1||i===4){
       // Attach preserves the world pose. The gripper itself survives arm redraws.
       if(i===4){objects.attach(items[slot]);carrying=false}
       for(let j=1;j<=12;j++){
         if(token!==animToken)return false;
         const t=i===1?j/12:1-j/12;
         drawArm(path[i].ik,c.grip+(gripWidth-c.grip)*t);
         await wait(20);
       }
       if(token!==animToken)return false;
       if(i===1){grip.attach(items[slot]);carrying=true}
     }
   }
   return token===animToken;
 }
 new ResizeObserver(resize).observe(host);resize();renderer.setAnimationLoop(()=>{if(!camMode)controls.update();if(camMode){let w=host.clientWidth,h=host.clientHeight,ww=Math.min(w,h*16/9),hh=ww*9/16;renderer.setScissorTest(false);renderer.clear();renderer.setViewport((w-ww)/2,(h-hh)/2,ww,hh);renderer.setScissor((w-ww)/2,(h-hh)/2,ww,hh);renderer.setScissorTest(true);renderer.render(scene,camera);renderer.setScissorTest(false)}else{renderer.setViewport(0,0,host.clientWidth,host.clientHeight);renderer.render(scene,camera)}});return {redraw,play,cameraView,stop:()=>{animToken++;if(current)redraw(current)}}}
