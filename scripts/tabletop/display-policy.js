import {isTabletopRotation,orientedDimensions} from "./rotation.js";
// Physical calibration is valid only for matching CSS-pixel metrics.
export function matchingProfiles(profiles,signature,label){
 return (Array.isArray(profiles)?profiles:[]).filter(p=>p&&p.signature===signature&&Number.isFinite(p.ppi)&&p.ppi>=10&&p.ppi<=500&&(!label||!p.label||p.label===label));
}
export function chooseProfile(profiles,signature,label,selected){
 const matches=matchingProfiles(profiles,signature,label);
 const exact=matches.filter(p=>label&&p.label===label);
 if(exact.length===1)return exact[0];
 if(exact.length>1)return exact.find(p=>p.id===selected)??null;
 // Without reliable identification, use only explicitly selected matching profile.
 return matches.find(p=>p.id===selected)??null;
}
export function snapDelta(start,end,grid){
 if(![start.x,start.y,end.x,end.y,grid].every(Number.isFinite)||grid<=0)return null;
 return {x:start.x+Math.round((end.x-start.x)/grid)*grid,y:start.y+Math.round((end.y-start.y)/grid)*grid};
}
export function viewportBounds({x,y,scale,width,height,rotation=0}){
 if(![x,y,scale,width,height].every(Number.isFinite)||scale<=0||width<=0||height<=0)return null;
 const size=orientedDimensions(width,height,rotation);if(!size)return null;
 return {x:x-size.width/scale/2,y:y-size.height/scale/2,w:size.width/scale,h:size.height/scale};
}

// Observer snapshots are advisory; only a matching applied world command
// can settle a pending GM viewport drag.
export function viewportSnapshotDecision(state,{sceneId,userId,requestId,replyId,dragging,pending,expectedRotation=0}){
 if(!state||replyId!==requestId||state.sceneId!==sceneId||state.userId!==userId)return "ignore";
 if(state.unavailable===true&&state.rotation===null)return "unavailable";
 if(!viewportBounds(state))return "ignore";
 if(!isTabletopRotation(expectedRotation)||(state.rotation??0)!==expectedRotation)return "ignore";
 if(dragging)return "ignore";
 if(!pending)return "accept";
 if(pending.sceneId!==sceneId||pending.userId!==userId||(pending.rotation??0)!==expectedRotation)return "ignore";
 if(!Number.isFinite(pending.issuedAt)||!Number.isFinite(state.appliedAt))return "wait";
 if(state.appliedAt<pending.issuedAt)return "wait";
 return "settle";
}

