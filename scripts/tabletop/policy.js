import {orientedDimensions} from "./rotation.js";
export function physicalScale(pixelsPerInch,gridInches,gridPixels){
 if(![pixelsPerInch,gridInches,gridPixels].every(v=>Number.isFinite(v)&&v>0))return null;
 return pixelsPerInch*gridInches/gridPixels;
}
export function tabletopTarget(command,{current,sceneRect,token,visible,scale}){
 if(!Number.isFinite(scale)||scale<=0)return null;
 let x=current.x,y=current.y;
 if(["focus","bookmark","mirror"].includes(command.mode)){x=command.x;y=command.y;}
 else if(command.mode==="follow"&&token&&visible(token)){x=token.center.x;y=token.center.y;}
 else if(["wide","full"].includes(command.mode)){x=sceneRect.x+sceneRect.width/2;y=sceneRect.y+sceneRect.height/2;}
 if(![x,y].every(Number.isFinite))return null;
 return {x,y,scale};
}
export function displaySignature({width,height,dpr}){return [width,height,dpr].join("|");}

export function tabletopDisplayMode(value){
 return ["physical","fit","free"].includes(value)?value:"physical";
}
export function fitSceneTarget(sceneRect,width,height,rotation=0){
 if(!sceneRect||![sceneRect.x,sceneRect.y,sceneRect.width,sceneRect.height,width,height].every(Number.isFinite)||Math.min(sceneRect.width,sceneRect.height,width,height)<=0)return null;
 const available=orientedDimensions(width,height,rotation);if(!available)return null;
 return {x:sceneRect.x+sceneRect.width/2,y:sceneRect.y+sceneRect.height/2,scale:Math.min(available.width/sceneRect.width,available.height/sceneRect.height)};
}
export function tabletopSceneTarget(command,context){
 const {displayMode,current,sceneRect,width,height,scale}=context;
 if(displayMode==="fit")return fitSceneTarget(sceneRect,width,height,context.rotation??0);
 const requested=displayMode==="free"&&["mirror","bookmark"].includes(command.mode)&&Number.isFinite(command.scale)&&command.scale>0?command.scale:displayMode==="free"?current.scale:scale;
 return tabletopTarget(command,{...context,scale:requested});
}

