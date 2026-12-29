import test from "node:test";
import assert from "node:assert/strict";
import {registerProduction} from "../scripts/production/runtime.js";
import {ID} from "../scripts/settings.js";

const settled=()=>new Promise(resolve=>setImmediate(resolve));
const baseStatus=()=>({enabled:true,connected:true,active:true,scene:"Gameplay",mappings:{gameplay:"Gameplay",break:"Break",ending:"Ending"}});
class Element{
 constructor(tag){this.tag=tag;this.style={};this.children=[];this.listeners={};}
 append(...children){this.children.push(...children);}
 addEventListener(event,fn){this.listeners[event]=fn;}
 showModal(){}
 close(){this.listeners.close();}
 remove(){}
}
test("10-minute production shortcut uses the guarded break transition without prompts",async()=>{
 const bindings=new Map(),prefs={obsProductionEnabled:true,obsBreakEnabled:true};
 const mod={},calls=[],confirms=[],dialogs=[];
 let status=baseStatus(),finishTransition=null,detach=()=>{};
 const transport={request:async packet=>{
  if(!packet)return status;
  calls.push(packet);
  if(finishTransition)await new Promise(resolve=>{finishTransition=resolve;});
  status={...status,scene:status.mappings[packet.role]};
  return status;
 }};
 globalThis.game={ready:true,user:{isGM:true},modules:new Map([[ID,mod]]),settings:{register(){},get:(_namespace,key)=>prefs[key]},keybindings:{register:(_namespace,key,binding)=>bindings.set(key,binding)}};
 globalThis.Hooks={once(){},on(){}};
 globalThis.document={createElement:tag=>new Element(tag),body:{append:dialog=>dialogs.push(dialog)}};
 globalThis.confirm=message=>{confirms.push(message);return true;};
 globalThis.ui={notifications:{warn:message=>assert.fail(message)}};
 const attach=async next=>{detach();status=next;detach=mod.api.obsProduction.attach(transport);await settled();};
 try{
  registerProduction();
  const quick=bindings.get("obs-break-10");
  assert.equal(quick.restricted,true);
  assert.deepEqual(quick.editable,[],"no default key conflict");
  assert.equal(quick.onDown(),false,"not connected yet");
  await attach(baseStatus());
  finishTransition=true;
  assert.equal(quick.onDown(),true);
  assert.deepEqual(calls,[{role:"break",expectedScene:"Gameplay",breakMinutes:10}]);
  assert.equal(quick.onDown(),false,"no duplicate request while busy");
  assert.equal(typeof finishTransition,"function");
  finishTransition();finishTransition=null;
  await settled();
  assert.equal(quick.onDown(),false,"no timer reset when already on break");
  assert.equal(calls.length,1);
  assert.equal(dialogs.length,0);
  assert.equal(confirms.length,0);
  assert.equal(bindings.get("obs-gameplay").onDown(),true);
  await settled();
  assert.match(confirms.at(-1),/microphones are safe/);
  assert.equal(calls.at(-1).role,"gameplay");
  // The existing normal Break shortcut still opens the duration picker.
  assert.equal(bindings.get("obs-break").onDown(),true);
  assert.equal(dialogs.length,1);
  assert.equal(quick.onDown(),false,"does not bypass an open dialog");
  const [,select,,start]=dialogs[0].children;
  select.value="15";start.onclick();
  await settled();
  assert.deepEqual(calls.at(-1),{role:"break",expectedScene:"Gameplay",breakMinutes:15});
  assert.equal(bindings.get("obs-ending").onDown(),true);
  await settled();
  assert.match(confirms.at(-1),/Switch OBS to Ending/);
  const count=calls.length;
  for(const next of [
   {...baseStatus(),connected:false},
   {...baseStatus(),enabled:false},
   {...baseStatus(),active:false},
   {...baseStatus(),scene:null},
   {...baseStatus(),mappings:{gameplay:"Gameplay"}}
  ]){
   await attach(next);
   assert.equal(quick.onDown(),false);
  }
  await attach(baseStatus());
  prefs.obsBreakEnabled=false;
  assert.equal(quick.onDown(),false);
  prefs.obsBreakEnabled=true;prefs.obsProductionEnabled=false;
  assert.equal(quick.onDown(),false);
  prefs.obsProductionEnabled=true;game.user.isGM=false;
  assert.equal(quick.onDown(),false);
  game.user.isGM=true;
  const clock=Date.now;
  try{Date.now=()=>clock()+9000;assert.equal(quick.onDown(),false,"stale state cannot switch OBS");}finally{Date.now=clock;}
  detach();assert.equal(quick.onDown(),false,"detached bridge cannot switch OBS");
  assert.equal(calls.length,count);
 }finally{detach();for(const key of ["game","Hooks","document","confirm","ui"])delete globalThis[key];}
});
