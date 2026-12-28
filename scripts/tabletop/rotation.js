// Scene orientation is a GM-written quarter turn; no scene geometry or display
// calibration is edited. Only the designated tabletop client's PIXI stage rotates.
export const isTabletopRotation=value=>[0,90,180,270].includes(value);
export const tabletopRotation=value=>isTabletopRotation(value)?value:0;
export const tabletopCommandMatchesRotation=(command,rotation)=>command?.tabletopRotation===undefined||command.tabletopRotation===rotation;
export function turnTabletopRotation(value,delta){
 return [-90,90].includes(delta)?(tabletopRotation(value)+delta+360)%360:tabletopRotation(value);
}
export function orientedDimensions(width,height,rotation=0){
 if(![width,height].every(v=>Number.isFinite(v)&&v>0)||!isTabletopRotation(rotation))return null;
 return rotation===90||rotation===270?{width:height,height:width}:{width,height};
}
export function rotationFromRadians(radians){
 if(!Number.isFinite(radians))return null;
 const quarters=radians/(Math.PI/2),nearest=Math.round(quarters);
 if(Math.abs(quarters-nearest)>1e-6)return null;
 return ((nearest%4+4)%4)*90;
}
// The top edge of the physical TV in unrotated GM world coordinates.
export function tabletopTopArrow(rotation){return ({0:"↑",90:"←",180:"↓",270:"→"})[rotation]??"";}

// Own only rotation values written by this controller. Never clear another
// module's pre-existing angle or repeatedly fight another nonzero transform.
export function createTabletopRotationController(){
 let owned=null,last=null;
 function read(stage){
  // An unavailable rotation API still permits the ordinary, unrotated view.
  try{return stage&&typeof stage.rotation==="number"?rotationFromRadians(stage.rotation):0;}catch{return null;}
 }
 function release(){
  if(owned&&read(owned)===last){
   try{owned.rotation=0;}catch{/* destroyed or externally locked stage */}
  }
  owned=null;last=null;
 }
 function apply(stage,value){
  if(!isTabletopRotation(value)||!stage)return false;
  if(owned&&owned!==stage)release();
  const actual=read(stage);
  if(owned===stage&&actual!==last&&actual!==0){owned=null;last=null;return false;}
  if(owned!==stage&&actual!==0)return false;
  if(value===0){
   release();return read(stage)===0;
  }
  if(typeof stage.rotation!=="number"||actual===null)return false;
  try{
   if(actual!==value)stage.rotation=value*Math.PI/180;
   if(read(stage)!==value)return false;
   owned=stage;last=value;return true;
  }catch{return false;}
 }
 return {apply,release,read,ownsStage:()=>!!owned};
}
