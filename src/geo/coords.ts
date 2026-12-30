export interface EPSG5514Point {
  e: number;
  n: number;
  z?: number;
}

export interface LocalOrigin {
  epsg: 5514;
  e: number;
  n: number;
  z: number;
  gridNorthRotationDeg: number | null;
}

export function epsg5514ToLocal(
  point: EPSG5514Point,
  origin: LocalOrigin,
): { x: number; y: number; z: number } {
  return {
    x: point.e - origin.e,
    y: (point.z ?? origin.z) - origin.z,
    z: -(point.n - origin.n),
  };
}
