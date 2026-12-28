import {registerConfiguration} from "./configuration/runtime.js";
export const ID="greene-gaming-stream-director";
export const defaults={groupDistance:8,padding:2,minZoom:.4,maxZoom:1.5,transition:750,frameMargin:20};
export const defaultRegions={camera:{x:3,y:15,w:75,h:80},art:{x:5,y:16,w:70,h:76},chat:{x:79,y:15,w:18,h:78},combat:{x:6,y:21,w:18,h:30},reserved:{x:0,y:82,w:100,h:18}};
export function refreshObserverChoices(){
 const config=game.settings.settings.get(ID+".observerId");if(!config)return;
 const choices={"":"Not selected",...Object.fromEntries(Array.from(game.users??[]).filter(u=>!u.isGM).map(u=>[u.id,u.name]))};
 const saved=setting("observerId");if(saved&&!choices[saved])choices[saved]="Unavailable observer ("+saved+")";
 config.choices=choices;
}
export const tabletopRegions={art:{x:5,y:5,w:90,h:90},chat:{x:78,y:5,w:21,h:90},combat:{x:2,y:5,w:20,h:35}};
export const modeKeys={layoutEnabled:"tabletopLayoutEnabled",artEnabled:"tabletopArtEnabled",chatEnabled:"tabletopChatEnabled",combatEnabled:"tabletopCombatEnabled",chatScale:"tabletopChatScale",regions:"tabletopRegions",presentationEnabled:"tabletopPresentationEnabled",presentationChat:"tabletopShowChat",presentationCombat:"tabletopShowCombat"};
for(const k of ["Navigation","Controls","Hotbar","Players","Pause","ChatInput","DismissArt","DismissJournal","DismissUserConfig","PF2eHUD","CombatLimit","DismissDelay"])modeKeys["presentation"+k]="tabletopPresentation"+k;
export const modeSetting=key=>setting(setting("observerMode")==="tabletop"?(modeKeys[key]??key):key);
export function registerSettings(){
 const register=(key,data)=>game.settings.register(ID,key,{scope:"world",config:["observerId","observerMode","enabled"].includes(key),requiresReload:true,...data});
 register("observerId",{name:"Stream observer",hint:"Dedicated non-GM account.",type:String,default:"",choices:{"":"Not selected"}});
 register("observerMode",{name:"Observer mode",hint:"Broadcast uses automatic camera direction. Tabletop locks map position and physical scale.",type:String,default:"broadcast",choices:{broadcast:"Broadcast",tabletop:"Tabletop"}});
 register("tabletopRememberPosition",{name:"Remember tabletop scene positions",hint:"Restore the last deliberate position for each scene on this observer browser.",type:Boolean,default:true,requiresReload:false});
 register("tabletopSnapMovement",{name:"Snap viewport drag to whole grid squares",type:Boolean,default:true,requiresReload:false});
 register("tabletopWidth",{name:"Tabletop: physical screen width (inches)",hint:"Measure the visible panel horizontally, not diagonally. Zero means use ruler calibration on the observer.",type:Number,default:0,requiresReload:false});
 register("tabletopGridInches",{name:"Tabletop: physical grid size (inches)",type:Number,default:1,range:{min:.5,max:2,step:.05},requiresReload:false});
 register("tabletopShowChat",{name:"Tabletop: show chat",type:Boolean,default:false,requiresReload:false});
 register("tabletopShowCombat",{name:"Tabletop: show combat tracker",type:Boolean,default:false,requiresReload:false});
 register("tabletopInitiativeEnabled",{name:"Tabletop: show turn, on-deck and round indicators",hint:"Read-only initiative panels on the designated tabletop display. Hidden combatants are not identified.",type:Boolean,default:false,requiresReload:false});
 register("tabletopInitiativePosition",{name:"Tabletop initiative display sides",type:String,default:"four",choices:{four:"All four sides (outward facing)",mirrored:"Opposite sides (top and bottom)",bottom:"Bottom only",top:"Top only"},requiresReload:false});
 register("tabletopInitiativeSize",{name:"Tabletop initiative text size (pixels)",type:Number,default:28,range:{min:14,max:48,step:2},requiresReload:false});
 register("tabletopConditionReminders",{name:"Tabletop: show current-turn conditions",hint:"Read-only reminders on the initiative panels. Requires tabletop initiative display and PF2e or SF2e.",type:Boolean,default:true,requiresReload:false});
 register("tabletopConditionMode",{name:"Tabletop condition display mode",type:String,default:"compact",choices:{reminders:"Reminders only (start/end of turn)",compact:"Compact (visible conditions)",detailed:"Detailed (conditions and short reminders)"},requiresReload:false});
 register("tabletopConditionVisibility",{name:"Tabletop condition visibility",hint:"NPC conditions require an identified visible token and the system's public condition setting.",type:String,default:"public",choices:{pc:"PCs only",public:"PCs and publicly visible NPC conditions",disabled:"Disabled"},requiresReload:false});
 register("enabled",{name:"Enable spectator camera",hint:"Automatically direct the designated observer camera in Broadcast mode or lock its physical scale and position in Tabletop mode.",type:Boolean,default:false});
 const specs={groupDistance:["Party grouping distance (grid squares)",2,24,1],padding:["Camera padding without layout (grid squares)",0,8,1],minZoom:["Legacy minimum zoom (safe-area fit takes priority)",.1,2,.1],maxZoom:["Maximum zoom",.5,3,.1],transition:["Transition duration (ms)",100,2000,50],frameMargin:["Safe-area framing margin (% of group bounds)",0,60,5]};
 for(const [key,[name,min,max,step]] of Object.entries(specs))register(key,{name,type:Number,default:defaults[key],range:{min,max,step}});
 register("combatStyle",{name:"Combat camera style",hint:"Tactical frames all visible combatants. Cinematic follows initiative and targets. Hybrid stays wide until a public action.",type:String,default:"tactical",choices:{tactical:"Tactical",cinematic:"Cinematic",hybrid:"Hybrid"},requiresReload:false});
 register("actionAware",{name:"Action-aware cinematic combat",hint:"Retain a shot for public combat rolls and their outcomes; private rolls never influence it.",type:Boolean,default:true,requiresReload:false});
 register("actionHold",{name:"Combat action hold (ms)",hint:"Duration to retain an action shot after a public roll.",type:Number,default:6000,range:{min:1000,max:15000,step:200},requiresReload:false});
 register("actionLimit",{name:"Continuous action shot limit",hint:"Maximum duration of a chain of rolls by the same actor. Unlimited still expires after the ordinary hold if no further roll occurs.",type:Number,default:30,choices:Object.fromEntries([[0,"Unlimited"],...Array.from({length:23},(_,i)=>[10+i*5,`${10+i*5} seconds`])]),requiresReload:false});
 register("cinematicPadding",{name:"Cinematic combat context (grid squares)",hint:"Extra space on each side of the acting combatant and targets.",type:Number,default:2.5,range:{min:1,max:6,step:.5},requiresReload:false});
 register("followZoom",{name:"Follow Token zoom (%)",hint:"Broadcast Follow Token only. 75% gives a wider view; 100% restores original framing. Maximum zoom and token fit still apply.",type:Number,default:75,range:{min:50,max:150,step:5},requiresReload:false});
 register("wideMargin",{name:"Wide Shot exploration margin (%)",hint:"Extra space around explored bounds, as a percentage of their width and height.",type:Number,default:10,range:{min:0,max:60,step:5},requiresReload:false});
 register("layoutEnabled",{name:"Enable broadcast layout",hint:"Observer-only window and chat positioning.",type:Boolean,default:false});
 register("bookmarkHold",{name:"Bookmark hold duration (seconds)",hint:"Return to the preceding camera mode after this hold plus the selected transition duration.",type:Number,default:10,range:{min:2,max:60,step:1},requiresReload:false});
 register("bookmarkIndefinite",{name:"Hold bookmarks indefinitely",hint:"Disable automatic return for subsequently recalled bookmarks.",type:Boolean,default:false,requiresReload:false});
 register("observerAudioMonitor",{name:"Monitor broadcast observer audio",hint:"Warn the GM if Foundry audio is locked, muted, suspended or cannot be verified. Does not measure OBS output.",type:Boolean,default:true,requiresReload:false});
 register("observerAudioAutoUnlock",{name:"Attempt OBS observer audio unlock (experimental)",hint:"Try Foundry’s initial pointer gesture listener in the dedicated embedded OBS browser. A real interaction may still be necessary.",type:Boolean,default:false,requiresReload:false});
 register("observerChatAutoScroll",{name:"Keep observer chat at the bottom",hint:"Automatically follow the newest visible chat messages in either observer mode. Maintenance mode temporarily suspends this.",type:Boolean,default:true,requiresReload:false});
 register("presentationEnabled",{name:"Enable broadcast presentation",hint:"Observer-only interface cleanup and automatic presentation.",type:Boolean,default:false,requiresReload:false});
 for(const [key,name] of Object.entries({Navigation:"Hide scene navigation",Controls:"Hide canvas controls",Hotbar:"Hide macro hotbar",Players:"Hide player list",Pause:"Hide pause indicator",ChatInput:"Hide chat input",Chat:"Show chat log",Combat:"Automatically display combat tracker",DismissArt:"Automatically dismiss artwork",DismissJournal:"Automatically dismiss journals",DismissUserConfig:"Automatically dismiss Player Configuration"}))register("presentation"+key,{name:"Broadcast: "+name,type:Boolean,default:true,requiresReload:false});
 register("presentationPF2eHUD",{name:"Broadcast: hide PF2e Persistent HUD",hint:"Hide the PF2e HUD module persistent controls on the stream observer without changing its settings.",type:Boolean,default:true,requiresReload:false});
 register("presentationCombatLimit",{name:"Broadcast: visible combatants",hint:"Limit native observer combat tracker rows around the current turn.",type:Number,default:3,range:{min:1,max:20,step:1},requiresReload:false});
 register("presentationDismissDelay",{name:"Broadcast: artwork and journal dismissal (seconds)",type:Number,default:10,range:{min:2,max:60,step:1},requiresReload:false});
 register("cameraCommand",{name:"GM camera command",config:false,type:Object,default:{mode:"auto"},requiresReload:false});
 register("regions",{name:"Broadcast regions",config:false,type:Object,default:defaultRegions,requiresReload:false});
 for(const key of ["art","chat","combat"])register(key+"Enabled",{name:"Position "+key,type:Boolean,default:true});
 register("chatScale",{name:"Chat text scale (%)",type:Number,default:100,range:{min:60,max:140,step:5}});
 register("tabletopRegions",{name:"Tabletop regions",type:Object,default:tabletopRegions,config:false,requiresReload:false});
 for(const [source,target] of Object.entries(modeKeys)){
  if(["regions","presentationChat","presentationCombat"].includes(source))continue;
  const spec=game.settings.settings.get(ID+"."+source);
  const {type,range,choices}=spec;
  const value=source==="layoutEnabled"?false:source==="artEnabled"?false:spec.default;
  register(target,{name:spec.name.replace(/^Broadcast: /,"").replace(/broadcast/gi,"tabletop"),hint:spec.hint,type,range,choices,default:value,requiresReload:false});
 }
 register("integrationEnabled",{name:"Enable observer integration API",hint:"Allow local integrations to read approved visible player-character state on the designated observer only. Does not transmit data to external services.",type:Boolean,default:false,requiresReload:false});
 register("integrationGMEnabled",{name:"Enable GM portrait integration API",hint:"Allow the GM browser to export only explicitly approved roster characters. Independent of the observer API; no observer permissions required.",type:Boolean,default:false,requiresReload:false});
 register("integrationNpcTurns",{name:"Include public NPC turns",hint:"GM portrait API only. Export visible NPC turn disposition, publicly displayed token name and token artwork URL. Hidden combatants and private names are excluded.",type:Boolean,default:false,requiresReload:false});
 register("integrationNpcActorArt",{name:"Allow NPC character artwork",hint:"GM portrait API only. Opt in to actor-sheet artwork for publicly named NPC turns. Artwork may reveal disguises or identity; disable before a secret encounter. Hidden and privately named combatants never export actor artwork.",type:Boolean,default:false,requiresReload:false});
 register("integrationRosterOnly",{name:"Restrict observer API to approved roster",hint:"Only affects the observer API. Approved off-scene characters are included if the observer has permission.",type:Boolean,default:false,requiresReload:false});
 register("integrationRoster",{name:"Approved character UUIDs",type:Object,default:[],config:false,requiresReload:false});
 register("integrationHealth",{name:"Include character health",hint:"Allow approved integrations to read current, maximum and temporary HP. Leave off if overlays should not display health.",type:Boolean,default:false,requiresReload:false});
 register("sharingDestination",{name:"Sharing destination",type:String,default:"observer",choices:{observer:"Designated observer only",all:"All connected players"},requiresReload:false});
 register("dismissCommand",{name:"Observer dismissal command",type:Object,default:{},config:false,requiresReload:false});
 register("modeSettingsMigrated",{name:"Mode settings migration",type:Boolean,default:false,config:false,requiresReload:false});
 Hooks.once("ready",async()=>{
  if(!game.user?.isGM||setting("modeSettingsMigrated"))return;
  try{
   const storage=game.settings.storage.get("world");
   for(const [source,target] of Object.entries(modeKeys)){
    if(!source.startsWith("presentation")||["presentationChat","presentationCombat"].includes(source)||storage.getSetting(ID+"."+target))continue;
    if(storage.getSetting(ID+"."+source))await game.settings.set(ID,target,setting(source));
   }
   await game.settings.set(ID,"modeSettingsMigrated",true);
  }catch(e){console.error(ID,"Tabletop preference migration failed",e);}
 });
 registerCategoryMenus();
 registerConfiguration(ID);
}
export const setting=key=>game.settings.get(ID,key);
export function isObserver(){return !!game.user&&!game.user.isGM&&game.user.id===setting("observerId");}

