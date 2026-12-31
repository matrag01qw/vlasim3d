import * as THREE from 'three';
import { geographicToGridAzimuth, type LocalOrigin } from '../geo/coords';
import type { TerrainLayer } from './terrain';

export interface GeoJsonFeature {
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: number[][][] | number[][][][];
  };
  properties?: Record<string, unknown>;
}

export interface BuildingGeoJson {
  type: 'FeatureCollection';
  features: GeoJsonFeature[];
}

interface RoofGeometry {
  surfaces: THREE.BufferGeometry;
  gables?: THREE.BufferGeometry;
}

function ringValues(ring: number[][]): [number, number][] {
  return ring.map(([x, z]) => [x, z]);
}

function colorValue(value: unknown): THREE.ColorRepresentation | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const color = value.trim();
  if (/^#[\da-f]{3,8}$/i.test(color) || /^0x[\da-f]{6}$/i.test(color)) {
    return color;
  }
  if (typeof CSS !== 'undefined' && CSS.supports('color', color)) return color;
  return undefined;
}

function mutedColor(value: THREE.ColorRepresentation): THREE.Color {
  const color = new THREE.Color(value);
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);
  return color.setHSL(hsl.h, hsl.s * 0.55, hsl.l);
}

function numericValue(value: unknown): number | undefined {
  if (typeof value !== 'number' && typeof value !== 'string') return undefined;
  const parsed = Number.parseFloat(String(value).replace(',', '.'));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function roofDirection(value: unknown): number | undefined {
  if (typeof value !== 'string') return undefined;
  const direction = value.trim().toLowerCase();
  const compass: Record<string, number> = {
    n: 0,
    nne: 22.5,
    ne: 45,
    ene: 67.5,
    e: 90,
    ese: 112.5,
    se: 135,
    sse: 157.5,
    s: 180,
    ssw: 202.5,
    sw: 225,
    wsw: 247.5,
    w: 270,
    wnw: 292.5,
    nw: 315,
    nnw: 337.5,
  };
  if (direction in compass) return compass[direction];
  const parsed = Number.parseFloat(direction.replace(',', '.'));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed % 360 : undefined;
}

function createPitchedRoof(
  ring: [number, number][],
  kind: string,
  rise: number,
  direction?: number,
): RoofGeometry | undefined {
  const points = ring.slice(0, -1);
  if (points.length < 4) return undefined;
  const area = Math.abs(
    points.reduce((sum, point, index) => {
      const next = points[(index + 1) % points.length];
      return sum + point[0] * next[1] - next[0] * point[1];
    }, 0) / 2,
  );
  const center = points.reduce(
    (sum, point) => [sum[0] + point[0] / points.length, sum[1] + point[1] / points.length],
    [0, 0],
  );
  // `direction` je síťový azimut spádu střechy (OSM roof:direction), hřeben je
  // na něj kolmý. Bez něj hřeben sleduje hlavní osu půdorysu.
  const axisAngle =
    direction === undefined
      ? (() => {
          const covariance = points.reduce(
            (sum, [x, z]) => {
              const dx = x - center[0];
              const dz = z - center[1];
              return [sum[0] + dx * dx, sum[1] + dx * dz, sum[2] + dz * dz];
            },
            [0, 0, 0],
          );
          return 0.5 * Math.atan2(2 * covariance[1], covariance[0] - covariance[2]);
        })()
      : THREE.MathUtils.degToRad(direction);
  let u: [number, number] = [Math.cos(axisAngle), Math.sin(axisAngle)];
  let v: [number, number] = [-u[1], u[0]];
  const projectedBounds = (axis: [number, number]) => {
    const values = points.map(
      ([x, z]) => (x - center[0]) * axis[0] + (z - center[1]) * axis[1],
    );
    return [Math.min(...values), Math.max(...values)] as const;
  };
  let [minAlong, maxAlong] = projectedBounds(u);
  let [minAcross, maxAcross] = projectedBounds(v);
  let length = maxAlong - minAlong;
  let width = maxAcross - minAcross;
  if (direction === undefined && width > length) {
    const oldU = u;
    u = v;
    v = [-oldU[0], -oldU[1]];
    [minAlong, maxAlong] = projectedBounds(u);
    [minAcross, maxAcross] = projectedBounds(v);
    length = maxAlong - minAlong;
    width = maxAcross - minAcross;
  }
  if (length <= 0 || width <= 0 || area / (length * width) < 0.72) {
    return undefined;
  }
  const halfWidth = (maxAcross - minAcross) / 2;
  const midpoint = (minAcross + maxAcross) / 2;
  const pointAt = (s: number, t: number, y = 0): [number, number, number] => [
    center[0] + u[0] * s + v[0] * (t + midpoint),
    y,
    center[1] + u[1] * s + v[1] * (t + midpoint),
  ];
  const surfaceVertices: number[] = [];
  const gableVertices: number[] = [];
  const triangle = (target: number[], a: number[], b: number[], c: number[]) => {
    target.push(...a, ...b, ...c);
  };
  const min = minAlong;
  const max = maxAlong;
  const left = pointAt(min, -halfWidth);
  const right = pointAt(max, -halfWidth);
  const ridgeLeft = pointAt(min, 0, rise);
  const ridgeRight = pointAt(max, 0, rise);
  const farLeft = pointAt(min, halfWidth);
  const farRight = pointAt(max, halfWidth);

  if (kind === 'gabled') {
    triangle(surfaceVertices, left, right, ridgeRight);
    triangle(surfaceVertices, left, ridgeRight, ridgeLeft);
    triangle(surfaceVertices, ridgeLeft, ridgeRight, farRight);
    triangle(surfaceVertices, ridgeLeft, farRight, farLeft);
    triangle(gableVertices, left, farLeft, ridgeLeft);
    triangle(gableVertices, right, ridgeRight, farRight);
  } else if (kind === 'hipped') {
    const inset = Math.min(halfWidth, (max - min) / 2);
    const shortLeft = pointAt(min + inset, 0, rise);
    const shortRight = pointAt(max - inset, 0, rise);
    triangle(surfaceVertices, left, right, shortRight);
    triangle(surfaceVertices, left, shortRight, shortLeft);
    triangle(surfaceVertices, shortLeft, shortRight, farRight);
    triangle(surfaceVertices, shortLeft, farRight, farLeft);
    triangle(surfaceVertices, left, farLeft, shortLeft);
    triangle(surfaceVertices, right, shortRight, farRight);
  } else if (kind === 'pyramidal') {
    const peak = pointAt((min + max) / 2, 0, rise);
    triangle(surfaceVertices, left, right, peak);
    triangle(surfaceVertices, right, farRight, peak);
    triangle(surfaceVertices, farRight, farLeft, peak);
    triangle(surfaceVertices, farLeft, left, peak);
  } else {
    return undefined;
  }

  const geometryFrom = (vertices: number[]) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(vertices, 3),
    );
    geometry.computeVertexNormals();
    return geometry;
  };
  return {
    surfaces: geometryFrom(surfaceVertices),
    ...(gableVertices.length ? { gables: geometryFrom(gableVertices) } : {}),
  };
}

