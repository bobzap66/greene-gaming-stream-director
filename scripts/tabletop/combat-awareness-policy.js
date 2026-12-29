// Read-only observer policy. Never substitute a hidden combatant's identity.
export function combatAwareness({encounter,sceneId,lookup,user,skipDefeated=false,canReadName=()=>false,conditionsFor=null}){
 if(!encounter?.started||!encounter.isActive||!sceneId||!user||user.isGM)return null;
 const scene=encounter.scene?.id??(typeof encounter.scene==="string"?encounter.scene:null)??encounter.sceneId;
 if(scene&&scene!==sceneId)return null;
 const turns=Array.from(encounter.turns??[]);
 const current=encounter.combatant;
 const index=current?turns.findIndex(c=>c.id===current.id):-1;
 if(index<0)return null;
 function view(c){
  if(!c||c.hidden||c.isHidden===true||c.visible!==true)return null;
  const combatantScene=c.sceneId??c.scene?.id??c.token?.parent?.id;
  if(combatantScene&&combatantScene!==sceneId)return null;
  const tokenId=c.tokenId??c.token?.id;
  if(tokenId){
   const t=lookup(tokenId);
   if(!t?.isVisible||t.document?.hidden!==false||t.document?.parent?.id!==sceneId)return null;
   // Respect conservative token name visibility, including system masking.
   if(!canReadName(t,c))return {name:"Creature",identified:false,token:t};
   return typeof c.name==="string"&&c.name.trim()?{name:c.name,identified:true,token:t}:null;
  }
  // Tokenless physical PCs are eligible only in an explicitly matching encounter.
  const a=c.actor;
  if(scene!==sceneId||!(a?.hasPlayerOwner||a?.type==="character")||!a.testUserPermission?.(user,"OBSERVER"))return null;
  return typeof c.name==="string"&&c.name.trim()?{name:c.name,identified:true,token:null}:null;
 }
 const views=turns.map(view),names=views.map(v=>v?.name??null);
 if(!names.some(Boolean))return null;
 let next=null;
 for(let step=1;step<=turns.length;step++){
  const i=(index+step)%turns.length;
  if(skipDefeated&&(turns[i].isDefeated||turns[i].defeated))continue;
  // Do not jump over a hidden next turn and mislabel a later combatant.
  next=names[i]??"Hidden Combatant";break;
 }
 const result={current:names[index]??"Hidden Combatant",next,round:Number.isInteger(encounter.round)&&encounter.round>0?encounter.round:null};
 // Only the identified current combatant can contribute condition data. Never read on-deck conditions.
 if(typeof conditionsFor==="function"){
  const v=views[index];result.conditions=v?.identified?conditionsFor(turns[index],v.token):[];
 }
 return result;
}
export function initiativeEdges(position){
 return ({top:["top"],bottom:["bottom"],mirrored:["bottom","top"],four:["bottom","top","left","right"]})[position]??["bottom"];
}
export function edgePlacement(edge){
 const placement={
  bottom:{left:"50%",top:"calc(100% - 12px)",angle:0,axis:"vw"},
  top:{left:"50%",top:"12px",angle:180,axis:"vw"},
  left:{left:"12px",top:"50%",angle:90,axis:"vh"},
  right:{left:"calc(100% - 12px)",top:"50%",angle:-90,axis:"vh"}
 };
 return placement[edge]??placement.bottom;
}
