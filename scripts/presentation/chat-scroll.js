import {ID,isObserver,setting} from "../settings.js";
import {maintenanceActive} from "./maintenance.js";

// Foundry v14 exposes both isAtBottom and scrollBottom; do not modify the
// message list, permissions, or normal chat behavior on any other client.
export function registerObserverChatScroll(){
 const enabled=()=>game.ready&&isObserver()&&setting("observerChatAutoScroll")&&!maintenanceActive();
 let heartbeat=null,queued=false;
 const pending=new Set();
 function pin(){
  if(!enabled())return;
  for(const chat of new Set([ui.chat,ui.chat?.popout])){
   if(!chat?.rendered||chat.minimized||pending.has(chat)||typeof chat.scrollBottom!=="function")continue;
   // Do not scroll a hidden sidebar or a hidden tabletop chat.
   const el=chat.element;
   if(!el?.isConnected||!el.getClientRects().length||!el.clientHeight)continue;
   try{
    if(chat.isAtBottom!==false)continue;
    pending.add(chat);
    // Avoid waiting on images: later height changes are caught by the watchdog.
    Promise.resolve(chat.scrollBottom({popout:false,waitImages:false,scrollOptions:{behavior:"instant",block:"end"}}))
     .catch(e=>console.warn(ID,"Observer chat scroll failed",e)).finally(()=>pending.delete(chat));
   }catch(e){pending.delete(chat);console.warn(ID,"Observer chat scroll failed",e);}
  }
 }
 function schedule(){
  if(!enabled()||queued)return;
  queued=true;
  requestAnimationFrame(()=>{queued=false;pin();});
 }
 function sync(){
  if(enabled()){
   if(heartbeat===null)heartbeat=setInterval(pin,500);
   schedule();
  }else if(heartbeat!==null){clearInterval(heartbeat);heartbeat=null;}
 }
 for(const event of ["renderChatLog","renderChatMessageHTML","createChatMessage","updateChatMessage","deleteChatMessage","renderSidebarTab","canvasReady"])Hooks.on(event,schedule);
 Hooks.once("ready",sync);
 Hooks.on("updateSetting",sync);
 Hooks.on("ggsdMaintenanceChanged",sync);
 window.addEventListener("resize",schedule);
}
