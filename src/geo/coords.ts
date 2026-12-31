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
  /** Azimut zeměpisného severu v síti EPSG:5514 ve stupních, kladně na východ. */
  gridNorthRotationDeg: number | null;
}

/** Zeměpisný azimut (od skutečného severu) → azimut v síti EPSG:5514, tj. ve scéně. */
export function geographicToGridAzimuth(
  azimuthDeg: number,
  origin: LocalOrigin,
): number {
  return (azimuthDeg + (origin.gridNorthRotationDeg ?? 0) + 360) % 360;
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
