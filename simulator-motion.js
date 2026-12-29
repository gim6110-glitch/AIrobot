import { binItemOffset,SLOT_CENTERS,BIN_CENTER,ITEM_ORIGIN_BELOW_TIP_MM } from "./camera-layout.js";
/**
 * Visual-only 2D arm waypoints.
 * Does NOT calculate actual Mk2 inverse kinematics or collision clearance.
 */
export const ICON_SCALE=0.68;
export const TIP_OFFSET=26;
export function binPoint2D(binIndex){
  // Keep room for the opened SVG fingers on either side of each disc.
  return {x:681+binItemOffset(binIndex).x*1.44,y:190};
}
const firstBin=binPoint2D(0);
export const SIM_WAYPOINTS = Object.freeze({
 HOME:{x:300,y:183},
 HOVER_A:{x:303,y:247}, PICK_A:{x:303,y:314},
 HOVER_B:{x:456,y:247}, PICK_B:{x:456,y:314},
 HOVER_C:{x:610,y:247}, PICK_C:{x:610,y:314},
 HOVER_BIN:{x:firstBin.x,y:97}, PLACE_BIN:{x:firstBin.x,y:firstBin.y-TIP_OFFSET}
});
/**
 * Tabletop 3D demonstration positions in millimetres relative to the base.
 * These are visual layout coordinates, NOT calibrated real pick poses.
 */
const pickY=9+ITEM_ORIGIN_BELOW_TIP_MM;
const binY=12+ITEM_ORIGIN_BELOW_TIP_MM;
const slotPoint=(slot,height)=>({x:SLOT_CENTERS[slot].x,y:height,z:SLOT_CENTERS[slot].z});
export const WORLD_WAYPOINTS=Object.freeze({
  HOME:{x:195,y:204,z:0},
  HOVER_A:slotPoint("A",122),PICK_A:slotPoint("A",pickY),
  HOVER_B:slotPoint("B",122),PICK_B:slotPoint("B",pickY),
  HOVER_C:slotPoint("C",122),PICK_C:slotPoint("C",pickY),
  HOVER_BIN:{x:BIN_CENTER.x,y:135,z:BIN_CENTER.z},
  PLACE_BIN:{x:BIN_CENTER.x,y:binY,z:BIN_CENTER.z}
});
export function worldTargetForStep(label,{binIndex=0}={}){
  const key=String(label||"").split(" ")[0];
  const v=WORLD_WAYPOINTS[key];
  if(!v)throw new Error("알 수 없는 3D 시뮬레이션 위치: "+key);
  if(key==="HOVER_BIN"||key==="PLACE_BIN"){
    const offset=binItemOffset(binIndex);
    return {x:v.x+offset.x,y:v.y+offset.y,z:v.z+offset.z};
  }
  return {...v};
}
export function lerpWorld(a,b,t){
  if(!a||!b||![a.x,a.y,a.z,b.x,b.y,b.z,t].every(Number.isFinite))
    throw new Error("3D 시뮬레이터 이동 좌표가 잘못되었습니다.");
  const f=Math.min(1,Math.max(0,t));
  return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f};
}

export const needsPhysicalVerification = mode => mode !== "sim";

export function targetForStep(label,{binIndex=0}={}) {
  const key=String(label||"").split(" ")[0];
  const point=SIM_WAYPOINTS[key];
  if (!point) throw new Error("알 수 없는 시뮬레이션 위치입니다: "+key);
  if(key==="HOVER_BIN"||key==="PLACE_BIN")return {...point,x:binPoint2D(binIndex).x};
  return {...point};
}

export function visualArmGeometry(tip) {
  if(!tip || !Number.isFinite(tip.x) || !Number.isFinite(tip.y)){
    throw new Error("유효하지 않은 시뮬레이터 목표 위치입니다.");
  }
  const shoulder={x:145,y:241};
  // Deliberately illustrative elbow bend: link lengths are not to scale.
  const joint={
    x: shoulder.x+(tip.x-shoulder.x)*0.49,
    y: Math.max(65, Math.min(155, Math.min(shoulder.y,tip.y)-105))
  };
  return {shoulder,joint,tip:{x:tip.x,y:tip.y}};
}

export function manualVisualTip(angles) {
  if(!Array.isArray(angles)||angles.length!==4||angles.some(a=>!Number.isFinite(a))){
    throw new Error("수동 조작 각도 형식이 올바르지 않습니다.");
  }
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  return {
    x:clamp(365+(angles[0]-90)*3.0+(angles[2]-90)*.7,210,720),
    y:clamp(211+(angles[1]-90)*1.65,126,333)
  };
}
