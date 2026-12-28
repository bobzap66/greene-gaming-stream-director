import test from "node:test";
import assert from "node:assert/strict";
import {conditionReminders} from "../scripts/tabletop/condition-reminders.js";

const user={id:"observer",isGM:false};
const cond=(slug,name,extra={})=>({type:"condition",slug,name,active:true,isIdentified:true,img:"systems/pf2e/icons/conditions/"+slug+".webp",...extra});
const persistent=(type,formula,extra={})=>cond("persistent-damage",formula+" persistent "+type,{system:{persistent:{damageType:type,formula,dc:20,...extra}}});
const actor=(active,extra={})=>({hasPlayerOwner:true,type:"character",testUserPermission:()=>true,conditions:{active},...extra});
const get=(conditions,extra={})=>conditionReminders({actor:actor(conditions),user,systemId:"pf2e",hasVisibleToken:true,npcConditionsPublic:true,...extra});

test("compact displays native condition names and live values without duplication",()=>{
 const result=get([cond("sickened","Sickened 1",{value:1}),cond("frightened","Frightened",{value:2}),cond("slowed","Slowed 1",{value:1})]);
 assert.deepEqual(result.map(c=>[c.label,c.phase,c.detail]),[["Frightened 2","end",null],["Slowed 1","start",null],["Sickened 1",null,null]]);
 assert.ok(result.every(c=>c.icon.startsWith("systems/pf2e/")));
});
test("multiple persistent types, prepared critical formula, no custom recovery DC",()=>{
 const result=get([persistent("bleed","1d6"),persistent("fire","2d6",{criticalHit:true,damage:{instances:[{head:{term:{expression:"4d6"}}}]}})]);
 assert.deepEqual(result.map(c=>[c.key,c.label,c.phase]),[["persistent-damage-bleed","1d6 persistent bleed","end"],["persistent-damage-fire","4d6 persistent fire","end"]]);
 assert.ok(!JSON.stringify(result).includes("20"));
});
test("deduplicates same type but preserves distinct active damage types",()=>{
 assert.equal(get([persistent("bleed","1d6"),persistent("bleed","1d6"),persistent("acid","2")]).length,2);
});
test("reminders only filters ordinary conditions; detailed adds concise instructions",()=>{
 const conditions=[cond("wounded","Wounded 1"),cond("dying","Dying 2"),persistent("acid","3"),cond("quickened","Quickened")];
 assert.deepEqual(get(conditions,{mode:"reminders"}).map(c=>c.key),["persistent-damage-acid","dying","quickened"]);
 const detailed=get(conditions,{mode:"detailed"});
 assert.equal(detailed[0].detail,"Resolve damage and recovery check.");
 assert.equal(detailed[1].detail,"Check recovery.");
 assert.ok(detailed[3].detail);
});
test("inactive, unidentified, hidden and non-condition effects are excluded",()=>{
 const conditions=[cond("frightened","Frightened 2"),cond("a","Secret",{active:false}),cond("b","Secret",{isIdentified:false}),cond("c","Secret",{hidden:true}),cond("d","Secret",{isVisible:false}),cond("e","Secret",{system:{hidden:true}}),cond("f","Secret",{system:{unidentified:true}}),cond("g","Secret",{type:"effect"}),cond("h","Secret",{system:{tokenIcon:{show:false}}}),cond("i","Secret",{isIdentified:undefined})];
 assert.deepEqual(get(conditions).map(c=>c.label),["Frightened 2"]);
});
test("privacy: PC requires observer permission; NPC requires public setting and visible token",()=>{
 const conditions=[cond("frightened","Frightened 2")];
 assert.deepEqual(get(conditions,{actor:actor(conditions,{testUserPermission:()=>false})}),[]);
 const npc=actor(conditions,{hasPlayerOwner:false,type:"npc",testUserPermission:()=>false});
 for(const extra of [{visibility:"pc"},{visibility:"disabled"},{npcConditionsPublic:false},{npcConditionsPublic:undefined},{hasVisibleToken:false}]){
  assert.deepEqual(get(conditions,{actor:npc,...extra}),[]);
 }
 assert.equal(get(conditions,{actor:npc})[0].label,"Frightened 2");
 // A GM-controlled character-type NPC is still subject to system secrecy.
 assert.deepEqual(get(conditions,{actor:{...npc,type:"character"},npcConditionsPublic:false}),[]);
});
test("SF2e shares the adapter; other systems and unknown schemas fail closed",()=>{
 const conditions=[cond("frightened","Frightened 1",{img:"systems/sf2e/icons/frightened.webp"})];
 assert.equal(get(conditions,{systemId:"sf2e"})[0].icon,"systems/sf2e/icons/frightened.webp");
 assert.deepEqual(get(conditions,{systemId:"dnd5e"}),[]);
 assert.deepEqual(get(conditions,{actor:{hasPlayerOwner:true,testUserPermission:()=>true,conditions:{active:null}}}),[]);
 assert.deepEqual(get(conditions,{user:{isGM:true}}),[]);
 assert.deepEqual(get(conditions,{visibility:"disabled"}),[]);
});
test("malformed damage or external icon does not leak unsupported fields",()=>{
 const result=get([cond("persistent-damage","Unknown",{system:{persistent:{formula:"1d6"}}}),cond("frightened","Frightened",{img:"https://example.invalid/private.png"})]);
 assert.deepEqual(result.map(c=>[c.label,c.icon]),[["Frightened",null]]);
});

test("critical damage with an unknown prepared schema asks for verification instead of inventing a formula or exposing a DC",()=>{
 const condition=persistent("fire","1d6",{criticalHit:true});condition.name="Hidden DC 20";
 assert.equal(get([condition])[0].label,"Critical persistent fire (check formula)");
});
