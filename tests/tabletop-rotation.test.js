import test from "node:test";
import assert from "node:assert/strict";
import {tabletopRotation,turnTabletopRotation,tabletopCommandMatchesRotation,orientedDimensions,rotationFromRadians,tabletopTopArrow,createTabletopRotationController} from "../scripts/tabletop/rotation.js";
import {fitSceneTarget,tabletopSceneTarget,physicalScale} from "../scripts/tabletop/policy.js";
import {viewportBounds,viewportSnapshotDecision,snapDelta} from "../scripts/tabletop/display-policy.js";

test("only persisted quarter turns are accepted; clockwise and counterclockwise wrap",()=>{
 assert.deepEqual([0,90,180,270].map(tabletopRotation),[0,90,180,270]);
 for(const malformed of [undefined,null,-90,360,45,"90",NaN,{}])assert.equal(tabletopRotation(malformed),0);
 assert.deepEqual([0,90,180,270].map(v=>turnTabletopRotation(v,90)),[90,180,270,0]);
 assert.deepEqual([0,90,180,270].map(v=>turnTabletopRotation(v,-90)),[270,0,90,180]);
 assert.equal(turnTabletopRotation(90,45),90);
 assert.deepEqual([0,90,180,270].map(tabletopTopArrow),["↑","←","↓","→"]);
});
test("screen axes swap only for odd quarter turns; malformed dimensions rejected",()=>{
 for(const angle of [0,180])assert.deepEqual(orientedDimensions(1920,1080,angle),{width:1920,height:1080});
 for(const angle of [90,270])assert.deepEqual(orientedDimensions(1920,1080,angle),{width:1080,height:1920});
 assert.equal(orientedDimensions(0,1080,90),null);
 assert.equal(orientedDimensions(1920,1080,45),null);
 assert.equal(rotationFromRadians(-Math.PI/2),270);
 assert.equal(rotationFromRadians(2*Math.PI),0);
 assert.equal(rotationFromRadians(Math.PI/4),null);
});
test("portrait scene fits wide TV when rotated; center is identical for all orientations",()=>{
 const rect={x:100,y:200,width:900,height:1600};
 const original=fitSceneTarget(rect,1920,1080,0);
 assert.deepEqual(original,{x:550,y:1000,scale:.675});
 assert.deepEqual(fitSceneTarget(rect,1920,1080,180),original);
 for(const angle of [90,270])assert.deepEqual(fitSceneTarget(rect,1920,1080,angle),{x:550,y:1000,scale:1.2});
 const landscape={x:0,y:0,width:1600,height:900};
 assert.equal(fitSceneTarget(landscape,1920,1080,0).scale,1.2);
 assert.equal(fitSceneTarget(landscape,1920,1080,90).scale,.675);
 assert.equal(fitSceneTarget(rect,1920,1080,45),null);
});
test("calibration, free-scale zoom and focus location are independent of rotation",()=>{
 const scale=physicalScale(60,1,100);
 for(const rotation of [0,90,180,270]){
  const context={current:{x:300,y:400,scale:.8},sceneRect:{x:0,y:0,width:900,height:1600},width:1920,height:1080,rotation,scale,visible:()=>true};
  assert.deepEqual(tabletopSceneTarget({mode:"hold"},{...context,displayMode:"physical"}),{x:300,y:400,scale:.6});
  assert.deepEqual(tabletopSceneTarget({mode:"hold"},{...context,displayMode:"free"}),{x:300,y:400,scale:.8});
  assert.deepEqual(tabletopSceneTarget({mode:"focus",x:500,y:600,scale:2},{...context,displayMode:"physical"}),{x:500,y:600,scale:.6});
  assert.equal(tabletopSceneTarget({mode:"mirror",x:500,y:600,scale:1.2},{...context,displayMode:"free"}).scale,1.2);
 }
});
test("GM world footprint swaps width and height, but dragging remains in world coordinates",()=>{
 const state={x:500,y:400,width:1920,height:1080,scale:2};
 const normal={x:20,y:130,w:960,h:540},turned={x:230,y:-80,w:540,h:960};
 for(const rotation of [0,180])assert.deepEqual(viewportBounds({...state,rotation}),normal);
 for(const rotation of [90,270])assert.deepEqual(viewportBounds({...state,rotation}),turned);
 assert.deepEqual(viewportBounds(state),normal);
 for(const rotation of [45,360,"90",null])assert.equal(viewportBounds({...state,rotation}),null);
 const next=snapDelta({x:500,y:400},{x:660,y:435},100);
 assert.deepEqual(viewportBounds({...state,...next,rotation:90}),{x:430,y:-80,w:540,h:960});
});
test("stale orientation snapshots and drag acknowledgements cannot replace current footprint",()=>{
 const s={sceneId:"s",userId:"o",x:500,y:400,width:1920,height:1080,scale:2,rotation:90,appliedAt:10};
 const c={sceneId:"s",userId:"o",requestId:"r",replyId:"r",dragging:false,pending:null,expectedRotation:90};
 assert.equal(viewportSnapshotDecision(s,c),"accept");
 for(const rotation of [0,270,45,undefined])assert.equal(viewportSnapshotDecision({...s,rotation},c),"ignore");
 assert.equal(viewportSnapshotDecision(s,{...c,dragging:true}),"ignore");
 const pending={sceneId:"s",userId:"o",issuedAt:10,rotation:90};
 assert.equal(viewportSnapshotDecision(s,{...c,pending}),"settle");
 assert.equal(viewportSnapshotDecision(s,{...c,pending:{...pending,rotation:0}}),"ignore");
 assert.equal(viewportSnapshotDecision({...s,appliedAt:9},{...c,pending}),"wait");
});
test("rotation controller preserves pivot/scale, restores only its own transform, and follows stage replacement",()=>{
 const first={rotation:0,pivot:{x:350,y:450},scale:{x:.6,y:.6}},second={rotation:0};
 const control=createTabletopRotationController();
 assert.equal(control.apply(first,90),true);assert.equal(first.rotation,Math.PI/2);
 assert.deepEqual(first.pivot,{x:350,y:450});assert.deepEqual(first.scale,{x:.6,y:.6});
 assert.equal(control.apply(first,270),true);assert.equal(control.read(first),270);
 assert.equal(control.apply(second,180),true);assert.equal(first.rotation,0);assert.equal(second.rotation,Math.PI);
 control.release();assert.equal(second.rotation,0);assert.equal(control.ownsStage(),false);
 assert.equal(control.apply(first,90),true);assert.equal(control.apply(first,0),true);assert.equal(first.rotation,0);
});
test("native zero reset is repairable, but foreign transforms are not overwritten",()=>{
 const stage={rotation:0},control=createTabletopRotationController();
 assert.equal(control.apply(stage,90),true);stage.rotation=0;assert.equal(control.apply(stage,90),true);
 stage.rotation=Math.PI/4;assert.equal(control.apply(stage,180),false);control.release();assert.equal(stage.rotation,Math.PI/4);
 assert.equal(control.apply(stage,0),false);assert.equal(stage.rotation,Math.PI/4);
 const foreign={rotation:Math.PI/2};assert.equal(control.apply(foreign,90),false);control.release();assert.equal(foreign.rotation,Math.PI/2);
 assert.equal(control.apply({},90),false);assert.equal(control.apply({},0),true);
 const immutable=Object.freeze({rotation:0});assert.equal(control.apply(immutable,90),false);
});

test("viewport focus command is scoped to its original tabletop orientation",()=>{
 assert.equal(tabletopCommandMatchesRotation({mode:"focus",tabletopRotation:90},90),true);
 assert.equal(tabletopCommandMatchesRotation({mode:"focus",tabletopRotation:90},270),false);
 assert.equal(tabletopCommandMatchesRotation({mode:"focus",tabletopRotation:"90"},90),false);
 assert.equal(tabletopCommandMatchesRotation({mode:"focus"},270),true);
});
test("matching unavailable orientation clears advisory geometry without accepting it as a drag acknowledgement",()=>{
 const unavailable={sceneId:"s",userId:"o",rotation:null,unavailable:true};
 const c={sceneId:"s",userId:"o",requestId:"r",replyId:"r",dragging:false,expectedRotation:90};
 assert.equal(viewportSnapshotDecision(unavailable,c),"unavailable");
 assert.equal(viewportSnapshotDecision({...unavailable,userId:"other"},c),"ignore");
 assert.equal(viewportSnapshotDecision(unavailable,{...c,replyId:"stale"}),"ignore");
});
