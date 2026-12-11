import * as THREE from 'three';
import type { WorldDocumentV1 } from '../world/model/WorldDocument.ts';
import { WORLD } from './config';
import { fbm2, hash2, smoothstep } from './random';

/**
 * Three.js terrain view derived exclusively from the canonical WorldDocument.
 * The flat default keeps the same procedural surface palette; elevation is
 * sampled from the document's 1 m quantized heightfield.
 */
export class Terrain {
  readonly mesh: THREE.Mesh;
  private readonly geometry: THREE.PlaneGeometry;

  constructor(material: THREE.Material, document: WorldDocumentV1) {
    const { width, depth } = document.dimensions;
    this.geometry = new THREE.PlaneGeometry(width, depth, document.terrain.width - 1, document.terrain.depth - 1);
    this.geometry.rotateX(-Math.PI / 2);
    this.applyElevations(document);
    this.geometry.computeVertexNormals();
    this.geometry.computeBoundingBox();
    this.applySurfaceColors(width, depth);

    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.name = 'buildable-plot';
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = false;
  }

  elevationStats(): { min: number; max: number; range: number } {
    const position = this.geometry.attributes.position as THREE.BufferAttribute;
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i);
      if (y < min) min = y;
      if (y > max) max = y;
    }
    return { min, max, range: max - min };
  }

  footprint(): { width: number; depth: number } {
    const box = this.geometry.boundingBox ?? (this.geometry.computeBoundingBox(), this.geometry.boundingBox);
    return { width: box!.max.x - box!.min.x, depth: box!.max.z - box!.min.z };
  }

  dispose(): void {
    this.geometry.dispose();
  }

  private applyElevations(document: WorldDocumentV1): void {
    const position = this.geometry.attributes.position as THREE.BufferAttribute;
    const { width, depth, elevationEncoding, elevationOffsetMetres, elevations } = document.terrain;
    if (elevationEncoding !== 'int16-decimetres') throw new Error('Unsupported terrain elevation encoding.');
    const rowLength = width;
    for (let row = 0; row < depth; row++) {
      for (let column = 0; column < width; column++) {
        const index = row * rowLength + column;
        const metres = elevationOffsetMetres + elevations[index]! * 0.1;
        position.setY(index, metres);
      }
    }
    position.needsUpdate = true;
  }

  private applySurfaceColors(width: number, depth: number): void {
    const position = this.geometry.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(position.count * 3);
    const halfWidth = width / 2;
    const halfDepth = depth / 2;

    const grassLight = new THREE.Color(0x7c9a5c);
    const grassDark = new THREE.Color(0x5d7c45);
    const soilLight = new THREE.Color(0x9c7f5b);
    const soilDark = new THREE.Color(0x7f6547);
    const dryGrass = new THREE.Color(0x8d9a5e);
    const grass = new THREE.Color();
    const soil = new THREE.Color();
    const out = new THREE.Color();

    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const z = position.getZ(i);
      const tone = fbm2(x * 0.016 + 7.3, z * 0.016 + 3.1, 3);
      const soilField = fbm2(x * 0.05 + 61.7, z * 0.05 + 23.9, 3);
      const edgeDistance = Math.min(halfWidth - Math.abs(x), halfDepth - Math.abs(z));
      const worn = 1 - smoothstep(2.5, 7, edgeDistance);

      grass.copy(grassLight).lerp(grassDark, tone);
      soil.copy(soilLight).lerp(soilDark, soilField);
      out.copy(grass).lerp(soil, smoothstep(0.56, 0.74, soilField) * 0.85);
      if (worn > 0) out.lerp(dryGrass, worn * 0.3);
      out.multiplyScalar(1 + (hash2(i, 977) - 0.5) * 0.07);

      colors[i * 3] = out.r;
      colors[i * 3 + 1] = out.g;
      colors[i * 3 + 2] = out.b;
    }
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
}
