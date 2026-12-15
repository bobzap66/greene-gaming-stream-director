const channels=["music","environment","interface"];
const states=new Set(["running","suspended","interrupted","closed"]);
export const AUDIO_TTL=9000;
export function inspectAudio(audio){
 if(!audio)return "unknown";
 if(audio.locked===true)return "locked";
 if(audio.globalMute===true)return "muted";
 if(audio.locked!==false)return "unknown";
 const values=channels.map(name=>audio[name]?.state);
 if(values.some(state=>states.has(state)&&state!=="running"))return "suspended";
 return values.every(state=>state==="running")?"ready":"unknown";
}
export function validAudioReport(msg,{observerId,gmId,requestId}){
 return !!requestId&&msg?.observerId===observerId&&msg.gmId===gmId&&msg.requestId===requestId&&["unknown","locked","muted","suspended","ready"].includes(msg.state);
}
export function reportedAudio({active,observerOnline,sample,now,started}){
 if(!active)return "disabled";
 if(!observerOnline)return "offline";
 if(sample&&now-sample.received<AUDIO_TTL)return sample.state;
 return now-started<AUDIO_TTL?"checking":"unverified";
}
export const audioLabels=Object.freeze({
 disabled:"Audio monitoring off",checking:"Checking observer audio…",ready:"Foundry audio ready (OBS output unverified)",
 locked:"Observer audio locked — interact with the OBS browser",
 muted:"Observer audio globally muted",
 suspended:"Observer audio context not running — check the OBS browser",
 unknown:"Observer audio state unavailable",
 unverified:"No recent observer audio report — check OBS browser",
 offline:"Broadcast observer offline"
});
export function audioWarning(state){
 return !["disabled","checking","ready"].includes(state)?audioLabels[state]??audioLabels.unknown:null;
}

// Foundry v14 listens for pointerdown (among other discrete gestures), not mousemove.
// Use one non-bubbling document event: do not target the canvas or simulate a click sequence.
export function attemptInitialPointer({enabled,embedded,locked,attempted,target,PointerEventClass}){
 if(!enabled)return "off";
 if(!embedded)return "not-obs";
 if(locked!==true)return "not-needed";
 if(attempted)return attempted;
 try{
  target.dispatchEvent(new PointerEventClass("pointerdown",{bubbles:false,cancelable:false,pointerType:"mouse",button:0,buttons:1,isPrimary:true}));
  return "attempted";
 }catch{return "error";}
}
const attemptLabels=Object.freeze({"off":"", "not-obs":"OBS browser not detected", "not-needed":"", "attempted":"Auto-unlock attempted", "error":"Auto-unlock event failed"});
export function audioAttemptLabel(value){return typeof value==="string"&&Object.hasOwn(attemptLabels,value)?attemptLabels[value]:"";}
