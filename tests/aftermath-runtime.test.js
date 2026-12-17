import test from "node:test";
import assert from "node:assert/strict";
import {registerPresentation} from "../scripts/presentation/runtime.js";
import {registerMaintenance} from "../scripts/presentation/maintenance.js";

test("automatic aftermath close respects observer assignment, mode switches and maintenance",async()=>{
 const callbacks=new Map();
 const settings={observerId:"obs",observerMode:"broadcast",presentationEnabled:true,presentationDismissAftermath:true,tabletopPresentationEnabled:true,tabletopPresentationDismissAftermath:false};
 let binding,closes=0,moduleActive=true;
 globalThis.game={ready:true,user:{id:"obs",isGM:false},system:{id:"pf2e"},modules:{get:()=>({active:moduleActive})},settings:{get:(_id,key)=>settings[key]},keybindings:{register:(_id,_key,value)=>binding=value}};
 globalThis.Hooks={on:(name,fn)=>{if(!callbacks.has(name))callbacks.set(name,[]);callbacks.get(name).push(fn);},once(){},callAll(){}};
 globalThis.ui={notifications:{info(){}}};
 // Render callbacks should close immediately; the separately tested registry policy handles delayed tabs.
 globalThis.requestAnimationFrame=()=>{};
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 registerPresentation();registerMaintenance();
 const create=()=>({actor:{type:"party"},element:{matches:()=>false,isConnected:true},_tabs:[{active:"aftermath"}],close(){closes++;}});
 const render=async(app=create())=>{for(const fn of callbacks.get("renderPartySheetPF2e"))fn(app);await flush();};
 await render();assert.equal(closes,1);
 game.user={id:"gm",isGM:true};await render();assert.equal(closes,1);
 game.user={id:"player",isGM:false};await render();assert.equal(closes,1);
 game.user={id:"obs",isGM:false};settings.observerMode="tabletop";await render();assert.equal(closes,1);
 settings.tabletopPresentationDismissAftermath=true;await render();assert.equal(closes,2);
 assert.equal(binding.onDown(),true);await render();assert.equal(closes,2);
 assert.equal(binding.onDown(),true);await render();assert.equal(closes,3);
 moduleActive=false;await render();assert.equal(closes,3);
 moduleActive=true;game.system.id="sf2e";await render();assert.equal(closes,3);
 game.system.id="pf2e";const changing=create();
 for(const fn of callbacks.get("renderPartySheetPF2e"))fn(changing);
 changing._tabs[0].active="overview";await flush();assert.equal(closes,3);
});
