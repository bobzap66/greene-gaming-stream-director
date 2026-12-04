import test from "node:test";
import assert from "node:assert/strict";
import {buildSnapshot,buildGMSnapshot,unavailable} from "../scripts/integration/policy.js";
const user={id:"observer",isGM:false};
const actor={id:"a",uuid:"Actor.a",type:"character",name:"Hero",hasPlayerOwner:true,testUserPermission:()=>true,system:{attributes:{hp:{value:24,max:30,temp:2}},secret:"not exported"}};
const token={id:"t",actor,document:{hidden:false},isVisible:true};
const combatant={id:"c",tokenId:"t",sceneId:"s",hidden:false};
const encounter={started:true,isActive:true,scene:{id:"s"},round:2,combatants:[combatant],combatant};
const snapshot=(extra={})=>buildSnapshot({system:"pf2e",sceneId:"s",tokens:[token],user,encounter,mode:"broadcast",healthEnabled:true,...extra});
test("eligible visible character state is allowlisted",()=>{
 const s=snapshot();assert.equal(s.characters.length,1);
 assert.deepEqual(s.characters[0].health,{value:24,max:30,temp:2});
 assert.equal(s.combat.activeActorId,"a");assert.equal(s.characters[0].activeTurn,true);
 assert.equal(JSON.stringify(s).includes("secret"),false);
});
test("health is independent opt-in",()=>assert.equal(snapshot({healthEnabled:false}).characters[0].health,null));
test("hidden invisible NPC unowned and unauthorized tokens excluded",()=>{
 for(const t of [{...token,document:{hidden:true}},{...token,isVisible:false},{...token,actor:{...actor,type:"npc"}},{...token,actor:{...actor,hasPlayerOwner:false}},{...token,actor:{...actor,testUserPermission:()=>false}}])assert.deepEqual(snapshot({tokens:[t]}).characters,[]);
});
test("GM is not a valid observer",()=>assert.deepEqual(snapshot({user:{isGM:true}}).characters,[]));
test("hidden active combatant not disclosed",()=>{
 const hidden={...combatant,hidden:true};
 const s=snapshot({encounter:{...encounter,combatants:[hidden],combatant:hidden}});
 assert.equal(s.combat.activeActorId,null);assert.equal(s.characters[0].inCombat,false);
});
test("off-scene combat not exported",()=>assert.deepEqual(snapshot({encounter:{...encounter,scene:{id:"other"}}}).combat,{active:false,round:null,activeActorId:null}));
test("unsupported health and unavailable snapshots fail closed",()=>{
 assert.equal(snapshot({tokens:[{...token,actor:{...actor,system:{}}}]}).characters[0].health,null);
 assert.deepEqual(unavailable().characters,[]);assert.equal(unavailable().available,false);
});

test("approved off-scene actor retains health but no token or turn",()=>{
 const s=snapshot({tokens:[],actors:[actor],roster:[actor.uuid]});
 assert.equal(s.characters.length,1);assert.equal(s.characters[0].tokenId,null);
 assert.equal(s.characters[0].activeTurn,false);assert.equal(s.characters[0].health.value,24);
});
test("approved roster filters visible characters and empty roster exports none",()=>{
 assert.deepEqual(snapshot({roster:[],actors:[actor]}).characters,[]);
 assert.deepEqual(snapshot({roster:["Actor.other"],actors:[actor]}).characters,[]);
});
test("approved hidden token does not disclose token or turn",()=>{
 const s=snapshot({tokens:[{...token,document:{hidden:true}}],actors:[actor],roster:[actor.uuid]});
 assert.equal(s.characters[0].tokenId,null);assert.equal(s.combat.activeActorId,null);
});
test("approved actor still needs observer permission",()=>{
 assert.deepEqual(snapshot({tokens:[],actors:[{...actor,testUserPermission:()=>false}],roster:[actor.uuid]}).characters,[]);
});