const groups={
 Camera:["groupDistance","padding","minZoom","maxZoom","transition","frameMargin","wideMargin","followZoom"],
 Combat:["combatStyle","actionAware","actionHold","actionLimit","cinematicPadding"],
 Broadcast:["observerAudioMonitor","observerAudioAutoUnlock","observerChatAutoScroll","presentationEnabled",...Object.keys(modeKeys).filter(k=>k.startsWith("presentation")&&k!=="presentationEnabled")],
 "Broadcast layout":["layoutEnabled","artEnabled","chatEnabled","combatEnabled","chatScale"],
 Tabletop:["tabletopWidth","tabletopGridInches","tabletopRememberPosition","tabletopSnapMovement","tabletopLayoutEnabled","tabletopArtEnabled","tabletopChatEnabled","tabletopCombatEnabled","tabletopChatScale"],
 "Tabletop presentation":["tabletopShowChat","tabletopShowCombat","tabletopInitiativeEnabled","tabletopInitiativePosition","tabletopInitiativeSize","tabletopConditionReminders","tabletopConditionMode","tabletopConditionVisibility",...Object.values(modeKeys).filter(k=>k.startsWith("tabletopPresentation"))],
 Bookmarks:["bookmarkHold","bookmarkIndefinite"],
 Sharing:["sharingDestination"],
 Integration:["integrationGMEnabled","integrationNpcTurns","integrationNpcActorArt","integrationEnabled","integrationRosterOnly","integrationHealth"]
};
function registerCategoryMenus(){
 const {ApplicationV2}=foundry.applications.api;
 for(const [name,keys] of Object.entries(groups)){
  const id="ggsd-settings-"+name.toLowerCase().replaceAll(" ","-");
  class Category extends ApplicationV2{
   static DEFAULT_OPTIONS={id,window:{title:"Stream Director — "+name,resizable:true},position:{width:620,height:620}};
   async _renderHTML(){return document.createElement("div");}
   _replaceHTML(root,content){
    content.replaceChildren(root);Object.assign(root.style,{overflowY:"auto",maxHeight:"100%",padding:"8px"});
    const fields=new Map();
    for(const key of keys){
     if(name==="Integration"&&["integrationGMEnabled","integrationEnabled","integrationHealth"].includes(key)){const heading=document.createElement("h3");heading.textContent={integrationGMEnabled:"GM portrait integration",integrationEnabled:"Observer integration",integrationHealth:"Shared data preferences"}[key];heading.style.margin="14px 0 8px";root.append(heading);}
     const spec=game.settings.settings.get(ID+"."+key),row=document.createElement("div"),label=document.createElement("label");
     row.className="form-group";label.textContent=spec.name;row.append(label);
     if(name==="Integration"){Object.assign(row.style,{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"12px",margin:"6px 0"});label.style.flex="1";}
     const input=document.createElement(spec.choices?"select":"input");
     if(spec.choices){for(const [v,n] of Object.entries(spec.choices)){const opt=document.createElement("option");opt.value=v;opt.textContent=n;input.append(opt);}}
     else if(spec.type===Boolean)input.type="checkbox";
     else if(spec.type===Number){input.type="number";input.step="any";if(spec.range)for(const k of ["min","max","step"])input[k]=spec.range[k];}
     else input.type="text";
     if(spec.type===Boolean)input.checked=setting(key);else input.value=String(setting(key));
     input.id=id+"-"+key;label.htmlFor=input.id;row.append(input);root.append(row);fields.set(key,{input,spec});
     if(spec.hint){const hint=document.createElement("p");hint.className="hint";hint.textContent=spec.hint;root.append(hint);}
    }
    const selected=new Map();
    if(name==="Integration"){
     const heading=document.createElement("h3");heading.textContent="Approved character roster";heading.style.margin="16px 0 8px";root.append(heading);
     const explanation=document.createElement("p");explanation.textContent="The GM API always uses this roster. The observer API uses it only when roster restriction is enabled. Nothing is exported until the relevant API is enabled.";root.append(explanation);
     const saved=setting("integrationRoster"),observer=game.users.get(setting("observerId"));
     const actors=Array.from(game.actors).filter(a=>a.type==="character"&&a.hasPlayerOwner).sort((a,b)=>a.name.localeCompare(b.name));
     const controls=document.createElement("div");Object.assign(controls.style,{display:"flex",flexWrap:"wrap",gap:"6px",margin:"8px 0"});root.append(controls);
     const count=document.createElement("p");count.setAttribute("aria-live","polite");root.append(count);
     const refreshCount=()=>{count.textContent=[...selected.values()].filter(c=>c.checked).length+" of "+actors.length+" approved";};
     const button=(text,action)=>{const b=document.createElement("button");b.type="button";b.textContent=text;b.style.flex="1";b.onclick=()=>{action();refreshCount();};controls.append(b);return b;};
     button("Select all",()=>{for(const c of selected.values())c.checked=true;});
     button("Clear all",()=>{for(const c of selected.values())c.checked=false;});
     let partyMembers=[];
     try{const members=game.actors.party?.members;if(members&&typeof members[Symbol.iterator]==="function")partyMembers=Array.from(members).map(a=>a.uuid).filter(Boolean);}catch{}
     const partySet=new Set(partyMembers);
     if(actors.some(a=>partySet.has(a.uuid)))button("Select active party",()=>{for(const [uuid,c] of selected)c.checked=partySet.has(uuid);});
     const list=document.createElement("div");Object.assign(list.style,{display:"flex",flexDirection:"column",gap:"4px",margin:"8px 0 16px"});root.append(list);
     const warnings=[];
     for(const actor of actors){
      const row=document.createElement("label");Object.assign(row.style,{display:"flex",alignItems:"center",gap:"10px",padding:"6px 8px",border:"1px solid var(--color-border-light-tertiary, #777)",borderRadius:"5px",cursor:"pointer"});
      const check=document.createElement("input");check.type="checkbox";check.checked=Array.isArray(saved)&&saved.includes(actor.uuid);check.style.flex="0 0 auto";check.addEventListener("change",refreshCount);
      const portrait=document.createElement("img");portrait.src=actor.img||"icons/svg/mystery-man.svg";portrait.alt="";Object.assign(portrait.style,{width:"36px",height:"36px",objectFit:"cover",border:"0",borderRadius:"4px",flex:"0 0 36px"});portrait.onerror=()=>{portrait.onerror=null;portrait.src="icons/svg/mystery-man.svg";};
      const details=document.createElement("div");details.style.flex="1";details.style.minWidth="0";
      const title=document.createElement("div");title.textContent=actor.name;title.style.fontWeight="600";details.append(title);
      const warning=document.createElement("small");warning.textContent="Observer permission required";warning.style.display="none";details.append(warning);
      warnings.push({warning,permitted:!!observer&&actor.testUserPermission(observer,"OBSERVER")});
      row.append(check,portrait,details);list.append(row);selected.set(actor.uuid,check);
     }
     if(!actors.length){const empty=document.createElement("p");empty.textContent="No player-owned world characters found.";list.append(empty);}
     const refreshWarnings=()=>{const show=fields.get("integrationEnabled").input.checked&&fields.get("integrationRosterOnly").input.checked;for(const {warning,permitted} of warnings)warning.style.display=show&&!permitted?"block":"none";};
     for(const key of ["integrationEnabled","integrationRosterOnly"])fields.get(key).input.addEventListener("change",refreshWarnings);
     refreshWarnings();refreshCount();
    }
    const save=document.createElement("button");save.type="button";save.textContent="Save settings";
    save.onclick=async()=>{if(!game.user?.isGM)return;save.disabled=true;try{
     const changes=[];
     for(const [key,{input,spec}] of fields){const value=spec.type===Boolean?input.checked:spec.type===Number?Number(input.value):input.value;if(spec.type===Number&&(!input.value||!input.checkValidity()||!Number.isFinite(value)||(key==="tabletopWidth"&&value<0)))throw Error("Invalid value: "+spec.name);if(value!==setting(key))changes.push([key,value,spec]);}
     if(name==="Integration"){const roster=[...selected].filter(([,check])=>check.checked).map(([uuid])=>uuid);if(JSON.stringify(roster)!==JSON.stringify(setting("integrationRoster")))await game.settings.set(ID,"integrationRoster",roster);}
     let reload=false;for(const [key,value,spec] of changes){await game.settings.set(ID,key,value);reload||=!!spec.requiresReload;}
     ui.notifications.info(reload?"Saved. Reload GM and observer clients to apply all changes.":"Stream Director settings saved.");await this.close();
    }catch(e){ui.notifications.error(e.message);}finally{save.disabled=false;}};
    root.append(save);
   }
  }
  game.settings.registerMenu(ID,id,{name:name+" settings",label:"Configure "+name.toLowerCase(),hint:"Configure "+name.toLowerCase()+" preferences.",icon:"fas fa-gear",type:Category,restricted:true});
 }
}
