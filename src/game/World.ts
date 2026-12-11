import * as THREE from 'three';
import type {WorldDocumentV1} from '../world/model/WorldDocument.ts';
import{assertValidWorldDocument}from'../world/model/WorldValidation.ts';
import{Materials}from'./materials.ts';import{Perimeter}from'./Perimeter.ts';import{Terrain}from'./Terrain.ts';
export interface ElevationStats{min:number;max:number;range:number;tolerance:number;flat:boolean}export interface BuildableCellAudit{cellSize:number;cells:number;buildable:number;allBuildable:boolean}
export class World{
 readonly plotSize:number;readonly plotHalf:number;readonly group=new THREE.Group();readonly document:WorldDocumentV1;private materials=new Materials();private terrain:Terrain;private perimeter:Perimeter;
 constructor(document:WorldDocumentV1){assertValidWorldDocument(document);this.document=document;this.plotSize=document.dimensions.width;this.plotHalf=this.plotSize/2;this.group.name='world';this.terrain=new Terrain(this.materials.surface,document);this.perimeter=new Perimeter(this.materials.surface,this.materials.instanced,this.materials.kerb);this.group.add(this.terrain.mesh,this.perimeter.group)}
 get terrainMesh(){return this.terrain.mesh}
 applyHeightSamples(changes:readonly{index:number;value:number}[]){const ids:number[]=[];for(const c of changes)if(Number.isInteger(c.index)&&c.index>=0&&c.index<this.document.terrain.elevations.length){this.document.terrain.elevations[c.index]=c.value;ids.push(c.index)}if(ids.length)this.terrain.updateSamples(this.document,ids)}
 finishHeightEdit(){this.terrain.finishHeightEdit()}
 replaceDocument(source:WorldDocumentV1){assertValidWorldDocument(source);if(source.dimensions.width!==this.document.dimensions.width||source.dimensions.depth!==this.document.dimensions.depth)throw new Error('Imported map dimensions must match the active 256 × 256 m map.');Object.assign(this.document,JSON.parse(JSON.stringify(source)) as WorldDocumentV1);this.terrain.refreshAll(this.document)}
 isBuildable(x:number,z:number){return Math.abs(x)<=this.plotHalf&&Math.abs(z)<=this.document.dimensions.depth/2}
 elevationStats():ElevationStats{const{min,max,range}=this.terrain.elevationStats();return{min,max,range,tolerance:1e-6,flat:range<=1e-6}}
 footprint(){return this.terrain.footprint()}
 buildableCellAudit(cellSize=1):BuildableCellAudit{const nx=Math.round(this.document.dimensions.width/cellSize),nz=Math.round(this.document.dimensions.depth/cellSize);let cells=0,buildable=0;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=-this.document.dimensions.width/2+(i+.5)*cellSize,z=-this.document.dimensions.depth/2+(j+.5)*cellSize;cells++;if(this.isBuildable(x,z))buildable++}return{cellSize,cells,buildable,allBuildable:cells===buildable}}
 perimeterReport():ReturnType<Perimeter['report']>{return this.perimeter.report()}
 dispose(){this.terrain.dispose();this.perimeter.dispose();this.materials.dispose();this.group.clear()}
}
