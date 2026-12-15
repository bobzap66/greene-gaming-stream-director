import test from "node:test";
import assert from "node:assert/strict";
import {inspectAudio, validAudioReport, reportedAudio, audioWarning} from "../scripts/audio/policy.js";
const running={state:"running"};
const audio={locked:false,globalMute:false,music:running,environment:running,interface:running};
test("observer reports lock, mute, suspended contexts and unknown rather than assuming readiness",()=>{
 assert.equal(inspectAudio(audio),"ready");
 assert.equal(inspectAudio({...audio,locked:true}),"locked");
 assert.equal(inspectAudio({...audio,globalMute:true}),"muted");
 for(const key of ["music","environment","interface"]){assert.equal(inspectAudio({...audio,[key]:{state:"suspended"}}),"suspended");assert.equal(inspectAudio({...audio,[key]:undefined}),"unknown");}
 assert.equal(inspectAudio(undefined),"unknown");
});
test("only current request from selected observer addressed to this GM is accepted",()=>{
 const expected={observerId:"observer",gmId:"gm",requestId:"nonce"};
 const good={...expected,state:"ready"};
 assert.equal(validAudioReport(good,expected),true);
 for(const field of Object.keys(expected))assert.equal(validAudioReport({...good,[field]:"old"},expected),false);
 assert.equal(validAudioReport({...good,state:"bogus"},expected),false);
 assert.equal(validAudioReport(good,{...expected,requestId:null}),false);
});
test("stale or missing reports never imply readiness and ordinary silence is not a failure",()=>{
 const input={active:true,observerOnline:true,started:0,now:3000,sample:null};
 assert.equal(reportedAudio(input),"checking");
 assert.equal(reportedAudio({...input,now:10000}),"unverified");
 assert.equal(reportedAudio({...input,sample:{state:"ready",received:0},now:10000}),"unverified");
 assert.equal(reportedAudio({...input,sample:{state:"ready",received:1000}}),"ready");
 assert.equal(reportedAudio({...input,observerOnline:false}),"offline");
 assert.equal(reportedAudio({...input,active:false}),"disabled");
 for(const state of ["ready","disabled","checking"])assert.equal(audioWarning(state),null);
 for(const state of ["locked","muted","suspended","unknown","unverified","offline"])assert.ok(audioWarning(state));
});