export class BuildingsLayer {
  readonly group = new THREE.Group();

  constructor(
    data: BuildingGeoJson,
    terrain: TerrainLayer | null,
    hiddenBuildingIds: ReadonlySet<string> = new Set(),
    origin?: LocalOrigin,
  ) {
    data.features.forEach((feature) => {
      const id = feature.properties?.id;
      if (typeof id === 'string' && hiddenBuildingIds.has(id)) return;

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
        const properties = feature.properties ?? {};
        const totalHeight =
          numericValue(properties.height) ??
          (numericValue(properties.levels) ?? 2) * 3;
        const taggedShape =
          typeof properties['roof:shape'] === 'string'
            ? properties['roof:shape'].toLowerCase()
            : undefined;
        const shapeName =
          taggedShape ??
          (totalHeight <= 9 &&
          (numericValue(properties.height) !== undefined ||
            numericValue(properties.levels) !== undefined ||
            [
              'house',
              'detached',
              'semidetached_house',
              'bungalow',
              'cabin',
              'hut',
              'shed',
              'garage',
              'residential',
            ].includes(String(properties.building ?? '')))
            ? 'gabled'
            : 'flat');
        const normalizedShape =
          shapeName === 'half-hipped' || shapeName === 'mansard'
            ? 'hipped'
            : shapeName;
        const roofHeight =
          numericValue(properties['roof:height']) ??
          ((numericValue(properties['roof:levels']) ?? 0) * 3 ||
            (shapeName === 'flat' ? 0 : 2));
        const taggedDirection = roofDirection(properties['roof:direction']);
        const gridDirection =
          taggedDirection === undefined || !origin
            ? taggedDirection
            : geographicToGridAzimuth(taggedDirection, origin);
        const roof =
          polygon.length === 1
            ? createPitchedRoof(
                ringValues(outer),
                normalizedShape,
                Math.min(roofHeight, totalHeight * 0.6),
                gridDirection,
              )
            : undefined;
        const actualRoofHeight = roof
          ? Math.min(roofHeight, totalHeight * 0.6)
          : 0;
        const wallHeight = Math.max(0.5, totalHeight - actualRoofHeight);

        const geometry = new THREE.ExtrudeGeometry(shape, {
          depth: wallHeight,
          bevelEnabled: false,
        });
        geometry.rotateX(Math.PI / 2);

        const roofColor =
          colorValue(properties['roof:colour']) ??
          colorValue(properties.roofColor) ??
          0xb9aa92;
        const wallColor =
          colorValue(properties['building:colour']) ?? mutedColor(roofColor);
        const roofMaterial = new THREE.MeshStandardMaterial({
          color: roofColor,
          roughness: 0.86,
          side: THREE.DoubleSide,
        });
        const wallMaterial = new THREE.MeshStandardMaterial({
          color: wallColor,
          roughness: 0.86,
        });
        const mesh = new THREE.Mesh(
          geometry,
          roof ? [wallMaterial, wallMaterial] : [roofMaterial, wallMaterial],
        );
        mesh.position.y = baseHeight + wallHeight;
        mesh.userData.building = properties;
        this.group.add(mesh);

        if (roof) {
          const roofMesh = new THREE.Mesh(roof.surfaces, roofMaterial);
          roofMesh.position.y = baseHeight + wallHeight;
          this.group.add(roofMesh);
          if (roof.gables) {
            const gableMesh = new THREE.Mesh(roof.gables, wallMaterial);
            gableMesh.position.y = baseHeight + wallHeight;
            this.group.add(gableMesh);
          }
        }
      });
    });
  }
}
