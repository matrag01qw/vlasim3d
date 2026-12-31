import * as THREE from 'three';
import type { LocalOrigin } from '../geo/coords';
import type { TerrainLayer } from './terrain';

/** Posun od kotvy dominanty v metrech: [na východ, na sever]. */
type Offset = [number, number];

interface LandmarkStyle {
  wallColor?: string;
  roofColor?: string;
  windowColor?: string;
  roofPitchDeg?: number;
  eaveOverhang?: number;
  /** Barva šambrán kolem oken a dveří; prázdná = bez rámů. */
  frameColor?: string;
  frameWidth?: number;
}

interface LandmarkWing extends LandmarkStyle {
  type: 'wing';
  name: string;
  from: Offset;
  to: Offset;
  width: number;
  wallHeight: number;
  roof?: 'hipped' | 'gabled' | 'flat';
  floors?: number;
  windowSpacing?: number;
  dormers?: number;
  baseOffset?: number;
  /** Průjezd s lomeným obloukem na obou čelech křídla (konce osy from/to). */
  passage?: { width: number; height: number };
  /** Konec `to` uzavřený třemi stranami osmiúhelníku (závěr kněžiště). */
  apse?: boolean;
  /** Stupňovitý štít na zvoleném konci sedlové střechy. */
  steppedGable?: { end: 'from' | 'to'; steps: number };
  /** Jednotlivě umístěná okna a dveře na stěnách obdélníkového křídla. */
  windows?: WindowRow[];
  bay?: CurvedBay;
  /** Barevné pásy (sokl, římsy) kolem křídla; výšky od paty křídla. */
  trims?: { bottom: number; height: number; color: string }[];
  portico?: Portico;
  sign?: Sign;
  slabs?: FacadeSlab[];
  /** Jedno zaoblené nároží; křídlo pak nemá jiný tvar než valbu nebo rovnou střechu. */
  rounded?: RoundedCorner;
  /** Vykonzolované patro: stěny začínají až u paty křídla, ne u terénu. */
  elevated?: boolean;
}

interface RoundedCorner {
  end: 'from' | 'to';
  side: 'left' | 'right';
  radius: number;
  /** Čelo ukončené štítem místo valby. */
  gableEnd?: 'from' | 'to';
  /** Řady oken rozmístěných po oblouku; `sill` je od paty křídla. */
  windows?: { count: number; width: number; height: number; sill: number; color?: string }[];
  /** Půlkruhové schody před středem oblouku; `radius` patří nejvyššímu stupni. */
  steps?: { count: number; rise: number; tread: number; radius: number; color: string };
}

/**
 * Tenké kvádry na stěnách (lizény, ostění, stříška) nebo na střeše (kolektory);
 * `at` a `side` se zadávají jako u oken, `bottom` je od paty křídla.
 */
interface FacadeSlab {
  side: WindowRow['side'];
  at: number[];
  width: number;
  height: number;
  bottom: number;
  color: string;
  /** Tloušťka; polovina vyčnívá před stěnu. */
  depth?: number;
  /** Odsazení dovnitř od stěny. */
  setback?: number;
  /** Náklon od svislice směrem dovnitř. */
  tiltDeg?: number;
}

/** Sloupový portikus s balkonem před čelem křídla. */
interface Portico {
  end: 'from' | 'to';
  width: number;
  depth: number;
  height: number;
  columns: number;
  color: string;
}

/** Nápis na čele křídla; `bottom` je od paty křídla. */
interface Sign {
  end: 'from' | 'to';
  text: string;
  bottom: number;
  width: number;
  height: number;
  /** Barvy tabulky a písma; bez `background` žlutá cedule. */
  background?: string;
  textColor?: string;
}

interface WindowRow {
  /** `left`/`right` jsou podélné stěny při pohledu od `from` k `to`. */
  side: 'left' | 'right' | 'from' | 'to';
  /** Středy oken v metrech od začátku stěny (čela se měří zleva doprava). */
  at: number[];
  width: number;
  height: number;
  sill: number;
  arched?: boolean;
  color?: string;
}

/** Oblý rizalit na čele křídla; výšky jsou od paty křídla. */
interface CurvedBay {
  end: 'from' | 'to';
  width: number;
  depth: number;
  bottom: number;
  top: number;
  windows: number;
  windowHeight: number;
  /** Výška středu kruhového okna ve štítu. */
  oculusHeight?: number;
}

interface TowerStage {
  height: number;
  radius: number;
  color?: string;
  cornice?: boolean;
  clockFaces?: boolean;
  floors?: number;
  windowsPerFloor?: number;
  /** Počet oken vedle sebe na jedné stěně. */
  windowsPerFace?: number;
  archedWindows?: boolean;
}

interface TowerRoof {
  /** `crenellated` = plochá střecha za cimbuřím; `height` je výška cimbuří. */
  shape: 'cone' | 'bell' | 'pyramid' | 'crenellated';
  /** Ciferníky ve vikýřích u paty střechy čtyřboké věže. */
  clockFaces?: boolean;
  height: number;
  radius: number;
  color?: string;
  lanternHeight?: number;
  lanternColor?: string;
  /** Zakončení lucerny; `onion` je cibulka. */
  capShape?: 'cone' | 'onion';
  spireHeight?: number;
  spireColor?: string;
  /** Poloměr ploché špičky jehlanu (krátký hřeben). */
  topRadius?: number;
  /** Rozteč dvou hrotnic s makovicemi místo jedné; kolmo na `facingDeg`. */
  finialSpacing?: number;
}

/** Dveře nebo okno na stěně věže; `angleDeg` je od `facingDeg`, `bottom` od paty. */
interface TowerOpening {
  angleDeg: number;
  bottom: number;
  width: number;
  height: number;
  color?: string;
  frameColor?: string;
  round?: boolean;
}

interface LandmarkTower extends LandmarkStyle {
  type: 'tower';
  name: string;
  position: Offset;
  segments?: number;
  facingDeg?: number;
  baseOffset?: number;
  bandColor?: string;
  bands?: number[];
  stages: TowerStage[];
  roof: TowerRoof;
  openings?: TowerOpening[];
  /** Ostré hrany i u věže s více než čtyřmi stěnami. */
  faceted?: boolean;
}

type LandmarkComponent = LandmarkWing | LandmarkTower;

interface LandmarkDefinition {
  id: string;
  name: string;
  anchorEpsg5514: [number, number];
  hideBuildingIds: string[];
  style?: LandmarkStyle;
  components: LandmarkComponent[];
}

export interface LandmarkData {
  landmarks: LandmarkDefinition[];
}

const DEFAULT_STYLE: Required<LandmarkStyle> = {
  wallColor: '#e6d6a6',
  roofColor: '#c4613d',
  windowColor: '#4a4540',
  roofPitchDeg: 45,
  eaveOverhang: 0.5,
  frameColor: '',
  frameWidth: 0.22,
};

/** Půdorys části dominanty ve scénických souřadnicích (x = východ, z = jih). */
interface Footprint {
  contains(x: number, z: number): boolean;
  corners: [number, number][];
  top: number;
  bottom?: number;
}

interface PlacedWing {
  start: THREE.Vector2;
  end: THREE.Vector2;
  axis: THREE.Vector2;
  normal: THREE.Vector2;
  length: number;
}

