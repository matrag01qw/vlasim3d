import * as THREE from 'three';
import type { LocalOrigin } from '../geo/coords';

export interface TerrainData {
  columns: number;
  rows: number;
  spacingX: number;
  spacingY: number;
  originLocal: [number, number];
  baseZ: number;
  elevations: number[];
  source: string;
}

export class TerrainLayer {
  readonly mesh: THREE.Mesh;
  readonly data: TerrainData;

  constructor(data: TerrainData, origin: LocalOrigin) {
    this.data = data;

    const geometry = new THREE.PlaneGeometry(
      (data.columns - 1) * data.spacingX,
      (data.rows - 1) * data.spacingY,
      data.columns - 1,
      data.rows - 1,
    );
    geometry.rotateX(-Math.PI / 2);

    const positions = geometry.attributes.position;
    for (let index = 0; index < positions.count; index += 1) {
      const elevation = data.elevations[index] ?? origin.z;
      positions.setY(index, elevation - data.baseZ);
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();

    this.mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: 0x668455,
        roughness: 0.92,
        metalness: 0,
      }),
    );

    const width = (data.columns - 1) * data.spacingX;
    const height = (data.rows - 1) * data.spacingY;
    this.mesh.position.set(
      data.originLocal[0] + width / 2,
      0,
      data.originLocal[1] + height / 2,
    );
  }

  setTexture(texture: THREE.Texture): void {
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = this.mesh.material as THREE.MeshStandardMaterial;
    material.map = texture;
    material.color.set(0xffffff);
    material.needsUpdate = true;
  }

  heightAt(x: number, z: number): number {
    const width = (this.data.columns - 1) * this.data.spacingX;
    const height = (this.data.rows - 1) * this.data.spacingY;
    const left = this.mesh.position.x - width / 2;
    const top = this.mesh.position.z - height / 2;
    const localX = x - left;
    const localZ = z - top;
    const column = localX / this.data.spacingX;
    const row = localZ / this.data.spacingY;

    const c0 = THREE.MathUtils.clamp(Math.floor(column), 0, this.data.columns - 1);
    const c1 = THREE.MathUtils.clamp(c0 + 1, 0, this.data.columns - 1);
    const r0 = THREE.MathUtils.clamp(Math.floor(row), 0, this.data.rows - 1);
    const r1 = THREE.MathUtils.clamp(r0 + 1, 0, this.data.rows - 1);
    const cf = THREE.MathUtils.clamp(column - c0, 0, 1);
    const rf = THREE.MathUtils.clamp(row - r0, 0, 1);

    const elevation = (cx: number, ry: number) =>
      (this.data.elevations[ry * this.data.columns + cx] ?? this.data.baseZ) -
      this.data.baseZ;

    const north = THREE.MathUtils.lerp(elevation(c0, r0), elevation(c1, r0), cf);
    const south = THREE.MathUtils.lerp(elevation(c0, r1), elevation(c1, r1), cf);
    return THREE.MathUtils.lerp(north, south, rf);
  }
}
