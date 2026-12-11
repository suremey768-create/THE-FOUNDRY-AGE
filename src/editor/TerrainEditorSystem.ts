import * as THREE from 'three';
import type { World } from '../game/World.ts';
type Mode='raise'|'lower'|'flatten';type Change={index:number;before:number;after:number};
const SPACING=.7;
export class TerrainEditorSystem{
 private ray=new THREE.Raycaster();private ndc=new THREE.Vector2();private active=false;private mode:Mode='raise';private radius=6;private strength=.4;private pointerId:number|null=null;private last:THREE.Vector3|null=null;private flattenTarget=0;private before=new Map<number,number>();private undoStack:Change[][]=[];private redoStack:Change[][]=[];
 constructor(private canvas:HTMLCanvasElement,private camera:THREE.Camera,private world:World,private invalidate:()=>void,private historyChanged:()=>void){canvas.addEventListener('pointerdown',this.down);canvas.addEventListener('pointermove',this.move);window.addEventListener('pointerup',this.up);window.addEventListener('pointercancel',this.up)}
 get canUndo(){return this.undoStack.length>0}get canRedo(){return this.redoStack.length>0}
 setEnabled(v:boolean){this.active=v;if(!v)this.cancel();this.canvas.style.cursor=v?'crosshair':''}setMode(v:Mode){this.mode=v}setRadius(v:number){this.radius=THREE.MathUtils.clamp(v,2,18)}setStrength(v:number){this.strength=THREE.MathUtils.clamp(v,.1,1.5)}
 undo(){const c=this.undoStack.pop();if(!c)return false;this.redoStack.push(c);this.world.applyHeightSamples(c.map(x=>({index:x.index,value:x.before})));this.finish();return true}
 redo(){const c=this.redoStack.pop();if(!c)return false;this.undoStack.push(c);this.world.applyHeightSamples(c.map(x=>({index:x.index,value:x.after})));this.finish();return true}
 clearHistory(){this.undoStack=[];this.redoStack=[];this.historyChanged()}
 dispose(){this.cancel();this.canvas.removeEventListener('pointerdown',this.down);this.canvas.removeEventListener('pointermove',this.move);window.removeEventListener('pointerup',this.up);window.removeEventListener('pointercancel',this.up)}
 private finish(){this.world.finishHeightEdit();this.invalidate();this.historyChanged()}
 private hit(e:PointerEvent){const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return null;this.ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);this.ray.setFromCamera(this.ndc,this.camera);return this.ray.intersectObject(this.world.terrainMesh,false)[0]?.point??null}
 private down=(e:PointerEvent)=>{if(!this.active||(e.pointerType==='mouse'&&e.button!==0))return;e.preventDefault();e.stopImmediatePropagation();if(this.pointerId!==null){this.cancel();return}this.pointerId=e.pointerId;this.before.clear();this.last=null;try{this.canvas.setPointerCapture(e.pointerId)}catch{}this.stamp(e,true)}
 private move=(e:PointerEvent)=>{if(!this.active||this.pointerId!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();this.stamp(e,false)}
 private up=(e:PointerEvent)=>{if(this.pointerId!==e.pointerId)return;this.pointerId=null;this.last=null;if(this.before.size){const arr=this.world.document.terrain.elevations,cmd:Change[]=[];for(const [index,before]of this.before){const after=arr[index]!;if(after!==before)cmd.push({index,before,after})}if(cmd.length){this.undoStack.push(cmd);if(this.undoStack.length>80)this.undoStack.shift();this.redoStack=[];this.finish()}}this.before.clear()}
 private stamp(e:PointerEvent,first:boolean){const p=this.hit(e);if(!p||(this.last&&this.last.distanceTo(p)<SPACING))return;const t=this.world.document.terrain;if(first&&this.mode==='flatten')this.flattenTarget=this.sample(p.x,p.z)*.1;
 const cx=p.x+(t.width-1)/2,cz=(t.depth-1)/2-p.z,r=this.radius,changes:{index:number;value:number}[]=[];
 for(let row=Math.max(0,Math.floor(cz-r));row<=Math.min(t.depth-1,Math.ceil(cz+r));row++)for(let col=Math.max(0,Math.floor(cx-r));col<=Math.min(t.width-1,Math.ceil(cx+r));col++){const d=Math.hypot(col-cx,row-cz);if(d>r)continue;const i=row*t.width+col,b=t.elevations[i]!,fall=(1-d/r)**2;let h=b*.1;if(this.mode==='raise')h+=this.strength*fall;else if(this.mode==='lower')h-=this.strength*fall;else h+=(this.flattenTarget-h)*Math.min(1,this.strength)*fall;const a=Math.round(THREE.MathUtils.clamp(h,-this.world.document.dimensions.maxElevation,this.world.document.dimensions.maxElevation)*10);if(a!==b){if(!this.before.has(i))this.before.set(i,b);changes.push({index:i,value:a})}}
 if(changes.length){this.world.applyHeightSamples(changes);this.invalidate()}this.last=p.clone()}
 private sample(x:number,z:number){const t=this.world.document.terrain,c=THREE.MathUtils.clamp(Math.round(x+(t.width-1)/2),0,t.width-1),r=THREE.MathUtils.clamp(Math.round((t.depth-1)/2-z),0,t.depth-1);return t.elevations[r*t.width+c]??0}
 private cancel(){if(this.before.size){this.world.applyHeightSamples([...this.before].map(([index,value])=>({index,value})));this.finish()}this.before.clear();this.pointerId=null;this.last=null}
}
