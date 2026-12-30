import * as THREE from 'three';
import type { LocalOrigin } from '../geo/coords';
import type { BuildingGeoJson } from './buildings';
import type { TerrainLayer } from './terrain';

interface LandmarkWing {
  type: 'wing';
  name?: string;
  position: [number, number];
  length: number;
  width: number;
  wallHeight: number;
  roofHeight: number;
  roofShape: 'gabled' | 'flat';
  rotationDeg?: number;
  wallColor: string;
  roofColor: string;
  windowsPerSide?: number;
  windowRows?: number;
}

interface LandmarkTower {
  type: 'tower';
  name?: string;
  position: [number, number];
  radius: number;
  shaftHeight: number;
  upperHeight?: number;
  roofHeight: number;
  roofShape: 'conical' | 'dome';
  wallColor: string;
  roofColor: string;
  clockFaces?: boolean;
}

type LandmarkComponent = LandmarkWing | LandmarkTower;

interface LandmarkShell {
  buildingId: string;
  wallHeight: number;
  wallColor: string;
  roofColor: string;
}

interface LandmarkDefinition {
  id: string;
  name: string;
  anchorEpsg5514: [number, number];
  rotationDeg: number;
  hideBuildingIds: string[];
  shell?: LandmarkShell;
  components: LandmarkComponent[];
}

export interface LandmarkData {
  landmarks: LandmarkDefinition[];
}

function featurePolygons(
  feature: BuildingGeoJson['features'][number],
): number[][][][] {
  return feature.geometry.type === 'Polygon'
    ? [feature.geometry.coordinates as number[][][]]
    : feature.geometry.coordinates as number[][][][];
}

function toLandmarkCoordinates(
  x: number,
  z: number,
  anchorX: number,
  anchorZ: number,
  rotationDeg: number,
): [number, number] {
  const angle = THREE.MathUtils.degToRad(rotationDeg);
  const dx = x - anchorX;
  const dz = z - anchorZ;
  return [
    dx * Math.cos(angle) + dz * Math.sin(angle),
    -dx * Math.sin(angle) + dz * Math.cos(angle),
  ];
}

function material(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.88 });
}

function geometryFrom(vertices: number[]): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(vertices, 3),
  );
  geometry.computeVertexNormals();
  return geometry;
}

function addTriangle(
  vertices: number[],
  a: [number, number, number],
  b: [number, number, number],
  c: [number, number, number],
): void {
  vertices.push(...a, ...b, ...c);
}

function createWing(component: LandmarkWing): THREE.Group {
  const group = new THREE.Group();
  group.rotation.y = -THREE.MathUtils.degToRad(component.rotationDeg ?? 0);

  const wallMaterial = material(component.wallColor);
  const roofMaterial = material(component.roofColor);
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(
      component.length,
      component.wallHeight,
      component.width,
    ),
    wallMaterial,
  );
  body.position.y = component.wallHeight / 2;
  group.add(body);

  if (component.roofShape === 'gabled') {
    const halfLength = component.length / 2;
    const halfWidth = component.width / 2;
    const eave = component.wallHeight;
    const ridge = eave + component.roofHeight;
    const roofVertices: number[] = [];
    const gableVertices: number[] = [];

    for (const side of [-1, 1]) {
      addTriangle(
        roofVertices,
        [-halfLength, eave, side * halfWidth],
        [halfLength, eave, side * halfWidth],
        [halfLength, ridge, 0],
      );
      addTriangle(
        roofVertices,
        [-halfLength, eave, side * halfWidth],
        [halfLength, ridge, 0],
        [-halfLength, ridge, 0],
      );
    }
    for (const end of [-1, 1]) {
      addTriangle(
        gableVertices,
        [end * halfLength, eave, -halfWidth],
        [end * halfLength, eave, halfWidth],
        [end * halfLength, ridge, 0],
      );
    }

    const roof = new THREE.Mesh(geometryFrom(roofVertices), roofMaterial);
    roof.material.side = THREE.DoubleSide;
    group.add(roof);
    const gableMaterial = wallMaterial.clone();
    gableMaterial.side = THREE.DoubleSide;
    group.add(new THREE.Mesh(geometryFrom(gableVertices), gableMaterial));
  } else {
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(
        component.length,
        Math.max(0.3, component.roofHeight),
        component.width,
      ),
      roofMaterial,
    );
    roof.position.y = component.wallHeight + Math.max(0.3, component.roofHeight) / 2;
    group.add(roof);
  }

  const count = component.windowsPerSide ?? 0;
  const rows = component.windowRows ?? 1;
  if (count > 0 && rows > 0) {
    const windowMaterial = material('#51453b');
    const windowWidth = Math.min(0.75, component.length / (count * 2));
    const windowHeight = Math.min(1.25, component.wallHeight / (rows * 2.5));
    const spacing = component.length / (count + 1);

    for (const side of [-1, 1]) {
      for (let row = 0; row < rows; row += 1) {
        const y = component.wallHeight * (row + 1) / (rows + 1);
        for (let index = 0; index < count; index += 1) {
          const window = new THREE.Mesh(
            new THREE.BoxGeometry(windowWidth, windowHeight, 0.12),
            windowMaterial,
          );
          window.position.set(
            -component.length / 2 + spacing * (index + 1),
            y,
            side * (component.width / 2 + 0.045),
          );
          group.add(window);
        }
      }
    }
  }
  return group;
}

