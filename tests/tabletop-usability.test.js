import test from "node:test";
import assert from "node:assert/strict";
import {snapDelta,viewportSnapshotDecision} from "../scripts/tabletop/display-policy.js";
import {tabletopDisplayMode,fitSceneTarget,tabletopSceneTarget} from "../scripts/tabletop/policy.js";
const state={sceneId:"scene",userId:"observer",x:500,y:400,scale:.6,width:1920,height:1080,appliedAt:12};
const context={sceneId:"scene",userId:"observer",requestId:"request",replyId:"request",dragging:false,pending:null};
const pending={sceneId:"scene",userId:"observer",issuedAt:20,end:{x:600,y:500}};
test("ignore replies while dragging, regardless of command timestamp",()=>{
 assert.equal(viewportSnapshotDecision({...state,appliedAt:20},{...context,dragging:true}),"ignore");
});
test("hold preview until observer has actually applied the command",()=>{
 assert.equal(viewportSnapshotDecision(state,{...context,pending:{...pending,issuedAt:null}}),"wait");
 assert.equal(viewportSnapshotDecision(state,{...context,pending}),"wait");
 assert.equal(viewportSnapshotDecision({...state,appliedAt:null},{...context,pending}),"wait");
 assert.equal(viewportSnapshotDecision({...state,appliedAt:20},{...context,pending}),"settle");
 assert.equal(viewportSnapshotDecision({...state,appliedAt:21},{...context,pending}),"settle");
});
test("reject stale requests, mismatched scenes or observer identities, malformed geometry",()=>{
 for(const s of [{...state,sceneId:"other"},{...state,userId:"other"},{...state,scale:0},null])assert.equal(viewportSnapshotDecision(s,context),"ignore");
 assert.equal(viewportSnapshotDecision(state,{...context,replyId:"old"}),"ignore");
 assert.equal(viewportSnapshotDecision(state,context),"accept");
});
test("whole-grid snapping is relative to starting position",()=>{
 assert.deepEqual(snapDelta({x:10,y:30},{x:168,y:-20},100),{x:210,y:30});
});
const map={x:100,y:200,width:4000,height:3000};
const view={current:{x:500,y:500,scale:.8},sceneRect:map,width:1920,height:1080,scale:.5,visible:()=>true};
test("fit entire scene without clipping or preserving physical scale",()=>{
 assert.deepEqual(fitSceneTarget(map,1920,1080),{x:2100,y:1700,scale:.36});
 assert.deepEqual(fitSceneTarget({x:0,y:0,width:4000,height:1000},1920,1080),{x:2000,y:500,scale:.48});
 assert.equal(fitSceneTarget(map,0,1080),null);
 assert.deepEqual(tabletopSceneTarget({mode:"focus",x:5,y:8},{...view,displayMode:"fit"}),{x:2100,y:1700,scale:.36});
});
test("physical scale remains calibrated and free scale changes only deliberately",()=>{
 assert.equal(tabletopDisplayMode(undefined),"physical");
 assert.equal(tabletopDisplayMode("bad"),"physical");
 assert.equal(tabletopDisplayMode("fit"),"fit");
 assert.equal(tabletopDisplayMode("free"),"free");
 const mirror={mode:"mirror",x:100,y:200,scale:1.2};
 assert.deepEqual(tabletopSceneTarget(mirror,{...view,displayMode:"physical"}),{x:100,y:200,scale:.5});
 assert.deepEqual(tabletopSceneTarget(mirror,{...view,displayMode:"free"}),{x:100,y:200,scale:1.2});
 assert.deepEqual(tabletopSceneTarget({mode:"focus",x:100,y:200,scale:2},{...view,displayMode:"free"}),{x:100,y:200,scale:.8});
 assert.deepEqual(tabletopSceneTarget({mode:"hold"},{...view,displayMode:"physical"}),{x:500,y:500,scale:.5});
});
