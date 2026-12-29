import test from "node:test";
import assert from "node:assert/strict";
import {registerTabletopCombatAwareness} from "../scripts/tabletop/combat-awareness.js";
import {ID} from "../scripts/settings.js";

class Element {
 constructor(tag){this.tag=tag;this.style={};this.dataset={};this.children=[];this.attributes={};this.textContent="";}
 append(...children){for(const child of children){child.parent=this;this.children.push(child);}}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);}
 setAttribute(k,v){this.attributes[k]=v;}
 get childElementCount(){return this.children.length;}
 get text(){return this.textContent+this.children.map(c=>c.text).join(" ");}
}
test("observer runtime updates current-only condition rows, repeats four orientations, and clears safely",()=>{
 const body=new Element("body"),events=new Map(),callbacks=new Map();let seq=0;
 globalThis.document={body,createElement:tag=>new Element(tag)};
 globalThis.Hooks={on:(key,fn)=>events.set(key,fn),once:(key,fn)=>events.set(key,fn)};
 globalThis.requestAnimationFrame=fn=>{callbacks.set(++seq,fn);return seq;};
 globalThis.cancelAnimationFrame=id=>callbacks.delete(id);
 globalThis.CONST={TOKEN_DISPLAY_MODES:{HOVER:1,ALWAYS:2}};
 const fire=key=>{assert.ok(events.has(key),key);events.get(key)();for(const [id,fn] of [...callbacks]){callbacks.delete(id);fn();}};
 const makeCondition=(name,value,slug="frightened")=>({type:"condition",active:true,isIdentified:true,name,value,slug,img:"systems/pf2e/icons/"+slug+".webp"});
 const pc={hasPlayerOwner:true,testUserPermission:()=>true,conditions:{active:[makeCondition("Frightened",2)]}};
 const npc={hasPlayerOwner:false,testUserPermission:()=>false,conditions:{active:[makeCondition("Slowed",1,"slowed")]}};
 const token=(id,actor)=>({id,actor,isVisible:true,document:{hidden:false,parent:{id:"s"},playersCanSeeName:true}});
 const a={id:"a",tokenId:"a",name:"Fighter",visible:true},b={id:"b",tokenId:"b",name:"Ogre",visible:true};
 const tokens=new Map([["a",token("a",pc)],["b",token("b",npc)]]);
 const prefs={observerId:"observer",enabled:true,observerMode:"tabletop",tabletopInitiativeEnabled:true,tabletopInitiativePosition:"four",tabletopInitiativeSize:28,tabletopConditionReminders:true,tabletopConditionMode:"compact",tabletopConditionVisibility:"public"};
 let secret=false;
 globalThis.game={ready:true,user:{id:"observer",isGM:false},system:{id:"pf2e"},combat:{started:true,isActive:true,scene:{id:"s"},round:1,turns:[a,b],combatant:a},settings:{get:(namespace,key)=>namespace===ID?prefs[key]:namespace==="pf2e"&&key==="metagame_secretCondition"?secret:{}}};
 globalThis.canvas={ready:true,scene:{id:"s"},tokens};
 try{
  registerTabletopCombatAwareness();fire("ready");
  assert.deepEqual(body.children.map(p=>p.dataset.edge),["bottom","top","left","right"]);
  assert.ok(body.children.every(p=>p.text.includes("Frightened 2")&&!p.text.includes("Slowed 1")));
  assert.ok(body.children.every(p=>p.style.pointerEvents==="none"));
  const original=body.children[0];fire("updateItem");assert.equal(body.children[0],original,"unchanged data does not rebuild");
  pc.conditions.active[0].value=1;fire("updateItem");
  assert.ok(body.children.every(p=>p.text.includes("Frightened 1")&&!p.text.includes("Frightened 2")));
  pc.conditions.active=[];fire("deleteItem");
  assert.ok(body.children.every(p=>!p.text.includes("Frightened")&&p.children.length===1));
  pc.conditions.active=[makeCondition("Frightened",3)];fire("createItem");
  assert.ok(body.children.every(p=>p.text.includes("Frightened 3")));
  game.combat.combatant=b;fire("combatTurnChange");
  assert.ok(body.children.every(p=>p.text.includes("Slowed 1")&&!p.text.includes("Frightened")));
  secret=true;fire("updateSetting");assert.ok(body.children.every(p=>!p.text.includes("Slowed")));
  secret=false;fire("updateSetting");assert.ok(body.children.every(p=>p.text.includes("Slowed")));
  b.hidden=true;fire("updateCombatant");assert.ok(body.children.every(p=>p.text.includes("Hidden Combatant")&&!p.text.includes("Slowed")));
  b.hidden=false;fire("updateCombatant");
  prefs.tabletopConditionReminders=false;fire("updateSetting");assert.ok(body.children.every(p=>p.children.length===1));
  prefs.tabletopConditionReminders=true;fire("updateSetting");
  game.system.id="unsupported";fire("updateSetting");assert.ok(body.children.every(p=>p.children.length===1));
  game.system.id="pf2e";prefs.observerMode="broadcast";fire("updateSetting");assert.equal(body.children.length,0);
  prefs.observerMode="tabletop";game.user.id="other";fire("updateUser");assert.equal(body.children.length,0);
  game.user.id="observer";fire("updateUser");assert.equal(body.children.length,4);
  game.combat.started=false;fire("updateCombat");assert.equal(body.children.length,0);
  game.combat.started=true;fire("updateCombat");assert.equal(body.children.length,4);
  fire("canvasTearDown");assert.equal(body.children.length,0);
 }finally{
  for(const name of ["document","Hooks","requestAnimationFrame","cancelAnimationFrame","CONST","game","canvas"])delete globalThis[name];
 }
});
