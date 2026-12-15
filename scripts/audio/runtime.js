import {ID,setting,isObserver} from "../settings.js";
import {inspectAudio,validAudioReport,reportedAudio,audioLabels,audioWarning,attemptInitialPointer,audioAttemptLabel} from "./policy.js";
const channel="module."+ID;
let timer=null,requestId=null,sample=null,started=0,observerId=null,lastState="disabled",lastWarning=null,attempted=false,lastAttemptLabel="";
const configured=()=>game.ready&&setting("observerAudioMonitor")&&setting("observerMode")==="broadcast"&&!!setting("observerId");
const gmActive=()=>configured()&&!!game.user?.isGM;
export function observerAudioState(){
 if(!gmActive())return "disabled";
 return reportedAudio({active:true,observerOnline:!!game.users.get(setting("observerId"))?.active,
  sample:observerId===setting("observerId")?sample:null,now:performance.now(),started});
}
export function renderAudioStatus(node){
 if(!node)return;
 const state=observerAudioState(),warning=audioWarning(state);
 node.hidden=state==="disabled";
 const detail=state==="locked"?audioAttemptLabel(sample?.attempt):"";
 node.textContent=audioLabels[state]+(detail?" ("+detail+")":"");
 node.style.color=warning?"#ffd18a":"";
 node.style.fontWeight=warning?"bold":"";
 node.title="Foundry observer audio readiness only. Verify the OBS mixer and output separately.";
}
function announce(){
 const state=observerAudioState(),warning=audioWarning(state);
 if(warning&&warning!==lastWarning)ui.notifications.warn("Stream Director: "+warning);
 lastWarning=warning;
 const detail=state==="locked"?audioAttemptLabel(sample?.attempt):"";
 if(state!==lastState||detail!==lastAttemptLabel){lastState=state;lastAttemptLabel=detail;Hooks.callAll("ggsdObserverAudioChanged",state);}
}
function poll(){
 if(!gmActive())return;
 announce();
 if(!game.users.get(observerId)?.active){sample=null;requestId=null;return;}
 requestId=foundry.utils.randomID();
 game.socket.emit(channel,{kind:"observer-audio-request",observerId,gmId:game.user.id,requestId});
}
function sync(){
 if(!gmActive()){
  if(timer!==null)clearInterval(timer);
  timer=null;requestId=null;sample=null;observerId=null;announce();return;
 }
 const id=setting("observerId");
 if(timer!==null&&id===observerId)return;
 if(timer!==null)clearInterval(timer);
 observerId=id;sample=null;requestId=null;started=performance.now();
 timer=setInterval(poll,3000);poll();
}
function attemptUnlock(){
 // Best effort only; do not modify Foundry's private state or bypass browser policy.
 const result=attemptInitialPointer({enabled:setting("observerAudioAutoUnlock"),
  embedded:!!window.obsstudio,locked:game.audio?.locked,attempted,
  target:document,PointerEventClass:window.PointerEvent});
 if(result==="attempted"||result==="error")attempted=result;
 return result;
}
export function registerObserverAudio(){
 Hooks.once("ready",()=>{
  game.socket.on(channel,msg=>{
   if(!msg||typeof msg!=="object")return;
   if(msg.kind==="observer-audio-request"&&configured()&&isObserver()&&msg.observerId===game.user.id&&game.users.get(msg.gmId)?.isGM&&typeof msg.requestId==="string"&&msg.requestId.length<=64){
    try{
     const attempt=attemptUnlock();
     const state=inspectAudio(game.audio);
     game.socket.emit(channel,{kind:"observer-audio-report",observerId:game.user.id,gmId:msg.gmId,requestId:msg.requestId,state,attempt});
    }catch{
     game.socket.emit(channel,{kind:"observer-audio-report",observerId:game.user.id,gmId:msg.gmId,requestId:msg.requestId,state:"unknown"});
    }
   }
   if(msg.kind==="observer-audio-report"&&gmActive()&&validAudioReport(msg,{observerId:setting("observerId"),gmId:game.user.id,requestId})){
    requestId=null;sample={state:msg.state,attempt:msg.attempt,received:performance.now()};announce();
   }
  });
  Hooks.on("updateSetting",doc=>{
   if([ID+".observerId",ID+".observerMode",ID+".observerAudioMonitor",ID+".observerAudioAutoUnlock"].includes(doc?.key)){
    attempted=false;sync();
   }
  });
  Hooks.on("userConnected",user=>{
   if(!gmActive()||(user?.id??user)!==observerId)return;
   sample=null;requestId=null;started=performance.now();poll();
  });
  sync();
 });
}
