import test from "node:test";
import assert from "node:assert/strict";
import {ID} from "../scripts/settings.js";
import {registerTabletop,appliedTabletopRotation,appliedTabletopCommand} from "../scripts/tabletop/runtime.js";

test("observer runtime applies only saved quarter turns, fits portrait maps, and cleans up on mode/scene changes",async()=>{
 const events=new Map(),frames=[],warnings=[],notifications=[],writes=[];
 const on=(key,fn)=>{const list=events.get(key)??[];list.push(fn);events.set(key,list);};
 globalThis.Hooks={on,once:on,callAll:(key,...args)=>{if(key==="ggsdTabletopViewChanged")notifications.push(key);for(const fn of events.get(key)??[])fn(...args);}};
 globalThis.requestAnimationFrame=fn=>{frames.push(fn);return frames.length;};
 const flush=()=>{let i=0;while(frames.length){if(i++>20)throw Error("frame loop");frames.shift()();}};
 const fire=(key,...args)=>{Hooks.callAll(key,...args);flush();};
 globalThis.window={addEventListener(){}};
 globalThis.screen={width:1920,height:1080,addEventListener(){}};
 globalThis.devicePixelRatio=1;
 globalThis.ui={notifications:{warn:message=>warnings.push(message)}};
 class Canvas{
  constructor(){this.stage={rotation:0,pivot:{x:400,y:500},scale:{x:.48,y:.48}};this.ready=true;this.grid={size:100};this.tokens=new Map();this.app={renderer:{screen:{width:1920,height:1080}}};this.dimensions={sceneRect:{x:100,y:200,width:900,height:1600},scale:{min:.1,max:2}};this.pans=[];}
  pan(target){this.pans.push({...target});Object.assign(this.stage.pivot,{x:target.x,y:target.y});this.stage.scale.x=this.stage.scale.y=target.scale;
   // Simulate core's possible normalization of the stage during pan.
   this.stage.rotation=0;Hooks.callAll("canvasPan",this,target);}
  animatePan(target){this.pan(target);return Promise.resolve();}
 }
 globalThis.foundry={canvas:{Canvas}};
 globalThis.canvas=new Canvas();
 const flags={tabletopRotation:0,tabletopDisplayMode:"physical"};
 const scene={id:"s",grid:{type:1},getFlag:(_id,key)=>flags[key]};
 canvas.scene=scene;
 const prefs={observerId:"tv",observerMode:"tabletop",enabled:true,tabletopGridInches:1,tabletopWidth:40,tabletopRememberPosition:true,tabletopPositions:{},tabletopCalibration:{},displayProfiles:{profiles:[]},cameraCommand:null};
 globalThis.game={ready:true,user:{id:"tv",isGM:false},settings:{register:(_id,k,s)=>{prefs[k]??=s.default;},get:(_id,k)=>prefs[k],set:async(_id,k,v)=>{writes.push(k);prefs[k]=v;}},keybindings:{register(){}}};
 try{
  registerTabletop();fire("ready");
  assert.equal(appliedTabletopRotation("s"),0);
  assert.equal(canvas.stage.scale.x,.48);
  assert.deepEqual(canvas.stage.pivot,{x:400,y:500});
  flags.tabletopRotation=90;fire("updateScene",scene);
  assert.equal(appliedTabletopRotation("s"),90);assert.equal(canvas.stage.rotation,Math.PI/2);
  assert.deepEqual(canvas.stage.pivot,{x:400,y:500});assert.equal(canvas.stage.scale.x,.48);
  assert.equal(canvas.pans.length,0,"rotation alone never pans or re-scales calibrated map");
  // Ordinary native automatic movement remains locked.
  canvas.pan({x:20,y:40,scale:2});assert.equal(canvas.pans.length,0);
  prefs.cameraCommand={mode:"focus",sceneId:"s",observerId:"tv",issuedAt:10,x:700,y:900,scale:2};
  fire("updateSetting");assert.equal(appliedTabletopCommand("s"),10);
  assert.deepEqual(canvas.stage.pivot,{x:700,y:900});assert.equal(canvas.stage.scale.x,.48);assert.equal(appliedTabletopRotation("s"),90);
  flags.tabletopRotation=270;fire("updateScene",scene);
  assert.deepEqual(canvas.stage.pivot,{x:700,y:900});assert.equal(canvas.stage.scale.x,.48);assert.equal(appliedTabletopRotation("s"),270);assert.equal(appliedTabletopCommand("s"),null);
  // A delayed viewport focus from before rotation must not move the map or be acknowledged.
  prefs.cameraCommand={mode:"focus",sceneId:"s",observerId:"tv",issuedAt:11,x:999,y:999,scale:2,tabletopRotation:90};
  fire("updateSetting");assert.deepEqual(canvas.stage.pivot,{x:700,y:900});assert.equal(appliedTabletopCommand("s"),null);
  flags.tabletopDisplayMode="fit";fire("updateScene",scene);
  assert.deepEqual(canvas.stage.pivot,{x:550,y:1000});assert.equal(canvas.stage.scale.x,1.2);assert.equal(appliedTabletopRotation("s"),270);
  flags.tabletopRotation=0;fire("updateScene",scene);
  assert.equal(canvas.stage.scale.x,.675);assert.equal(appliedTabletopRotation("s"),0);
  flags.tabletopRotation=90;fire("updateScene",scene);assert.equal(canvas.stage.scale.x,1.2);
  flags.tabletopDisplayMode="physical";fire("updateScene",scene);
  assert.equal(canvas.stage.scale.x,.48);assert.deepEqual(canvas.stage.pivot,{x:700,y:900});
  assert.equal(appliedTabletopRotation("s"),90);
  // Scene tear down always restores original stage orientation.
  fire("canvasTearDown");assert.equal(canvas.stage.rotation,0);assert.equal(appliedTabletopRotation("s"),null);
  const other={id:"other",grid:{type:1},getFlag:()=>undefined};canvas.scene=other;
  fire("canvasReady");assert.equal(canvas.stage.rotation,0);
  fire("canvasTearDown");canvas.scene=scene;fire("canvasReady");assert.equal(appliedTabletopRotation("s"),90);
  // No rotation survives leaving tabletop or selecting another observer.
  prefs.observerMode="broadcast";fire("updateSetting");assert.equal(canvas.stage.rotation,0);
  prefs.observerMode="tabletop";fire("updateSetting");assert.equal(appliedTabletopRotation("s"),90);
  prefs.observerId="new";fire("updateSetting");assert.equal(canvas.stage.rotation,0);
  game.user={id:"tv",isGM:true};prefs.observerId="tv";fire("updateSetting");assert.equal(canvas.stage.rotation,0);
  assert.ok(notifications.length>=7);
  assert.deepEqual(writes,["tabletopPositions"],"only deliberate movement stores existing local position; no scene data writes");
  assert.deepEqual(warnings,[]);
 }finally{
  fire("canvasTearDown");
  for(const k of ["Hooks","requestAnimationFrame","window","screen","devicePixelRatio","ui","foundry","canvas","game"])delete globalThis[k];
 }
});
