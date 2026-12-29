// Shared PF2e/SF2e condition-document adapter. Do not infer reminders from arbitrary effects,
// read a GM's actors, or substitute a private condition's name, icon, value or source.
const supportedSystems=new Set(["pf2e","sf2e"]);
const timing={
 "persistent-damage":{phase:"end",detail:"Resolve damage and recovery check."},
 frightened:{phase:"end",detail:"Check frightened reduction."},
 slowed:{phase:"start",detail:"Check actions regained."},
 stunned:{phase:"start",detail:"Check actions lost."},
 quickened:{phase:"start",detail:"Check extra action and restrictions."},
 dying:{phase:"start",detail:"Check recovery."}
};
const details={
 sickened:"Check status penalty.",wounded:"Check when gaining dying.",doomed:"Check dying threshold.",
 grabbed:"Check movement and manipulate restrictions.",restrained:"Check action restrictions.",
 clumsy:"Check Dexterity-based penalties.",drained:"Check Constitution-based penalties.",
 enfeebled:"Check Strength-based penalties.",stupefied:"Check mental penalties and spellcasting.",
 blinded:"Check visual restrictions.",deafened:"Check auditory restrictions.",prone:"Check movement and attack restrictions."
};
const clean=v=>typeof v==="string"?v.trim():"";
const nativeIcon=path=>/^(systems\/(pf2e|sf2e)\/|icons\/)[^\s?#]+$/i.test(clean(path))&&!clean(path).includes("..")?clean(path):null;
const validMode=mode=>["reminders","compact","detailed"].includes(mode)?mode:"compact";

export function conditionReminders({actor,user,systemId,mode="compact",visibility="public",npcConditionsPublic=false,hasVisibleToken=false}={}){
 if(!supportedSystems.has(systemId)||!actor||!user||user.isGM||!["pc","public"].includes(visibility))return [];
 const pc=actor.hasPlayerOwner===true;
 // NPC disclosure depends on the system's public-condition setting, not on the
 // spectator having been given broad actor ownership. Tokenless NPCs are ineligible.
 if(pc){if(actor.testUserPermission?.(user,"OBSERVER")!==true)return [];}
 else if(visibility!=="public"||npcConditionsPublic!==true||!hasVisibleToken)return [];
 const active=actor.conditions?.active;
 if(!Array.isArray(active))return []; // unknown adapter/schema: fail closed
 const output=[],seen=new Set(),display=validMode(mode);
 for(const c of active){
  if(c?.type!=="condition"||c.active!==true||c.isIdentified!==true||c.hidden===true||c.isHidden===true||
   c.visible===false||c.isVisible===false||c.system?.hidden===true||c.system?.unidentified===true||c.system?.tokenIcon?.show===false)continue;
  const slug=clean(c.slug);
  if(!slug)continue;
  const meta=Object.hasOwn(timing,slug)?timing[slug]:null;
  if(display==="reminders"&&!meta)continue;
  let key=slug,label=clean(c.name);
  if(slug==="persistent-damage"){
   const p=c.system?.persistent,type=clean(p?.damageType);
   // The prepared roll normalizes the damage expression (including critical
   // doubling); the source formula alone can understate critical damage.
   const head=p?.damage?.instances?.at?.(0)?.head;
   const prepared=clean(head?.term?.expression??head?.expression);
   const formula=prepared||clean(p?.formula);
   if(!formula||!type)continue;
   key=slug+"-"+type;
   // If a future system version changes the prepared expression, do not guess
   // the critical multiplier or reuse a potentially customized name containing a DC.
   if(p.criticalHit===true&&!prepared)label="Critical persistent "+type.replaceAll("-"," ")+" (check formula)";
   else label=formula+" persistent "+type.replaceAll("-"," ");
  }else{
   const value=c.value;
   if(!label)continue;
   // Foundry already appends valued condition numbers to embedded document names.
   if(Number.isInteger(value)&&value>0&&!label.endsWith(" "+value))label+=" "+value;
  }
  if(seen.has(key))continue;
  seen.add(key);
  const phase=meta?.phase??null;
  const detail=display==="detailed"?(meta?.detail??(Object.hasOwn(details,slug)?details[slug]:null)):null;
  output.push({key,label,icon:nativeIcon(c.img),phase,detail});
 }
 // Prioritize actionable reminders; preserve native order within each group.
 const rank={end:0,start:1};
 return output.sort((a,b)=>(rank[a.phase]??2)-(rank[b.phase]??2));
}
