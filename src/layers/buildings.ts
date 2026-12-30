import * as THREE from 'three';
import type { TerrainLayer } from './terrain';

interface GeoJsonFeature {
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: number[][][] | number[][][][];
  };
  properties?: Record<string, unknown>;
}

interface BuildingGeoJson {
  type: 'FeatureCollection';
  features: GeoJsonFeature[];
}

function ringValues(ring: number[][]): [number, number][] {
  return ring.map(([x, z]) => [x, z]);
}

export class BuildingsLayer {
  readonly group = new THREE.Group();

  constructor(
    data: BuildingGeoJson,
    terrain: TerrainLayer | null,
  ) {
    data.features.forEach((feature) => {
      const polygons =
        feature.geometry.type === 'Polygon'
          ? [feature.geometry.coordinates as number[][][]]
          : feature.geometry.coordinates as number[][][][];

      polygons.forEach((polygon) => {
        const outer = polygon[0];
        if (!outer || outer.length < 3) return;

        const shape = new THREE.Shape();
        ringValues(outer).forEach(([x, z], index) => {
          if (index === 0) shape.moveTo(x, z);
          else shape.lineTo(x, z);
        });

        polygon.slice(1).forEach((hole) => {
          const path = new THREE.Path();
          ringValues(hole).forEach(([x, z], index) => {
            if (index === 0) path.moveTo(x, z);
            else path.lineTo(x, z);
          });
          shape.holes.push(path);
        });

        const basePoints = ringValues(outer);
        const baseHeight = terrain
          ? Math.min(...basePoints.map(([x, z]) => terrain.heightAt(x, z)))
          : 0;
        const levels =
          typeof feature.properties?.levels === 'number'
            ? feature.properties.levels
            : typeof feature.properties?.levels === 'string'
              ? Number.parseInt(feature.properties.levels, 10)
              : 2;
        const height = Number.isFinite(levels) ? levels * 3 : 6;

        const geometry = new THREE.ExtrudeGeometry(shape, {
          depth: height,
          bevelEnabled: false,
        });
        geometry.rotateX(Math.PI / 2);

        const mesh = new THREE.Mesh(
          geometry,
          new THREE.MeshStandardMaterial({
            color: 0xb9aa92,
            roughness: 0.86,
          }),
        );
        mesh.position.y = baseHeight + height;
        mesh.userData.building = feature.properties ?? {};
        this.group.add(mesh);
      });
    });
  }
}
