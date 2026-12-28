import {ID,setting,isObserver} from "../settings.js";
import {maintenanceActive} from "../presentation/maintenance.js";
import {combatAwareness,initiativeEdges,edgePlacement} from "./combat-awareness-policy.js";
import {conditionReminders} from "./condition-reminders.js";

let panels=[],lastSignature=null,queued=false,frame=null;
const active=()=>game.ready&&isObserver()&&setting("enabled")&&setting("observerMode")==="tabletop"&&setting("tabletopInitiativeEnabled")&&!maintenanceActive();
function clear(){for(const p of panels)p.remove();panels=[];lastSignature=null;}
function canReadName(token){
 const doc=token.document;
 if(doc.playersCanSeeName===false)return false;
 if(token.actor?.hasPlayerOwner||token.actor?.testUserPermission?.(game.user,"OBSERVER"))return true;
 const modes=CONST.TOKEN_DISPLAY_MODES;
 return doc.playersCanSeeName===true||[modes.HOVER,modes.ALWAYS].includes(doc.displayName);
}
function conditionsFor(combatant,token){
 if(!setting("tabletopConditionReminders"))return [];
 const systemId=game.system?.id,visibility=setting("tabletopConditionVisibility");
 if(!["pf2e","sf2e"].includes(systemId)||visibility==="disabled")return [];
 let npcConditionsPublic=false;
 // Both supported systems share this metagame setting. Missing or unreadable means private.
 try{npcConditionsPublic=game.settings.get(systemId,"metagame_secretCondition")===false;}catch{}
 try{return conditionReminders({actor:token?token.actor:combatant.actor,user:game.user,systemId,
  mode:setting("tabletopConditionMode"),visibility,npcConditionsPublic,hasVisibleToken:!!token});}
 catch{return [];} // malformed condition data must not remove the initiative header
}
function conditionRow(conditions){
 const row=document.createElement("div");
 row.className="ggsd-tabletop-conditions";
 Object.assign(row.style,{display:"flex",flexWrap:"wrap",alignItems:"stretch",justifyContent:"center",gap:".25em",
  padding:".35em .5em",borderTop:"1px solid #59616a",fontSize:".72em",minWidth:0});
 for(const c of conditions){
  const chip=document.createElement("div"),accent=c.phase==="end"?"#f0ac83":c.phase==="start"?"#9bd5e4":"#d8c18c";
  chip.className="ggsd-tabletop-condition";if(c.phase)chip.dataset.phase=c.phase;
  Object.assign(chip.style,{display:"flex",alignItems:"center",gap:".35em",padding:".22em .4em",border:"1px solid "+(c.phase?accent:"#59616a"),
   borderRadius:"5px",background:"rgba(255,255,255,.045)",boxSizing:"border-box",minWidth:0,maxWidth:"100%"});
  if(c.icon){
   const icon=document.createElement("img");icon.src=c.icon;icon.alt="";Object.assign(icon.style,{width:"1.25em",height:"1.25em",objectFit:"contain",flex:"0 0 auto"});chip.append(icon);
  }
  const content=document.createElement("div");Object.assign(content.style,{minWidth:0,overflowWrap:"anywhere"});
  if(c.phase){
   const phase=document.createElement("span");phase.textContent=c.phase==="end"?"END · ":"START · ";
   Object.assign(phase.style,{fontSize:".8em",fontWeight:"800",color:accent});content.append(phase);
  }
  const label=document.createElement("span");label.textContent=c.label;label.style.fontWeight="700";content.append(label);
  if(c.detail){
   const detail=document.createElement("div");detail.textContent=c.detail;Object.assign(detail.style,{fontSize:".85em",color:"#e0d6bc",marginTop:".1em"});content.append(detail);
  }
  chip.append(content);row.append(chip);
 }
 return row;
}
function panel(data,edge,index,size,four){
 const root=document.createElement("aside"),{left,top,angle,axis}=edgePlacement(edge);
 root.className="ggsd-tabletop-initiative";root.dataset.edge=edge;
 if(index===0)root.setAttribute("role","status");else root.setAttribute("aria-hidden","true");
 Object.assign(root.style,{position:"fixed",left,top,transform:"translate(-50%, -50%) rotate("+angle+"deg) translateY(-50%)",zIndex:"60",pointerEvents:"none",boxSizing:"border-box",width:"max-content",maxWidth:four?(data.conditions?.length?"calc(100"+axis+" - min(30vmin, 18em) - 32px)":"calc(100"+axis+" - 5em - 32px)"):"calc(100"+axis+" - 24px)",display:"flex",flexDirection:"column",alignItems:"stretch",background:"rgba(18,25,34,.94)",border:"1px solid #bda66b",borderRadius:"8px",boxShadow:"0 3px 12px #0009",color:"#f3e7c9",fontFamily:"system-ui,sans-serif",fontSize:"min("+size+"px, 4vmin)",lineHeight:"1.2"});
 const header=document.createElement("div");Object.assign(header.style,{display:"flex",alignItems:"stretch",justifyContent:"center",minWidth:0});
 for(const [label,value] of [["Current turn",data.current??"—"],["On deck",data.next??"—"],["Round",data.round??"—"]]){
  const cell=document.createElement("div");Object.assign(cell.style,{padding:".35em .75em",minWidth:0,flex:label==="Round"?"0 0 auto":"0 1 auto",maxWidth:label==="Round"?"none":"38"+axis});
  if(header.childElementCount)cell.style.borderLeft="1px solid #59616a";
  const caption=document.createElement("div");caption.textContent=label;Object.assign(caption.style,{color:"#d8c18c",fontSize:".55em",fontWeight:"700",textTransform:"uppercase",letterSpacing:".07em",whiteSpace:"nowrap"});
  const title=document.createElement("div");title.textContent=String(value);Object.assign(title.style,{fontWeight:"700",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"});
  cell.append(caption,title);header.append(cell);
 }
 root.append(header);
 if(data.conditions?.length)root.append(conditionRow(data.conditions));
 document.body.append(root);return root;
}
function reconcile(){
 if(!active()||!canvas.ready){clear();return;}
 const data=combatAwareness({encounter:game.combat,sceneId:canvas.scene?.id,lookup:id=>canvas.tokens.get(id),user:game.user,canReadName,conditionsFor,skipDefeated:game.settings.get("core","combatTrackerConfig")?.skipDefeated===true});
 if(!data){clear();return;}
 const position=setting("tabletopInitiativePosition"),size=Math.min(48,Math.max(14,Number(setting("tabletopInitiativeSize"))||28));
 const sig=JSON.stringify([data,position,size,canvas.scene?.id]);
 if(sig===lastSignature)return;
 clear();lastSignature=sig;
 initiativeEdges(position).forEach((edge,index)=>panels.push(panel(data,edge,index,size,position==="four")));
}
function schedule(){
 if(!game.ready||(!active()&&!panels.length)||queued)return;
 queued=true;frame=requestAnimationFrame(()=>{queued=false;frame=null;try{reconcile();}catch(e){clear();console.warn(ID,"Tabletop initiative update failed",e);}});
}
function teardown(){if(frame!==null)cancelAnimationFrame(frame);frame=null;queued=false;clear();}
export function registerTabletopCombatAwareness(){
 Hooks.once("ready",schedule);
 for(const event of ["canvasReady","updateCombat","createCombat","deleteCombat","createCombatant","updateCombatant","deleteCombatant","combatTurnChange","updateToken","createToken","deleteToken","sightRefresh","updateActor","createItem","updateItem","deleteItem","createActiveEffect","updateActiveEffect","deleteActiveEffect","updateSetting","ggsdMaintenanceChanged","updateUser"])Hooks.on(event,schedule);
 Hooks.on("canvasTearDown",teardown);
}