function addClockFaces(
  group: THREE.Group,
  radius: number,
  y: number,
): void {
  const rimMaterial = material('#453c32');
  const faceMaterial = material('#e8d9b5');
  const faces = [
    { position: [0, y, radius + 0.04] as const, rotation: 0 },
    { position: [0, y, -radius - 0.04] as const, rotation: Math.PI },
    { position: [radius + 0.04, y, 0] as const, rotation: Math.PI / 2 },
    { position: [-radius - 0.04, y, 0] as const, rotation: -Math.PI / 2 },
  ];

  faces.forEach(({ position, rotation }) => {
    const rim = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.42, 10),
      rimMaterial,
    );
    const face = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.34, 10),
      faceMaterial,
    );
    rim.position.set(position[0], position[1], position[2]);
    face.position.set(position[0], position[1], position[2]);
    rim.rotation.y = rotation;
    face.rotation.y = rotation;
    group.add(rim, face);
  });
}

function createTower(component: LandmarkTower): THREE.Group {
  const group = new THREE.Group();
  const wallMaterial = material(component.wallColor);
  const roofMaterial = material(component.roofColor);
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(
      component.radius,
      component.radius * 1.12,
      component.shaftHeight,
      10,
    ),
    wallMaterial,
  );
  shaft.position.y = component.shaftHeight / 2;
  group.add(shaft);

  const upperHeight = component.upperHeight ?? 0;
  const upperRadius = component.radius * 0.78;
  if (upperHeight > 0) {
    const upper = new THREE.Mesh(
      new THREE.CylinderGeometry(
        upperRadius,
        component.radius,
        upperHeight,
        10,
      ),
      wallMaterial,
    );
    upper.position.y = component.shaftHeight + upperHeight / 2;
    group.add(upper);
  }

  const roofBase = component.shaftHeight + upperHeight;
  const roof = component.roofShape === 'dome'
    ? new THREE.Mesh(
        new THREE.SphereGeometry(
          upperHeight > 0 ? upperRadius * 1.2 : component.radius * 1.2,
          10,
          5,
          0,
          Math.PI * 2,
          0,
          Math.PI / 2,
        ),
        roofMaterial,
      )
    : new THREE.Mesh(
        new THREE.ConeGeometry(component.radius * 1.2, component.roofHeight, 10),
        roofMaterial,
      );

  roof.position.y = component.roofShape === 'dome'
    ? roofBase
    : roofBase + component.roofHeight / 2;
  group.add(roof);

  if (component.clockFaces) {
    addClockFaces(
      group,
      upperRadius,
      component.shaftHeight + upperHeight * 0.55,
    );
  }
  return group;
}

function componentFootprint(
  component: LandmarkComponent,
): [number, number][] {
  if (component.type === 'tower') {
    const radius = component.radius * 1.12;
    return [
      [component.position[0] - radius, component.position[1] - radius],
      [component.position[0] + radius, component.position[1] - radius],
      [component.position[0] + radius, component.position[1] + radius],
      [component.position[0] - radius, component.position[1] + radius],
    ];
  }

  const angle = -THREE.MathUtils.degToRad(component.rotationDeg ?? 0);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([x, z]) => [
    component.position[0] + x * component.length / 2 * cos + z * component.width / 2 * sin,
    component.position[1] - x * component.length / 2 * sin + z * component.width / 2 * cos,
  ]);
}

