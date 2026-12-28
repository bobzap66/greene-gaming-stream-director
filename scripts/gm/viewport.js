import {ID,setting,isObserver} from "../settings.js";
import {snapDelta,viewportBounds,viewportSnapshotDecision} from "../tabletop/display-policy.js";
import {appliedTabletopCommand,appliedTabletopRotation} from "../tabletop/runtime.js";
import {tabletopDisplayMode} from "../tabletop/policy.js";
import {tabletopRotation,tabletopTopArrow} from "../tabletop/rotation.js";
const channel="module."+ID;
let overlay=null,handle=null,view=null,drag=null,pending=null,enabled=false,sendMove=null,requestId=null,lastRequest=-Infinity,requestTimer=null,retryTimer=null,deadline=null,lastSent=-Infinity;
const tabletop=()=>game.ready&&setting("enabled")&&setting("observerMode")==="tabletop";
const gm=()=>tabletop()&&game.user?.isGM;
const observer=()=>tabletop()&&isObserver();
const fit=()=>tabletopDisplayMode(canvas.scene?.getFlag(ID,"tabletopDisplayMode"))==="fit";
const requestedRotation=()=>tabletopRotation(canvas.scene?.getFlag(ID,"tabletopRotation"));
function snapshot(){
 if(!observer()||!canvas.ready)return null;
 const p=canvas.stage.pivot,scale=canvas.stage.scale.x,b=(canvas.app.canvas??canvas.app.view)?.getBoundingClientRect();
 const rotation=appliedTabletopRotation(canvas.scene.id);
 if(!b||rotation===null||rotation!==requestedRotation())return {sceneId:canvas.scene.id,userId:game.user.id,rotation:null,unavailable:true};
 const result={sceneId:canvas.scene.id,userId:game.user.id,x:p.x,y:p.y,scale,width:b.width,height:b.height,rotation,appliedAt:appliedTabletopCommand(canvas.scene.id)};
 return viewportBounds(result)?result:null;
}
function respond(id){
 const state=snapshot();
 if(state)game.socket.emit(channel,{kind:"tabletop-view",requestId:id,state});
}
function request(){
 if(!enabled||!gm()||!canvas.ready||drag||requestTimer!==null)return;
 const send=()=>{requestTimer=null;if(!enabled||!gm()||!canvas.ready||drag)return;requestId=foundry.utils.randomID();lastSent=performance.now();game.socket.emit(channel,{kind:"tabletop-request",requestId,observerId:setting("observerId")});};
 const delay=Math.max(0,150-(performance.now()-lastSent));
 if(delay>0)requestTimer=setTimeout(send,delay);else send();
}
function clearPending(){
 pending=null;clearInterval(retryTimer);retryTimer=null;clearTimeout(deadline);deadline=null;
}
function reset(){
 drag=null;clearPending();clearTimeout(requestTimer);requestTimer=null;requestId=null;view=null;overlay?.remove();overlay=handle=null;
}
function draw(){
 if(!enabled||!gm()||!canvas.ready||!game.users.get(setting("observerId"))?.active||view?.sceneId!==canvas.scene.id||view.userId!==setting("observerId")||(view.rotation??0)!==requestedRotation()){reset();return;}
 const bounds=viewportBounds(drag?{...view,...drag.end}:pending?{...view,...pending.end}:view);
 if(!bounds){reset();return;}
 const a=canvas.clientCoordinatesFromCanvas({x:bounds.x,y:bounds.y}),b=canvas.clientCoordinatesFromCanvas({x:bounds.x+bounds.w,y:bounds.y+bounds.h});
 if(![a.x,a.y,b.x,b.y].every(Number.isFinite))return;
 if(!overlay){
  overlay=document.createElement("div");Object.assign(overlay.style,{position:"fixed",zIndex:"45",pointerEvents:"none",border:"2px dashed #63d9df",boxSizing:"border-box",background:"#63d9df0b"});
  handle=document.createElement("button");handle.type="button";Object.assign(handle.style,{position:"absolute",top:"0",left:"50%",transform:"translateX(-50%)",pointerEvents:"auto",whiteSpace:"nowrap",background:"#15343c",color:"#c5ffff",border:"1px solid #63d9df",width:"auto"});
  overlay.append(handle);document.body.append(overlay);
  handle.addEventListener("pointerdown",startDrag);
 }
 handle.textContent=pending?"Waiting for tabletop…":"Tabletop display"+(fit()?" · Fit Scene":"")+" · "+(view.rotation??0)+"° · TV top "+tabletopTopArrow(view.rotation??0);
 handle.style.cursor=pending||fit()?"default":"move";
 overlay.style.borderColor=pending?"#e2b96b":"#63d9df";
 Object.assign(overlay.style,{left:a.x+"px",top:a.y+"px",width:Math.max(0,b.x-a.x)+"px",height:Math.max(0,b.y-a.y)+"px"});
}
function awaitMove(end,sceneId,userId){
 const expected={end,sceneId,userId,rotation:requestedRotation(),issuedAt:null};pending=expected;draw();
 const fail=message=>{if(pending!==expected)return;clearPending();ui.notifications.warn(message);draw();request();};
 deadline=setTimeout(()=>fail("Tabletop movement not confirmed. Check the observer before moving miniatures."),6000);
 Promise.resolve().then(()=>pending===expected&&requestedRotation()===expected.rotation?sendMove(end,expected.rotation):null).then(command=>{
  if(pending!==expected)return;
  if(!command||!Number.isFinite(command.issuedAt)||command.sceneId!==sceneId||command.observerId!==userId){fail("Tabletop movement was not sent.");return;}
  expected.issuedAt=command.issuedAt;request();retryTimer=setInterval(request,350);
 }).catch(e=>fail("Tabletop movement failed: "+e.message));
}
function startDrag(e){
 if(e.button!==0||!gm()||!view||drag||pending||fit()||(view.rotation??0)!==requestedRotation())return;
 e.preventDefault();e.stopPropagation();
 const initial={x:view.x,y:view.y},start=canvas.canvasCoordinatesFromClient({x:e.clientX,y:e.clientY});
 const target=handle,sceneId=canvas.scene.id,userId=view.userId,rotation=view.rotation??0;
 const own={end:initial};drag=own;
 target.setPointerCapture(e.pointerId);
 const move=ev=>{
  if(drag!==own||ev.pointerId!==e.pointerId)return;
  const p=canvas.canvasCoordinatesFromClient({x:ev.clientX,y:ev.clientY});
  own.end={x:initial.x+p.x-start.x,y:initial.y+p.y-start.y};draw();
 };
 const finish=ev=>{
  if(ev.pointerId!==e.pointerId)return;
  const valid=drag===own;
  if(valid&&ev.type==="pointerup")move(ev);
  let end=valid?own.end:null;
  if(valid)drag=null;
  target.removeEventListener("pointermove",move);target.removeEventListener("pointerup",finish);target.removeEventListener("pointercancel",finish);target.removeEventListener("lostpointercapture",finish);
  if(ev.type==="pointerup"&&end&&gm()&&canvas.scene?.id===sceneId&&setting("observerId")===userId&&!fit()&&requestedRotation()===rotation){
   if(setting("tabletopSnapMovement")&&canvas.scene.grid.type===1&&tabletopDisplayMode(canvas.scene.getFlag(ID,"tabletopDisplayMode"))==="physical")end=snapDelta(initial,end,canvas.grid.size)??end;
   if(end.x!==initial.x||end.y!==initial.y){awaitMove(end,sceneId,userId);return;}
  }
  draw();request();
 };
 target.addEventListener("pointermove",move);target.addEventListener("pointerup",finish);target.addEventListener("pointercancel",finish);target.addEventListener("lostpointercapture",finish);
}
export function toggleViewport(){
 if(!gm())return false;
 enabled=!enabled;reset();
 if(enabled){request();ui.notifications.info("Tabletop viewport enabled; waiting for the observer's view.");}
 return true;
}
export function registerViewport(move){
 sendMove=move;
 game.keybindings.register(ID,"tabletop-viewport",{name:"Toggle tabletop observer viewport",editable:[{key:"KeyV",modifiers:["Alt","Shift"]}],restricted:true,onDown:toggleViewport});
 Hooks.once("ready",()=>{
  game.socket.on(channel,msg=>{
   if(!msg||typeof msg!=="object")return;
   if(msg.kind==="tabletop-request"&&observer()&&msg.observerId===game.user.id&&typeof msg.requestId==="string"&&msg.requestId.length<=64){
    const now=performance.now();if(now-lastRequest<100)return;lastRequest=now;respond(msg.requestId);
   }
   if(msg.kind==="tabletop-view"&&gm()&&enabled){
    const decision=viewportSnapshotDecision(msg.state,{sceneId:canvas.scene?.id,userId:setting("observerId"),requestId,replyId:msg.requestId,dragging:!!drag,pending,expectedRotation:requestedRotation()});
    if(decision==="unavailable"){const interrupted=!!(drag||pending);reset();if(interrupted)ui.notifications.warn("Tabletop rotation not confirmed; viewport movement canceled.");}
    else if(decision==="accept"||decision==="settle"){clearPending();view=msg.state;draw();}
   }
   if(msg.kind==="tabletop-changed"&&gm()&&enabled&&msg.userId===setting("observerId")&&msg.sceneId===canvas.scene?.id)request();
  });
  if(game.user?.isGM){
   Hooks.on("canvasPan",()=>{if(view)draw();});
   Hooks.on("canvasReady",()=>{reset();request();});
   Hooks.on("canvasTearDown",reset);
   Hooks.on("updateSetting",doc=>{if(doc.key===ID+".observerId"||doc.key===ID+".observerMode"||doc.key===ID+".enabled"){reset();request();}});
   Hooks.on("updateScene",(scene,change)=>{if(scene.id===canvas.scene?.id&&["tabletopDisplayMode","tabletopRotation"].some(key=>foundry.utils.hasProperty(change,"flags."+ID+"."+key)||Object.hasOwn(change,"flags."+ID+"."+key))){reset();request();}});
   Hooks.on("userConnected",()=>{if(view)draw();request();});
   window.addEventListener("resize",()=>{if(view)draw();});
  }
  Hooks.on("ggsdTabletopViewChanged",()=>{
   if(observer()&&canvas.ready)game.socket.emit(channel,{kind:"tabletop-changed",userId:game.user.id,sceneId:canvas.scene.id});
  });
 });
}