const materials = new Map<string, THREE.MeshStandardMaterial>();

function material(
  color: string,
  side: THREE.Side = THREE.FrontSide,
): THREE.MeshStandardMaterial {
  const key = `${color}|${side}`;
  let cached = materials.get(key);
  if (!cached) {
    cached = new THREE.MeshStandardMaterial({ color, roughness: 0.88, side });
    materials.set(key, cached);
  }
  return cached;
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

type Point3 = [number, number, number];

function pushTriangle(target: number[], a: Point3, b: Point3, c: Point3): void {
  target.push(...a, ...b, ...c);
}

/**
 * Střecha nad obdélníkem délky `length` (osa x) a šířky `width` (osa z),
 * v souřadnicích křídla s okapem ve výšce `eave`. Valby mají stejný sklon
 * jako hlavní plochy, takže se střechy sousedních křídel protínají
 * v přirozených nárožích a úžlabích.
 */
function createWingRoof(
  shape: 'hipped' | 'gabled',
  length: number,
  width: number,
  eave: number,
  pitchDeg: number,
  overhang: number,
): { roof: THREE.BufferGeometry; gables?: THREE.BufferGeometry } {
  const slope = Math.tan(THREE.MathUtils.degToRad(pitchDeg));
  const base = eave - overhang * slope;
  const halfLength = length / 2 + overhang;
  const halfWidth = width / 2 + overhang;
  const roof: number[] = [];

  if (shape === 'gabled') {
    const ridge = base + halfWidth * slope;
    for (const side of [-1, 1]) {
      pushTriangle(
        roof,
        [-halfLength, base, side * halfWidth],
        [halfLength, base, side * halfWidth],
        [halfLength, ridge, 0],
      );
      pushTriangle(
        roof,
        [-halfLength, base, side * halfWidth],
        [halfLength, ridge, 0],
        [-halfLength, ridge, 0],
      );
    }
    const gables: number[] = [];
    const gableTop = eave + (width / 2) * slope;
    for (const end of [-1, 1]) {
      pushTriangle(
        gables,
        [end * length / 2, eave, -width / 2],
        [end * length / 2, eave, width / 2],
        [end * length / 2, gableTop, 0],
      );
    }
    return { roof: geometryFrom(roof), gables: geometryFrom(gables) };
  }

  // Valbová střecha: hřeben vede podél delší strany.
  const swap = halfWidth > halfLength;
  const along = swap ? halfWidth : halfLength;
  const across = swap ? halfLength : halfWidth;
  const ridgeHalf = along - across;
  const ridge = base + across * slope;
  const point = (a: number, y: number, c: number): Point3 =>
    swap ? [c, y, a] : [a, y, c];

  for (const side of [-1, 1]) {
    pushTriangle(
      roof,
      point(-along, base, side * across),
      point(along, base, side * across),
      point(ridgeHalf, ridge, 0),
    );
    pushTriangle(
      roof,
      point(-along, base, side * across),
      point(ridgeHalf, ridge, 0),
      point(-ridgeHalf, ridge, 0),
    );
    pushTriangle(
      roof,
      point(side * along, base, -across),
      point(side * along, base, across),
      point(side * ridgeHalf, ridge, 0),
    );
  }
  return { roof: geometryFrom(roof) };
}

/**
 * Půdorys křídla s polygonálním závěrem v souřadnicích křídla (x podél osy,
 * z napříč): obdélník od `west`, na konci +x tři strany pravidelného
 * osmiúhelníku s poloměrem vepsané kružnice `half` a středem v `centerX`.
 */
function apseOutline(west: number, centerX: number, half: number): [number, number][] {
  const side = half * Math.tan(Math.PI / 8);
  return [
    [west, -half],
    [centerX + side, -half],
    [centerX + half, -side],
    [centerX + half, side],
    [centerX + side, half],
    [west, half],
  ];
}

function createApseWing(
  length: number,
  width: number,
  eave: number,
  bottom: number,
  pitchDeg: number,
  overhang: number,
): {
  walls: THREE.BufferGeometry;
  roof: THREE.BufferGeometry;
  gables: THREE.BufferGeometry;
} {
  const slope = Math.tan(THREE.MathUtils.degToRad(pitchDeg));
  const centerX = length / 2 - width / 2;

  const walls: number[] = [];
  const wallOutline = apseOutline(-length / 2, centerX, width / 2);
  wallOutline.forEach(([x, z], index) => {
    const [nextX, nextZ] = wallOutline[(index + 1) % wallOutline.length];
    pushTriangle(walls, [x, bottom, z], [nextX, bottom, nextZ], [nextX, eave, nextZ]);
    pushTriangle(walls, [x, bottom, z], [nextX, eave, nextZ], [x, eave, z]);
  });

  const half = width / 2 + overhang;
  const base = eave - overhang * slope;
  const west = -length / 2 - overhang;
  const points = apseOutline(west, centerX, half)
    .map(([x, z]): Point3 => [x, base, z]);
  const ridge = base + half * slope;
  const apex: Point3 = [centerX, ridge, 0];
  const westRidge: Point3 = [west, ridge, 0];
  const roof: number[] = [];
  pushTriangle(roof, points[0], points[1], apex);
  pushTriangle(roof, points[0], apex, westRidge);
  for (let index = 1; index < 4; index += 1) {
    pushTriangle(roof, points[index], points[index + 1], apex);
  }
  pushTriangle(roof, points[4], points[5], apex);
  pushTriangle(roof, points[5], westRidge, apex);

  const gables: number[] = [];
  pushTriangle(
    gables,
    [-length / 2, eave, -width / 2],
    [-length / 2, eave, width / 2],
    [-length / 2, eave + (width / 2) * slope, 0],
  );

  return {
    walls: geometryFrom(walls),
    roof: geometryFrom(roof),
    gables: geometryFrom(gables),
  };
}

/**
 * Obdélník s jedním zaobleným nárožím v souřadnicích křídla, na všech stranách
 * zvětšený o `grow`.
 */
function roundedOutline(
  length: number,
  width: number,
  rounded: RoundedCorner,
  grow: number,
): [number, number][] {
  const sx = rounded.end === 'to' ? 1 : -1;
  const sz = rounded.side === 'right' ? 1 : -1;
  const halfLength = length / 2 + grow;
  const halfWidth = width / 2 + grow;
  const radius = rounded.radius + grow;
  const arc = Array.from({ length: 13 }, (_, step): [number, number] => {
    const angle = (step / 12) * Math.PI / 2;
    return [
      halfLength - radius + radius * Math.cos(angle),
      halfWidth - radius + radius * Math.sin(angle),
    ];
  });
  const corners: [number, number][] = [
    [-halfLength, -halfWidth],
    [halfLength, -halfWidth],
    ...arc,
    [-halfLength, halfWidth],
  ];
  return corners.map(([x, z]) => [sx * x, sz * z]);
}

function outlineWalls(
  outline: [number, number][],
  bottom: number,
  top: number,
): number[] {
  const walls: number[] = [];
  outline.forEach(([x, z], index) => {
    const [nextX, nextZ] = outline[(index + 1) % outline.length];
    pushTriangle(walls, [x, bottom, z], [nextX, bottom, nextZ], [nextX, top, nextZ]);
    pushTriangle(walls, [x, bottom, z], [nextX, top, nextZ], [x, top, z]);
  });
  return walls;
}

/**
 * Stěny a valbová střecha nad obdélníkem se zaobleným nárožím: každý bod okapu
 * stoupá k nejbližšímu bodu hřebene, takže nad obloukem vznikne kuželová plocha.
 */
function createRoundedWing(
  length: number,
  width: number,
  rounded: RoundedCorner,
  eave: number,
  bottom: number,
  pitchDeg: number,
  overhang: number,
): {
  walls: THREE.BufferGeometry;
  roof: THREE.BufferGeometry;
  gables: THREE.BufferGeometry;
} {
  const wallOutline = roundedOutline(length, width, rounded, 0);
  const walls = outlineWalls(wallOutline, bottom, eave);
  // Spodní líc je vidět jen u vykonzolovaného patra.
  for (let index = 1; index < wallOutline.length - 1; index += 1) {
    const [a, b, c] = [wallOutline[0], wallOutline[index], wallOutline[index + 1]];
    pushTriangle(walls, [a[0], bottom, a[1]], [b[0], bottom, b[1]], [c[0], bottom, c[1]]);
  }

  const slope = Math.tan(THREE.MathUtils.degToRad(pitchDeg));
  const halfLength = length / 2 + overhang;
  const halfWidth = width / 2 + overhang;
  const run = Math.min(halfLength, halfWidth);
  const base = eave - overhang * slope;
  const top = base + run * slope;
  const { gableEnd } = rounded;
  const low = gableEnd === 'from' ? -halfLength : -halfLength + run;
  const high = gableEnd === 'to' ? halfLength : halfLength - run;
  const gableX = gableEnd === 'from' ? -halfLength : halfLength;

  const outline = roundedOutline(length, width, rounded, overhang);
  const ridge = ([x, z]: [number, number]): Point3 => [
    THREE.MathUtils.clamp(x, low, high),
    top,
    THREE.MathUtils.clamp(z, -halfWidth + run, halfWidth - run),
  ];
  const roof: number[] = [];
  outline.forEach((point, index) => {
    const next = outline[(index + 1) % outline.length];
    if (gableEnd && point[0] === gableX && next[0] === gableX) return;
    pushTriangle(roof, [point[0], base, point[1]], [next[0], base, next[1]], ridge(next));
    pushTriangle(roof, [point[0], base, point[1]], ridge(next), ridge(point));
  });

  const gables: number[] = [];
  if (gableEnd) {
    const x = Math.sign(gableX) * length / 2;
    const inner = halfWidth - run;
    pushTriangle(gables, [x, eave, -width / 2], [x, eave, width / 2], [x, top, inner]);
    pushTriangle(gables, [x, eave, -width / 2], [x, top, inner], [x, top, -inner]);
  }
  return {
    walls: geometryFrom(walls),
    roof: geometryFrom(roof),
    gables: geometryFrom(gables),
  };
}

/** Čtyřboké věži ponechá ostré hrany místo vyhlazeného stínování. */
function faceted(
  geometry: THREE.BufferGeometry,
  segments: number,
  force = false,
): THREE.BufferGeometry {
  if (segments > 4 && !force) return geometry;
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

function towerRoofGeometry(roof: TowerRoof, segments: number): THREE.BufferGeometry {
  if (roof.shape === 'cone') {
    return new THREE.ConeGeometry(roof.radius, roof.height, segments * 2)
      .translate(0, roof.height / 2, 0);
  }
  if (roof.shape === 'pyramid') {
    return new THREE.CylinderGeometry(
      roof.topRadius ?? 0,
      roof.radius,
      roof.height,
      segments,
      1,
      false,
      -Math.PI / segments,
    ).translate(0, roof.height / 2, 0);
  }
  // Barokní báň: vypouklá spodní část a zúžení pod lucernou.
  const neck = roof.radius * 0.24;
  const profile = [
    [roof.radius, 0],
    [roof.radius * 1.02, roof.height * 0.12],
    [roof.radius * 0.92, roof.height * 0.38],
    [roof.radius * 0.62, roof.height * 0.66],
    [roof.radius * 0.36, roof.height * 0.84],
    [neck, roof.height],
    [0, roof.height],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(profile, segments, -Math.PI / segments);
}

function compassToVector(bearingDeg: number): THREE.Vector2 {
  const angle = THREE.MathUtils.degToRad(bearingDeg);
  return new THREE.Vector2(Math.sin(angle), -Math.cos(angle));
}

export class LandmarksLayer {
  readonly group = new THREE.Group();
  readonly hiddenBuildingIds = new Set<string>();

  constructor(
    data: LandmarkData,
    origin: LocalOrigin,
    terrain: TerrainLayer | null,
  ) {
    data.landmarks.forEach((definition) => {
      const landmark = this.createLandmark(definition, origin, terrain);
      this.group.add(landmark);
      definition.hideBuildingIds.forEach((id) => this.hiddenBuildingIds.add(id));
    });
  }

  private createLandmark(
    definition: LandmarkDefinition,
    origin: LocalOrigin,
    terrain: TerrainLayer | null,
  ): THREE.Group {
    const style = { ...DEFAULT_STYLE, ...definition.style };
    const anchorX = definition.anchorEpsg5514[0] - origin.e;
    const anchorZ = -(definition.anchorEpsg5514[1] - origin.n);
    const toScene = ([east, north]: Offset) =>
      new THREE.Vector2(anchorX + east, anchorZ - north);
    const heightAt = (x: number, z: number) =>
      terrain ? terrain.heightAt(x, z) : 0;
    const ground = heightAt(anchorX, anchorZ);

    const landmark = new THREE.Group();
    landmark.name = definition.name;
    landmark.userData.landmarkId = definition.id;

    const footprints: Footprint[] = definition.components.map((component) => {
      const top = ground + (component.baseOffset ?? 0) + (
        component.type === 'wing'
          ? component.wallHeight
          : component.stages.reduce((sum, stage) => sum + stage.height, 0)
      );
      if (component.type === 'tower') {
        const center = toScene(component.position);
        const radius = Math.max(...component.stages.map((stage) => stage.radius));
        const corners = Array.from({ length: 8 }, (_, index) => {
          const angle = (index / 8) * Math.PI * 2;
          return [
            center.x + Math.cos(angle) * radius,
            center.y + Math.sin(angle) * radius,
          ] as [number, number];
        });
        return {
          top,
          corners,
          contains: (x, z) => Math.hypot(x - center.x, z - center.y) < radius - 0.05,
        };
      }
      const placed = placeWing(component, toScene);
      const halfWidth = component.width / 2;
      const corners: [number, number][] = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([along, across]) => {
        const point = placed.start.clone()
          .addScaledVector(placed.axis, along > 0 ? placed.length : 0)
          .addScaledVector(placed.normal, across * halfWidth);
        return [point.x, point.y];
      });
      return {
        top,
        bottom: component.elevated ? ground + (component.baseOffset ?? 0) : undefined,
        corners,
        contains: (x, z) => {
          const dx = x - placed.start.x;
          const dz = z - placed.start.y;
          const along = dx * placed.axis.x + dz * placed.axis.y;
          const across = dx * placed.normal.x + dz * placed.normal.y;
          return along > 0.05 && along < placed.length - 0.05 &&
            Math.abs(across) < halfWidth - 0.05;
        },
      };
    });

    const windowVertices = new Map<string, number[]>();
    const addWindow = (
      color: string,
      center: THREE.Vector2,
      tangent: THREE.Vector2,
      y: number,
      width: number,
      height: number,
      arched = false,
    ) => {
      const vertices = windowVertices.get(color) ?? [];
      windowVertices.set(color, vertices);
      const left = center.clone().addScaledVector(tangent, -width / 2);
      const right = center.clone().addScaledVector(tangent, width / 2);
      const bottom = y - height / 2;
      const radius = arched ? Math.min(width / 2, height) : 0;
      const top = y + height / 2 - radius;
      pushTriangle(vertices, [left.x, bottom, left.y], [right.x, bottom, right.y], [right.x, top, right.y]);
      pushTriangle(vertices, [left.x, bottom, left.y], [right.x, top, right.y], [left.x, top, left.y]);
      if (!arched) return;
      const arc = (step: number): Point3 => {
        const angle = (step / 10) * Math.PI;
        const point = center.clone().addScaledVector(tangent, Math.cos(angle) * width / 2);
        return [point.x, top + Math.sin(angle) * radius, point.y];
      };
      for (let step = 0; step < 10; step += 1) {
        pushTriangle(vertices, [center.x, top, center.y], arc(step), arc(step + 1));
      }
    };
    const windowHidden = (owner: number, point: THREE.Vector2, y: number) =>
      y - 0.9 < heightAt(point.x, point.y) + 0.3 ||
      footprints.some((footprint, index) =>
        index !== owner && footprint.contains(point.x, point.y) &&
        y < footprint.top + 0.5 && y > (footprint.bottom ?? -Infinity),
      );

    const occupiedByOther = (owner: number, point: THREE.Vector2) =>
      footprints.some((footprint, index) =>
        index !== owner && footprint.contains(point.x, point.y),
      );

    definition.components.forEach((component, index) => {
      const footprint = footprints[index];
      const lowest = Math.min(
        ...footprint.corners.map(([x, z]) => heightAt(x, z)),
      ) - 0.6;
      const base = ground + (component.baseOffset ?? 0);
      const componentStyle = { ...style, ...component };
      const windowSink: WindowSink = (point, tangent, y, width, height, options = {}) => {
        if (!windowHidden(index, point, y)) {
          const color = options.color ?? componentStyle.windowColor;
          addWindow(color, point, tangent, y, width, height, options.arched);
          const frame = componentStyle.frameColor;
          if (!frame) return;
          const border = componentStyle.frameWidth;
          for (const side of [-1, 1]) {
            addWindow(frame, point, tangent, y + side * (height + border) / 2, width + 2 * border, border);
            const jamb = point.clone().addScaledVector(tangent, side * (width + border) / 2);
            addWindow(frame, jamb, tangent, y, border, height);
          }
        }
      };
      const part = component.type === 'wing'
        ? this.createWing(
            component,
            placeWing(component, toScene),
            componentStyle,
            base,
            lowest,
            windowSink,
            (point) => occupiedByOther(index, point),
          )
        : this.createTower(
            component,
            toScene(component.position),
            componentStyle,
            base,
            lowest,
            windowSink,
          );
      part.name = component.name;
      landmark.add(part);
    });

    windowVertices.forEach((vertices, color) => {
      const windows = new THREE.Mesh(
        geometryFrom(vertices),
        material(color, THREE.DoubleSide),
      );
      windows.name = `${definition.name} – okna`;
      landmark.add(windows);
    });
    return landmark;
  }

  private createWing(
    wing: LandmarkWing,
    placed: PlacedWing,
    style: Required<LandmarkStyle>,
    base: number,
    lowest: number,
    addWindow: WindowSink,
    occupied: (point: THREE.Vector2) => boolean,
  ): THREE.Group {
    const group = new THREE.Group();
    const center = placed.start.clone().addScaledVector(placed.axis, placed.length / 2);
    group.position.set(center.x, 0, center.y);
    group.rotation.y = Math.atan2(-placed.axis.y, placed.axis.x);

    const eave = base + wing.wallHeight;
    const roofShape = wing.roof ?? 'hipped';
    const apse = wing.apse
      ? createApseWing(
          placed.length,
          wing.width,
          eave,
          lowest,
          style.roofPitchDeg,
          style.eaveOverhang,
        )
      : undefined;
    const rounded = wing.rounded
      ? createRoundedWing(
          placed.length,
          wing.width,
          wing.rounded,
          eave,
          wing.elevated ? base : lowest,
          roofShape === 'flat' ? 0 : style.roofPitchDeg,
          roofShape === 'flat' ? 0 : style.eaveOverhang,
        )
      : undefined;
    if (apse) {
      group.add(new THREE.Mesh(apse.walls, material(style.wallColor, THREE.DoubleSide)));
    } else if (rounded) {
      group.add(new THREE.Mesh(rounded.walls, material(style.wallColor, THREE.DoubleSide)));
    } else {
      const bottom = wing.elevated ? base : lowest;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(placed.length, eave - bottom, wing.width),
        material(style.wallColor),
      );
      body.position.y = (eave + bottom) / 2;
      group.add(body);
    }

    if (apse) {
      group.add(new THREE.Mesh(apse.roof, material(style.roofColor, THREE.DoubleSide)));
      group.add(new THREE.Mesh(apse.gables, material(style.wallColor, THREE.DoubleSide)));
    } else if (rounded) {
      group.add(new THREE.Mesh(
        rounded.roof,
        material(roofShape === 'flat' ? style.wallColor : style.roofColor, THREE.DoubleSide),
      ));
      group.add(new THREE.Mesh(rounded.gables, material(style.wallColor, THREE.DoubleSide)));
      this.addCornerWindows(wing.rounded!, placed, wing.width, base, addWindow);
      this.addCornerSteps(group, wing.rounded!, placed.length, wing.width, base, lowest);
    } else if (roofShape === 'flat') {
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(placed.length + 0.4, 0.4, wing.width + 0.4),
        material(style.roofColor),
      );
      slab.position.y = eave + 0.2;
      group.add(slab);
    } else {
      const roof = createWingRoof(
        roofShape,
        placed.length,
        wing.width,
        eave,
        style.roofPitchDeg,
        style.eaveOverhang,
      );
      group.add(new THREE.Mesh(roof.roof, material(style.roofColor, THREE.DoubleSide)));
      if (roof.gables) {
        group.add(new THREE.Mesh(roof.gables, material(style.wallColor, THREE.DoubleSide)));
      }
      this.addDormers(group, wing, placed, style, roofShape, eave, addWindow, occupied);
    }
    if (wing.steppedGable) {
      this.addSteppedGable(group, wing, placed.length, style, eave);
    }
    if (wing.bay) {
      this.addBay(group, wing.bay, placed, style, base, addWindow);
    }
    this.addWindowRows(wing, placed, base, addWindow);
    this.addSlabs(group, wing, placed.length, base);
    (wing.trims ?? []).forEach((trim) => {
      const bottom = base + trim.bottom;
      const band = wing.rounded
        ? new THREE.Mesh(
            geometryFrom(outlineWalls(
              roundedOutline(placed.length, wing.width, wing.rounded, 0.04),
              bottom,
              bottom + trim.height,
            )),
            material(trim.color, THREE.DoubleSide),
          )
        : new THREE.Mesh(
            new THREE.BoxGeometry(placed.length + 0.08, trim.height, wing.width + 0.08),
            material(trim.color),
          );
      if (!wing.rounded) band.position.y = bottom + trim.height / 2;
      group.add(band);
    });
    if (wing.portico) {
      this.addPortico(group, wing.portico, placed.length, base, lowest);
    }
    if (wing.sign) {
      this.addSign(group, wing.sign, placed.length, base);
    }

    const floors = wing.floors ?? 0;
    if (wing.passage) {
      const halfPassage = wing.passage.width / 2;
      const apex = base + wing.passage.height;
      const spring = apex - halfPassage * 1.3;
      const arch = new THREE.Shape();
      arch.moveTo(-halfPassage, lowest - base);
      arch.lineTo(-halfPassage, spring - base);
      arch.quadraticCurveTo(-halfPassage, apex - base - 0.3, 0, apex - base);
      arch.quadraticCurveTo(halfPassage, apex - base - 0.3, halfPassage, spring - base);
      arch.lineTo(halfPassage, lowest - base);
      arch.closePath();
      const archGeometry = new THREE.ShapeGeometry(arch, 8);
      for (const end of [-1, 1]) {
        const opening = new THREE.Mesh(archGeometry, material('#2f2a26', THREE.DoubleSide));
        opening.position.set(end * (placed.length / 2 + 0.06), base, 0);
        opening.rotation.y = end * Math.PI / 2;
        group.add(opening);
      }
    }
    if (floors > 0) {
      const spacing = wing.windowSpacing ?? 3.6;
      const floorHeight = wing.wallHeight / floors;
      const windowHeight = Math.min(1.9, floorHeight * 0.46);
      const facades: Facade[] = wing.apse
        ? apseFacades(placed, wing.width / 2)
        : Object.values(wingFacades(placed, wing.width));
      facades.forEach(([origin, tangent, outward, facadeLength]) => {
        const count = Math.floor(facadeLength / spacing);
        for (let column = 0; column < count; column += 1) {
          const point = origin.clone()
            .addScaledVector(tangent, (column + 0.5) * facadeLength / count)
            .addScaledVector(outward, 0.06);
          for (let floor = 0; floor < floors; floor += 1) {
            addWindow(
              point,
              tangent,
              base + floorHeight * (floor + 0.52),
              1.1,
              windowHeight,
            );
          }
        }
      });
    }
    return group;
  }

  private addWindowRows(
    wing: LandmarkWing,
    placed: PlacedWing,
    base: number,
    addWindow: WindowSink,
  ): void {
    const facades = wingFacades(placed, wing.width);
    (wing.windows ?? []).forEach((row) => {
      const [origin, tangent, outward] = facades[row.side];
      row.at.forEach((distance) => {
        const point = origin.clone()
          .addScaledVector(tangent, distance)
          .addScaledVector(outward, 0.06);
        addWindow(point, tangent, base + row.sill + row.height / 2, row.width, row.height, row);
      });
    });
  }

  private addSlabs(
    group: THREE.Group,
    wing: LandmarkWing,
    length: number,
    base: number,
  ): void {
    (wing.slabs ?? []).forEach((slab) => {
      // Natočení, při kterém osa +z kvádru míří ven ze stěny.
      const yaw = { right: 0, left: Math.PI, to: Math.PI / 2, from: -Math.PI / 2 }[slab.side];
      const tilt = THREE.MathUtils.degToRad(slab.tiltDeg ?? 0);
      const inward = (slab.setback ?? 0) + (slab.height / 2) * Math.sin(tilt);
      const geometry = new THREE.BoxGeometry(slab.width, slab.height, slab.depth ?? 0.1);
      slab.at.forEach((distance) => {
        const [x, z] = slab.side === 'left' || slab.side === 'right'
          ? [distance - length / 2, (slab.side === 'left' ? -1 : 1) * wing.width / 2]
          : [(slab.side === 'from' ? -1 : 1) * length / 2, distance - wing.width / 2];
        const mesh = new THREE.Mesh(geometry, material(slab.color));
        mesh.position.set(
          x - Math.sin(yaw) * inward,
          base + slab.bottom + (slab.height / 2) * Math.cos(tilt),
          z - Math.cos(yaw) * inward,
        );
        mesh.rotation.set(-tilt, yaw, 0, 'YXZ');
        group.add(mesh);
      });
    });
  }

  private addCornerWindows(
    rounded: RoundedCorner,
    placed: PlacedWing,
    width: number,
    base: number,
    addWindow: WindowSink,
  ): void {
    const sx = rounded.end === 'to' ? 1 : -1;
    const sz = rounded.side === 'right' ? 1 : -1;
    const center = placed.start.clone().addScaledVector(placed.axis, placed.length / 2);
    const radius = rounded.radius;
    (rounded.windows ?? []).forEach((row) => {
      for (let index = 0; index < row.count; index += 1) {
        const angle = ((index + 0.5) / row.count) * Math.PI / 2;
        const x = sx * (placed.length / 2 - radius + (radius + 0.06) * Math.cos(angle));
        const z = sz * (width / 2 - radius + (radius + 0.06) * Math.sin(angle));
        const point = center.clone()
          .addScaledVector(placed.axis, x)
          .addScaledVector(placed.normal, z);
        const tangent = placed.axis.clone().multiplyScalar(-sx * Math.sin(angle))
          .addScaledVector(placed.normal, sz * Math.cos(angle));
        addWindow(point, tangent, base + row.sill + row.height / 2, row.width, row.height, row);
      }
    });
  }

  private addCornerSteps(
    group: THREE.Group,
    rounded: RoundedCorner,
    length: number,
    width: number,
    base: number,
    lowest: number,
  ): void {
    if (!rounded.steps) return;
    const { count, rise, tread, radius, color } = rounded.steps;
    const sx = rounded.end === 'to' ? 1 : -1;
    const sz = rounded.side === 'right' ? 1 : -1;
    const reach = rounded.radius * Math.SQRT1_2;
    const x = sx * (length / 2 - rounded.radius + reach);
    const z = sz * (width / 2 - rounded.radius + reach);
    // O něco víc než půlkruh, aby konce stupňů dosedly na oblou stěnu.
    const arc = Math.PI * 1.3;
    for (let index = 0; index < count; index += 1) {
      const top = base + rise * (count - index);
      const stepRadius = radius + index * tread;
      const step = new THREE.Mesh(
        new THREE.CylinderGeometry(
          stepRadius,
          stepRadius,
          top - lowest,
          20,
          1,
          false,
          Math.atan2(sx, sz) - arc / 2,
          arc,
        ),
        material(color, THREE.DoubleSide),
      );
      step.position.set(x, (top + lowest) / 2, z);
      group.add(step);
    }
  }

  private addBay(
    group: THREE.Group,
    bay: CurvedBay,
    placed: PlacedWing,
    style: Required<LandmarkStyle>,
    base: number,
    addWindow: WindowSink,
  ): void {
    const direction = bay.end === 'from' ? -1 : 1;
    const radius = (bay.width ** 2 / 4 + bay.depth ** 2) / (2 * bay.depth);
    const half = Math.asin(bay.width / 2 / radius);
    const centerX = direction * (placed.length / 2 + bay.depth - radius);
    const middle = direction * Math.PI / 2;

    const arc = (arcRadius: number, height: number, y: number, open: boolean) => {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(
          arcRadius,
          arcRadius,
          height,
          12,
          1,
          open,
          middle - half,
          2 * half,
        ),
        material(style.wallColor, THREE.DoubleSide),
      );
      mesh.position.set(centerX, y, 0);
      group.add(mesh);
    };
    arc(radius, bay.top - bay.bottom, base + (bay.top + bay.bottom) / 2, true);
    arc(radius + 0.2, 0.3, base + bay.top, false);

    const center = placed.start.clone().addScaledVector(placed.axis, placed.length / 2);
    const width = (2 * half * radius / bay.windows) * 0.55;
    for (let index = 0; index < bay.windows; index += 1) {
      const angle = middle - half + ((index + 0.5) * 2 * half) / bay.windows;
      const point = center.clone()
        .addScaledVector(placed.axis, centerX + (radius + 0.06) * Math.sin(angle))
        .addScaledVector(placed.normal, (radius + 0.06) * Math.cos(angle));
      const tangent = placed.axis.clone().multiplyScalar(Math.cos(angle))
        .addScaledVector(placed.normal, -Math.sin(angle));
      addWindow(point, tangent, base + bay.bottom + 0.3 + bay.windowHeight / 2, width, bay.windowHeight);
    }

    if (bay.oculusHeight) {
      const oculus = new THREE.Mesh(
        new THREE.CircleGeometry(0.5, 16),
        material(style.windowColor),
      );
      oculus.position.set(direction * (placed.length / 2 + 0.05), base + bay.oculusHeight, 0);
      oculus.rotation.y = middle;
      group.add(oculus);
    }
  }

  private addPortico(
    group: THREE.Group,
    portico: Portico,
    length: number,
    base: number,
    lowest: number,
  ): void {
    const direction = portico.end === 'from' ? -1 : 1;
    const { width, depth, columns, color } = portico;
    const top = base + portico.height;
    const box = (
      size: [number, number, number],
      outward: number,
      y: number,
      across: number,
      boxColor: string,
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material(boxColor));
      mesh.position.set(direction * (length / 2 + outward), y, across);
      group.add(mesh);
    };
    box([depth, 0.45, width], depth / 2, top, 0, color);

    for (let index = 0; index < columns; index += 1) {
      const column = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, top - lowest, 10),
        material(color),
      );
      column.position.set(
        direction * (length / 2 + depth - 0.35),
        (top + lowest) / 2,
        (index / (columns - 1) - 0.5) * (width - 0.6),
      );
      group.add(column);
    }

    const railColor = '#2e2b29';
    const rail = top + 1.2;
    box([0.08, 0.08, width], depth, rail, 0, railColor);
    for (const side of [-1, 1]) {
      box([depth, 0.08, 0.08], depth / 2, rail, side * width / 2, railColor);
    }
    const posts = Math.round(width / 0.4);
    for (let index = 0; index <= posts; index += 1) {
      box([0.06, 1, 0.06], depth, top + 0.7, (index / posts - 0.5) * width, railColor);
    }
  }

  private addSign(
    group: THREE.Group,
    sign: Sign,
    length: number,
    base: number,
  ): void {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = Math.round((512 * sign.height) / sign.width);
    const context = canvas.getContext('2d')!;
    context.fillStyle = sign.background ?? '#f4f1dc';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = sign.background ?? '#e9cf35';
    context.fillRect(14, 14, canvas.width - 28, canvas.height - 28);
    context.fillStyle = sign.textColor ?? '#2e241c';
    context.font = `bold ${Math.round(canvas.height * 0.62)}px Georgia, serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(sign.text, canvas.width / 2, canvas.height * 0.54, canvas.width - 48);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(sign.width, sign.height),
      new THREE.MeshStandardMaterial({ map: texture, roughness: 0.88 }),
    );
    const direction = sign.end === 'from' ? -1 : 1;
    plate.position.set(
      direction * (length / 2 + 0.08),
      base + sign.bottom + sign.height / 2,
      0,
    );
    plate.rotation.y = direction * Math.PI / 2;
    group.add(plate);
  }

  /** Štít ze stupňů, které zakrývají trojúhelník sedlové střechy. */
  private addSteppedGable(
    group: THREE.Group,
    wing: LandmarkWing,
    length: number,
    style: Required<LandmarkStyle>,
    eave: number,
  ): void {
    const { end, steps } = wing.steppedGable!;
    const slope = Math.tan(THREE.MathUtils.degToRad(style.roofPitchDeg));
    const stepHeight = (wing.width / 2) * slope / steps;
    const thickness = style.eaveOverhang + 0.6;
    const x = (end === 'from' ? -1 : 1) *
      (length / 2 + style.eaveOverhang + 0.1 - thickness / 2);
    let bottom = eave - style.eaveOverhang * slope;
    for (let index = 0; index < steps; index += 1) {
      const top = eave + (index + 1) * stepHeight + 0.4;
      const width = wing.width * (1 - index / steps) + 2 * style.eaveOverhang;
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(thickness, top - bottom, width),
        material(style.wallColor),
      );
      step.position.set(x, (top + bottom) / 2, 0);
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(thickness + 0.2, 0.2, width + 0.2),
        material(style.roofColor),
      );
      cap.position.set(x, top + 0.1, 0);
      group.add(step, cap);
      bottom = top;
    }
  }

  /** Jednoduché sedlové vikýře v rovné části střechy, na obou podélných stranách. */
  private addDormers(
    group: THREE.Group,
    wing: LandmarkWing,
    placed: PlacedWing,
    style: Required<LandmarkStyle>,
    roofShape: 'hipped' | 'gabled',
    eave: number,
    addWindow: WindowSink,
    occupied: (point: THREE.Vector2) => boolean,
  ): void {
    const count = wing.dormers ?? 0;
    if (count <= 0) return;

    const slope = Math.tan(THREE.MathUtils.degToRad(style.roofPitchDeg));
    const halfWidth = wing.width / 2;
    const setback = 1;
    const dormerWidth = 1.4;
    const frontHeight = 1.5;
    const bottom = eave + setback * slope;
    const top = bottom + frontHeight;
    const depth = frontHeight / slope + 0.3;
    const ridge = top + dormerWidth / 2 + 0.15;
    // U valby se plocha střechy směrem k hřebeni zkracuje podél nároží.
    const reach = placed.length / 2 - dormerWidth / 2 - 0.4 -
      (roofShape === 'hipped' ? setback + depth : 0);
    const fitting = Math.min(count, Math.floor((2 * reach) / (dormerWidth + 0.8)));
    if (fitting <= 0) return;
    const roofVertices: number[] = [];
    const gableVertices: number[] = [];
    const center = placed.start.clone().addScaledVector(placed.axis, placed.length / 2);

    for (const side of [-1, 1]) {
      const front = side * (halfWidth - setback);
      const back = front - side * depth;
      for (let index = 0; index < fitting; index += 1) {
        const x = -reach + ((index + 0.5) * 2 * reach) / fitting;
        const facePoint = center.clone()
          .addScaledVector(placed.axis, x)
          .addScaledVector(placed.normal, front);
        if (occupied(facePoint)) continue;

        const body = new THREE.Mesh(
          new THREE.BoxGeometry(dormerWidth, top - bottom + 0.4, depth),
          material(style.wallColor),
        );
        body.position.set(x, (top + bottom - 0.4) / 2, front - (side * depth) / 2);
        group.add(body);

        const eaveHalf = dormerWidth / 2 + 0.15;
        const eaveFront = front + side * 0.15;
        for (const edge of [-1, 1]) {
          pushTriangle(roofVertices, [x + edge * eaveHalf, top, eaveFront], [x + edge * eaveHalf, top, back], [x, ridge, back]);
          pushTriangle(roofVertices, [x + edge * eaveHalf, top, eaveFront], [x, ridge, back], [x, ridge, eaveFront]);
        }
        pushTriangle(
          gableVertices,
          [x - dormerWidth / 2, top, front],
          [x + dormerWidth / 2, top, front],
          [x, top + dormerWidth / 2, front],
        );
        addWindow(
          facePoint.clone().addScaledVector(placed.normal, side * 0.06),
          placed.axis,
          bottom + frontHeight * 0.5,
          0.8,
          1,
        );
      }
    }
    if (roofVertices.length) {
      group.add(new THREE.Mesh(geometryFrom(roofVertices), material(style.roofColor, THREE.DoubleSide)));
      group.add(new THREE.Mesh(geometryFrom(gableVertices), material(style.wallColor, THREE.DoubleSide)));
    }
  }

  private createTower(
    tower: LandmarkTower,
    center: THREE.Vector2,
    style: Required<LandmarkStyle>,
    base: number,
    lowest: number,
    addWindow: WindowSink,
  ): THREE.Group {
    const group = new THREE.Group();
    const segments = tower.segments ?? 12;
    const facing = compassToVector(tower.facingDeg ?? 0);
    group.position.set(center.x, 0, center.y);
    group.rotation.y = Math.atan2(facing.x, facing.y);
    const thetaStart = -Math.PI / segments;
    const bandMaterial = material(tower.bandColor ?? style.wallColor);

    let bottom = lowest;
    let level = base;
    tower.stages.forEach((stage) => {
      const top = level + stage.height;
      const shaft = new THREE.Mesh(
        faceted(new THREE.CylinderGeometry(
          stage.radius,
          stage.radius,
          top - bottom,
          segments,
          1,
          false,
          thetaStart,
        ), segments, tower.faceted),
        material(stage.color ?? style.wallColor),
      );
      shaft.position.y = (top + bottom) / 2;
      group.add(shaft);

      const ring = (y: number, radius: number) => {
        const band = new THREE.Mesh(
          faceted(
            new THREE.CylinderGeometry(radius, radius, 0.5, segments, 1, false, thetaStart),
            segments,
            tower.faceted,
          ),
          bandMaterial,
        );
        band.position.y = y;
        group.add(band);
      };
      if (stage.cornice) ring(top - 0.2, stage.radius + 0.3);
      (tower.bands ?? [])
        .filter((height) => base + height > level && base + height < top)
        .forEach((height) => ring(base + height, stage.radius + 0.15));

      const apothem = stage.radius * Math.cos(Math.PI / segments);
      if (stage.clockFaces) {
        for (let side = 0; side < 4; side += 1) {
          const angle = side * Math.PI / 2;
          const rim = new THREE.Mesh(new THREE.CircleGeometry(stage.radius * 0.36, 16), bandMaterial);
          const face = new THREE.Mesh(new THREE.CircleGeometry(stage.radius * 0.29, 16), material('#f1ead6'));
          rim.position.set(Math.sin(angle) * (apothem + 0.05), level + stage.height * 0.55, Math.cos(angle) * (apothem + 0.05));
          face.position.set(Math.sin(angle) * (apothem + 0.09), level + stage.height * 0.55, Math.cos(angle) * (apothem + 0.09));
          rim.rotation.y = angle;
          face.rotation.y = angle;
          group.add(rim, face);
        }
      }

      const floors = stage.floors ?? 0;
      const perFloor = stage.windowsPerFloor ?? 0;
      if (floors > 0 && perFloor > 0) {
        const floorHeight = stage.height / floors;
        const perFace = stage.windowsPerFace ?? 1;
        const spacing = 2 * stage.radius * Math.sin(Math.PI / segments) / (perFace + 0.6);
        const windowWidth = perFace > 1 ? Math.min(1, spacing * 0.7) : 1;
        for (let index = 0; index < perFloor; index += 1) {
          // Okno vždy na středu plošky mnohobokého pláště.
          const facet = Math.round(((index + 0.5) * segments) / perFloor) % segments;
          const angle = group.rotation.y + (facet / segments) * Math.PI * 2;
          const outward = new THREE.Vector2(Math.sin(angle), Math.cos(angle));
          const tangent = new THREE.Vector2(outward.y, -outward.x);
          const point = center.clone().addScaledVector(outward, apothem + 0.06);
          for (let floor = 0; floor < floors; floor += 1) {
            for (let column = 0; column < perFace; column += 1) {
              addWindow(
                point.clone().addScaledVector(tangent, (column - (perFace - 1) / 2) * spacing),
                tangent,
                level + floorHeight * (floor + 0.52),
                windowWidth,
                Math.min(1.7, floorHeight * 0.45),
                { arched: stage.archedWindows },
              );
            }
          }
        }
      }
      bottom = top;
      level = top;
    });

    const roofMaterial = material(tower.roof.color ?? style.roofColor, THREE.DoubleSide);
    if (tower.roof.shape === 'crenellated') {
      this.addBattlements(
        group,
        tower.roof,
        segments,
        level,
        material(tower.stages[tower.stages.length - 1].color ?? style.wallColor, THREE.DoubleSide),
        roofMaterial,
      );
    } else {
      const roof = new THREE.Mesh(
        faceted(towerRoofGeometry(tower.roof, segments), segments, tower.faceted),
        roofMaterial,
      );
      roof.position.y = level;
      group.add(roof);
    }
    if (tower.roof.clockFaces) {
      const apothem = tower.stages[tower.stages.length - 1].radius *
        Math.cos(Math.PI / segments);
      this.addRoofClocks(group, apothem, level, roofMaterial);
    }

    let tip = level + tower.roof.height;
    const lanternHeight = tower.roof.lanternHeight ?? 0;
    if (lanternHeight > 0) {
      const radius = tower.roof.radius * 0.26;
      const onion = tower.roof.capShape === 'onion';
      // Cibulka a její lucerna zůstávají oblé i na čtyřboké věži.
      const sides = onion ? Math.max(segments, 8) : segments;
      const lantern = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, lanternHeight, sides, 1, false, -Math.PI / sides),
        material(
          tower.roof.lanternColor ??
            tower.stages[tower.stages.length - 1].color ??
            style.wallColor,
        ),
      );
      lantern.position.y = tip + lanternHeight / 2;
      group.add(lantern);
      tip += lanternHeight;
      if (onion) {
        const profile = [
          [0, 0],
          [1.3, 0],
          [0.9, 0.2],
          [1.25, 0.55],
          [1.15, 0.9],
          [0.65, 1.2],
          [0.2, 1.45],
          [0, 1.6],
        ].map(([r, y]) => new THREE.Vector2(r * radius, y * radius));
        const cap = new THREE.Mesh(new THREE.LatheGeometry(profile, sides), roofMaterial);
        cap.position.y = tip;
        group.add(cap);
        tip += radius * 1.6;
      } else {
        const cap = new THREE.Mesh(
          new THREE.ConeGeometry(radius * 1.25, lanternHeight * 0.7, segments),
          roofMaterial,
        );
        cap.position.y = tip + lanternHeight * 0.35;
        group.add(cap);
        tip += lanternHeight * 0.7;
      }
    }
    const spireHeight = tower.roof.spireHeight ?? 0;
    if (spireHeight > 0) {
      const spacing = tower.roof.finialSpacing;
      const spireMaterial = material(tower.roof.spireColor ?? '#3b3a36');
      (spacing ? [-spacing / 2, spacing / 2] : [0]).forEach((x) => {
        const spire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.1, spireHeight, 6),
          spireMaterial,
        );
        spire.position.set(x, tip + spireHeight / 2, 0);
        group.add(spire);
        if (spacing) {
          const knob = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), spireMaterial);
          knob.position.set(x, tip + spireHeight * 0.7, 0);
          group.add(knob);
        }
      });
    }
    this.addTowerOpenings(group, tower, segments, base, style);
    return group;
  }

  private addTowerOpenings(
    group: THREE.Group,
    tower: LandmarkTower,
    segments: number,
    base: number,
    style: Required<LandmarkStyle>,
  ): void {
    (tower.openings ?? []).forEach((opening) => {
      const y = base + opening.bottom + opening.height / 2;
      let level = 0;
      const stage = tower.stages.find((candidate) => {
        level += candidate.height;
        return opening.bottom < level;
      }) ?? tower.stages[tower.stages.length - 1];
      const apothem = stage.radius * Math.cos(Math.PI / segments);
      const angle = THREE.MathUtils.degToRad(opening.angleDeg);
      const add = (grow: number, color: string, offset: number) => {
        const geometry = opening.round
          ? new THREE.CircleGeometry(opening.width / 2 + grow, 20)
          : new THREE.PlaneGeometry(opening.width + 2 * grow, opening.height + 2 * grow);
        const mesh = new THREE.Mesh(geometry, material(color));
        mesh.position.set(
          Math.sin(angle) * (apothem + offset),
          y,
          Math.cos(angle) * (apothem + offset),
        );
        mesh.rotation.y = angle;
        group.add(mesh);
      };
      if (opening.frameColor) add(0.14, opening.frameColor, 0.04);
      add(0, opening.color ?? style.windowColor, 0.07);
    });
  }

  private addRoofClocks(
    group: THREE.Group,
    apothem: number,
    level: number,
    roofMaterial: THREE.MeshStandardMaterial,
  ): void {
    const radius = apothem * 0.46;
    const depth = apothem * 0.6;
    const front = apothem + 0.25;
    for (let side = 0; side < 4; side += 1) {
      const clock = new THREE.Group();
      clock.rotation.y = side * Math.PI / 2;
      const dormer = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, depth, 20).rotateX(Math.PI / 2),
        roofMaterial,
      );
      dormer.position.set(0, level + radius, front - depth / 2);
      const rim = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.86, 20), material('#e9e2cf'));
      rim.position.set(0, level + radius, front + 0.03);
      const face = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.7, 20), material('#2f2d2b'));
      face.position.set(0, level + radius, front + 0.06);
      clock.add(dormer, rim, face);
      group.add(clock);
    }
  }

  /** Plochá střecha věže obehnaná stylizovaným cimbuřím (zídka a zuby). */
  private addBattlements(
    group: THREE.Group,
    roof: TowerRoof,
    segments: number,
    level: number,
    wallMaterial: THREE.MeshStandardMaterial,
    roofMaterial: THREE.MeshStandardMaterial,
  ): void {
    const thetaStart = -Math.PI / segments;
    const parapetHeight = roof.height * 0.6;
    const parapet = new THREE.Mesh(
      new THREE.CylinderGeometry(
        roof.radius,
        roof.radius,
        parapetHeight,
        segments,
        1,
        true,
        thetaStart,
      ),
      wallMaterial,
    );
    parapet.position.y = level + parapetHeight / 2;
    group.add(parapet);

    const deck = new THREE.Mesh(new THREE.CircleGeometry(roof.radius, segments, thetaStart), roofMaterial);
    deck.rotation.x = -Math.PI / 2;
    deck.position.y = level + 0.15;
    group.add(deck);

    const merlonHeight = roof.height - parapetHeight;
    const apothem = roof.radius * Math.cos(Math.PI / segments);
    const facetWidth = 2 * roof.radius * Math.sin(Math.PI / segments);
    for (let facet = 0; facet < segments; facet += 2) {
      const angle = (facet / segments) * Math.PI * 2;
      const merlon = new THREE.Mesh(
        new THREE.BoxGeometry(facetWidth, merlonHeight, 0.3),
        wallMaterial,
      );
      merlon.position.set(
        Math.sin(angle) * (apothem - 0.15),
        level + parapetHeight + merlonHeight / 2,
        Math.cos(angle) * (apothem - 0.15),
      );
      merlon.rotation.y = angle;
      group.add(merlon);
    }
  }
}

/** Líc fasády: počátek, směr, vnější normála a délka. */
type Facade = [THREE.Vector2, THREE.Vector2, THREE.Vector2, number];

function apseFacades(placed: PlacedWing, halfWidth: number): Facade[] {
  const middle = placed.start.clone().addScaledVector(placed.axis, placed.length / 2);
  const outline = apseOutline(
    -placed.length / 2,
    placed.length / 2 - halfWidth,
    halfWidth,
  ).map(([x, z]) =>
    middle.clone()
      .addScaledVector(placed.axis, x)
      .addScaledVector(placed.normal, z),
  );
  return outline.map((from, index): Facade => {
    const edge = outline[(index + 1) % outline.length].clone().sub(from);
    const length = edge.length();
    const tangent = edge.divideScalar(length);
    return [from, tangent, new THREE.Vector2(tangent.y, -tangent.x), length];
  });
}

function wingFacades(
  placed: PlacedWing,
  width: number,
): Record<WindowRow['side'], Facade> {
  const { start, end, axis, normal, length } = placed;
  const left = start.clone().addScaledVector(normal, -width / 2);
  return {
    left: [left, axis, normal.clone().negate(), length],
    right: [start.clone().addScaledVector(normal, width / 2), axis, normal, length],
    from: [left, normal, axis.clone().negate(), width],
    to: [end.clone().addScaledVector(normal, -width / 2), normal, axis, width],
  };
}

type WindowSink = (
  point: THREE.Vector2,
  tangent: THREE.Vector2,
  y: number,
  width: number,
  height: number,
  options?: { arched?: boolean; color?: string },
) => void;

function placeWing(
  wing: LandmarkWing,
  toScene: (offset: Offset) => THREE.Vector2,
): PlacedWing {
  const start = toScene(wing.from);
  const end = toScene(wing.to);
  const length = start.distanceTo(end);
  const axis = end.clone().sub(start).normalize();
  return {
    start,
    end,
    axis,
    normal: new THREE.Vector2(-axis.y, axis.x),
    length,
  };
}