export class LandmarksLayer {
  readonly group = new THREE.Group();
  readonly hiddenBuildingIds = new Set<string>();

  constructor(
    data: LandmarkData,
    buildings: BuildingGeoJson,
    origin: LocalOrigin,
    terrain: TerrainLayer | null,
  ) {
    const buildingsById = new Map(
      buildings.features.map((feature) => [
        feature.properties?.id,
        feature,
      ]),
    );

    data.landmarks.forEach((definition) => {
      const anchorX = definition.anchorEpsg5514[0] - origin.e;
      const anchorZ = -(definition.anchorEpsg5514[1] - origin.n);
      const landmark = new THREE.Group();
      landmark.name = definition.name;
      landmark.userData.landmarkId = definition.id;
      landmark.position.set(anchorX, 0, anchorZ);
      landmark.rotation.y = -THREE.MathUtils.degToRad(definition.rotationDeg);

      if (definition.shell) {
        const feature = buildingsById.get(definition.shell.buildingId);
        if (!feature) {
          throw new Error(
            `OSM půdorys ${definition.shell.buildingId} pro dominantu ${definition.id} nebyl nalezen.`,
          );
        }

        const polygons = featurePolygons(feature);
        const terrainSamples = polygons.flatMap((polygon) =>
          polygon[0].map(([x, z]) =>
            terrain ? terrain.heightAt(x, z) : 0,
          ),
        );
        const baseHeight = terrainSamples.length
          ? Math.min(...terrainSamples)
          : 0;
        const wallMaterial = material(definition.shell.wallColor);
        const roofMaterial = material(definition.shell.roofColor);

        polygons.forEach((polygon) => {
          const shape = new THREE.Shape();
          polygon[0].forEach(([x, z], index) => {
            const [localX, localZ] = toLandmarkCoordinates(
              x,
              z,
              anchorX,
              anchorZ,
              definition.rotationDeg,
            );
            if (index === 0) shape.moveTo(localX, localZ);
            else shape.lineTo(localX, localZ);
          });
          polygon.slice(1).forEach((ring) => {
            const hole = new THREE.Path();
            ring.forEach(([x, z], index) => {
              const [localX, localZ] = toLandmarkCoordinates(
                x,
                z,
                anchorX,
                anchorZ,
                definition.rotationDeg,
              );
              if (index === 0) hole.moveTo(localX, localZ);
              else hole.lineTo(localX, localZ);
            });
            shape.holes.push(hole);
          });

          const geometry = new THREE.ExtrudeGeometry(shape, {
            depth: definition.shell?.wallHeight ?? 0,
            bevelEnabled: false,
          });
          geometry.rotateX(Math.PI / 2);
          const shell = new THREE.Mesh(geometry, [roofMaterial, wallMaterial]);
          shell.name = `${definition.name} – půdorysný plášť`;
          shell.position.y =
            baseHeight + (definition.shell?.wallHeight ?? 0) - 0.03;
          landmark.add(shell);
        });

        this.hiddenBuildingIds.add(definition.shell.buildingId);
      }

      definition.components.forEach((component) => {
        const part = component.type === 'wing'
          ? createWing(component)
          : createTower(component);
        part.name = component.name ?? component.type;
        const footprint = componentFootprint(component).map(([x, z]) => {
          const worldOffset = new THREE.Vector3(x, 0, z).applyAxisAngle(
            new THREE.Vector3(0, 1, 0),
            -THREE.MathUtils.degToRad(definition.rotationDeg),
          );
          return terrain
            ? terrain.heightAt(anchorX + worldOffset.x, anchorZ + worldOffset.z)
            : 0;
        });
        part.position.set(
          component.position[0],
          footprint.length ? Math.min(...footprint) : 0,
          component.position[1],
        );
        if (component.type === 'wing' && component.rotationDeg) {
          part.rotation.y = -THREE.MathUtils.degToRad(component.rotationDeg);
        }
        landmark.add(part);
      });

      definition.hideBuildingIds.forEach((id) =>
        this.hiddenBuildingIds.add(id),
      );
      this.group.add(landmark);
    });
  }
}
