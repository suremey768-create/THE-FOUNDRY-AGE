import * as THREE from 'three';
import type { WorldDocument } from '../world/model/WorldDocument.ts';
import { fbm2, hash2, smoothstep } from './random.ts';
import { disposeResource, ownResource } from './WorldReplacement.ts';
export class Terrain{
 readonly mesh:THREE.Mesh;private readonly geometry:THREE.PlaneGeometry;private maxElevation=100;
 constructor(material:THREE.Material,document:WorldDocument){
  const{width,depth}=document.dimensions;this.maxElevation=document.dimensions.maxElevation;
  this.geometry=ownResource(new THREE.PlaneGeometry(width,depth,document.terrain.width-1,document.terrain.depth-1));
  try {
   this.geometry.rotateX(-Math.PI/2);this.applyElevations(document);this.geometry.computeVertexNormals();this.geometry.computeBoundingBox();this.setSafeRaycastBounds(document.dimensions.maxElevation);this.applySurfaceColors(width,depth);
   this.mesh=new THREE.Mesh(this.geometry,material);this.mesh.name='buildable-plot';this.mesh.receiveShadow=true;this.mesh.castShadow=false;
  } catch(error) {
   try {disposeResource(this.geometry);} catch(cleanup){throw new AggregateError([error,cleanup],'Terrain construction and cleanup failed.');}
   throw error;
  }
 }
 updateSamples(document:WorldDocument,indices:readonly number[]){const p=this.geometry.attributes.position as THREE.BufferAttribute;for(const i of indices)p.setY(i,document.terrain.elevationOffsetMetres+document.terrain.elevations[i]!*.1);p.needsUpdate=true}
 refreshAll(document:WorldDocument){this.maxElevation=document.dimensions.maxElevation;this.applyElevations(document);this.finishHeightEdit()}
 finishHeightEdit(){this.geometry.computeVertexNormals();this.geometry.computeBoundingBox();this.setSafeRaycastBounds(this.maxElevation)}
 private setSafeRaycastBounds(maxElevation:number){const box=this.geometry.boundingBox!;box.min.y=-maxElevation;box.max.y=maxElevation;this.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,0,0),Math.hypot(box.max.x-box.min.x,box.max.z-box.min.z,maxElevation))}
 elevationStats(){const p=this.geometry.attributes.position as THREE.BufferAttribute;let min=Infinity,max=-Infinity;for(let i=0;i<p.count;i++){const y=p.getY(i);min=Math.min(min,y);max=Math.max(max,y)}return{min,max,range:max-min}}
 footprint(){const b=this.geometry.boundingBox??(this.geometry.computeBoundingBox(),this.geometry.boundingBox);return{width:b!.max.x-b!.min.x,depth:b!.max.z-b!.min.z}}
 dispose(){disposeResource(this.geometry)}
 private applyElevations(d:WorldDocument){const p=this.geometry.attributes.position as THREE.BufferAttribute,t=d.terrain;if(t.elevationEncoding!=='int16-decimetres')throw new Error('Unsupported terrain elevation encoding.');for(let i=0;i<p.count;i++)p.setY(i,t.elevationOffsetMetres+t.elevations[i]!*.1);p.needsUpdate=true}
 private applySurfaceColors(width:number,depth:number){const p=this.geometry.attributes.position as THREE.BufferAttribute,c=new Float32Array(p.count*3),hw=width/2,hd=depth/2;const gl=new THREE.Color(0x7c9a5c),gd=new THREE.Color(0x5d7c45),sl=new THREE.Color(0x9c7f5b),sd=new THREE.Color(0x7f6547),dry=new THREE.Color(0x8d9a5e),g=new THREE.Color(),s=new THREE.Color(),o=new THREE.Color();for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),tone=fbm2(x*.016+7.3,z*.016+3.1,3),soil=fbm2(x*.05+61.7,z*.05+23.9,3),edge=Math.min(hw-Math.abs(x),hd-Math.abs(z)),worn=1-smoothstep(2.5,7,edge);g.copy(gl).lerp(gd,tone);s.copy(sl).lerp(sd,soil);o.copy(g).lerp(s,smoothstep(.56,.74,soil)*.85);if(worn>0)o.lerp(dry,worn*.3);o.multiplyScalar(1+(hash2(i,977)-.5)*.07);c[i*3]=o.r;c[i*3+1]=o.g;c[i*3+2]=o.b}this.geometry.setAttribute('color',new THREE.BufferAttribute(c,3))}
}