const gm={isGM:true};
const linked={...combatant,actor,token:{hidden:false,actorLink:true}};
const gmEncounter={...encounter,combatants:[linked],combatant:linked};
const gmSnapshot=(extra={})=>buildGMSnapshot({user:gm,enabled:true,system:"pf2e",mode:"broadcast",actors:[actor],roster:[actor.uuid],encounter:gmEncounter,healthEnabled:true,...extra});
test("GM source requires GM role and explicit opt-in",()=>{
 assert.equal(gmSnapshot({enabled:false}).available,false);
 assert.equal(gmSnapshot({user}).available,false);
});
test("GM source exports approved world actor independent of canvas and observer ownership",()=>{
 const s=gmSnapshot({actors:[{...actor,testUserPermission:()=>false}]});
 assert.equal(s.sceneId,null);assert.equal(s.characters[0].tokenId,null);
 assert.equal(s.characters[0].health.value,24);assert.equal(s.combat.activeActorId,"a");
});
test("GM source excludes unapproved actors and NPCs",()=>{
 assert.deepEqual(gmSnapshot({roster:[]}).characters,[]);
 assert.deepEqual(gmSnapshot({actors:[{...actor,type:"npc"}]}).characters,[]);
});
test("GM source does not reveal hidden or unlinked combatants",()=>{
 for(const c of [{...linked,hidden:true},{...linked,token:{hidden:true,actorLink:true}},{...linked,token:{hidden:false,actorLink:false}}]){
  const s=gmSnapshot({encounter:{...gmEncounter,combatants:[c],combatant:c}});
  assert.equal(s.combat.active,false);assert.equal(s.combat.activeActorId,null);assert.equal(s.characters[0].inCombat,false);
 }
});
test("GM source health opt-in and enemy turn suppression",()=>{
 const s=gmSnapshot({healthEnabled:false,encounter:{...gmEncounter,combatant:{id:"enemy"}}});
 assert.equal(s.characters[0].health,null);assert.equal(s.combat.active,true);assert.equal(s.combat.activeActorId,null);
});

const enemy={id:"enemy",hidden:false,actor:{type:"npc",hasPlayerOwner:false,name:"Secret"},token:{hidden:false,displayName:50,name:"Public guard",disposition:-1}};
test("NPC turns are opt-in and use only public token names",()=>{const encounter={...gmEncounter,combatant:enemy,combatants:[linked,enemy]};assert.equal(gmSnapshot({encounter}).combat.npcTurn,undefined);assert.deepEqual(gmSnapshot({encounter,npcTurnsEnabled:true}).combat.npcTurn,{name:"Public guard",disposition:"enemy",image:null});});
test("hidden NPC turns and private names fail closed",()=>{for(const c of [{...enemy,hidden:true},{...enemy,token:{...enemy.token,hidden:true}}])assert.equal(gmSnapshot({npcTurnsEnabled:true,encounter:{...gmEncounter,combatant:c}}).combat.npcTurn,null);assert.deepEqual(gmSnapshot({npcTurnsEnabled:true,encounter:{...gmEncounter,combatant:{...enemy,token:{...enemy.token,displayName:0}}}}).combat.npcTurn,{name:null,disposition:"enemy",image:null});});

test("NPC token artwork resolves relative URLs and rejects unsafe or video sources",()=>{const build=src=>gmSnapshot({npcTurnsEnabled:true,assetBase:"https://world.example/foundry/",encounter:{...gmEncounter,combatant:{...enemy,token:{...enemy.token,texture:{src}}}}}).combat.npcTurn.image;assert.equal(build("tokens/guard.webp"),"https://world.example/foundry/tokens/guard.webp");assert.equal(build("https://assets.example/guard.png"),"https://assets.example/guard.png");for(const src of ["javascript:alert(1)","data:image/png;base64,AA","file:///secret.png","https://user:pass@example.com/a.png","tokens/guard.webm",""])assert.equal(build(src),null);});
test("hidden combatant does not export token artwork",()=>{const combatant={...enemy,hidden:true,token:{...enemy.token,texture:{src:"https://assets.example/private.png"}}};assert.equal(gmSnapshot({npcTurnsEnabled:true,encounter:{...gmEncounter,combatant}}).combat.npcTurn,null);});

test("public hover and always name modes are allowed; ownership and control modes stay private",()=>{for(const mode of [0,10,20,30,40,50,undefined]){const combatant={...enemy,token:{...enemy.token,displayName:mode}};const s=gmSnapshot({npcTurnsEnabled:true,encounter:{...gmEncounter,combatant}});assert.equal(s.combat.npcTurn.name,[30,50].includes(mode)?"Public guard":null);}});

test("NPC actor artwork requires opt-in and public name, and never replaces token URL",()=>{const combatant={...enemy,actor:{...enemy.actor,img:"actors/guard.webp"},token:{...enemy.token,texture:{src:"tokens/guard.webp"}}};const opts={npcTurnsEnabled:true,assetBase:"https://world.example/",encounter:{...gmEncounter,combatant}};const off=gmSnapshot(opts).combat.npcTurn;assert.equal(off.actorImage,undefined);const on=gmSnapshot({...opts,npcActorArtEnabled:true}).combat.npcTurn;assert.equal(on.actorImage,"https://world.example/actors/guard.webp");assert.equal(on.image,"https://world.example/tokens/guard.webp");for(const c of [{...combatant,hidden:true},{...combatant,token:{...combatant.token,displayName:0}},{...combatant,token:{...combatant.token,hidden:true}}])assert.equal(gmSnapshot({...opts,npcActorArtEnabled:true,encounter:{...gmEncounter,combatant:c}}).combat.npcTurn?.actorImage,undefined);});
