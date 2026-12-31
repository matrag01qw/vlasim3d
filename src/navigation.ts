import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/** Klávesa → posun [doprava, nahoru, dopředu] vzhledem ke směru pohledu. */
const KEY_MOVES: Record<string, [number, number, number]> = {
  KeyW: [0, 0, 1],
  ArrowUp: [0, 0, 1],
  KeyS: [0, 0, -1],
  ArrowDown: [0, 0, -1],
  KeyA: [-1, 0, 0],
  ArrowLeft: [-1, 0, 0],
  KeyD: [1, 0, 0],
  ArrowRight: [1, 0, 0],
  KeyE: [0, 1, 0],
  KeyQ: [0, -1, 0],
};

/** Nejmenší výška kamery nad terénem v metrech. */
const MIN_CLEARANCE = 2;
/** Nejmenší vzdálenost středu otáčení po svislém posunu, aby posun myší nezamrzl. */
const MIN_ORBIT = 30;

/**
 * Doplní k OrbitControls oddělený vodorovný a svislý posun. Vrací funkci,
 * kterou je třeba volat v každém snímku po `controls.update()`.
 */
export function createNavigation(
  camera: THREE.Camera,
  controls: OrbitControls,
  container: HTMLElement,
  groundHeight: (x: number, z: number) => number,
): (deltaSeconds: number) => void {
  // Tažení myší posouvá jen po vodorovné rovině.
  controls.screenSpacePanning = false;

  const pressed = new Set<string>();
  const offset = new THREE.Vector3();
  const move = () => {
    camera.position.add(offset);
    controls.target.add(offset);
  };
  const distance = () => camera.position.distanceTo(controls.target);
  const moveVertically = (dy: number) => {
    offset.set(0, dy, 0);
    move();
    // Otáčet se má dál kolem terénu uprostřed obrazovky, ne kolem bodu pod ním
    // nebo nad ním. Střed se posouvá po ose pohledu, takže se obraz nezmění.
    offset.subVectors(controls.target, camera.position).normalize();
    if (offset.y > -0.3) return;
    const height = camera.position.y - groundHeight(controls.target.x, controls.target.z);
    controls.target.copy(camera.position)
      .addScaledVector(offset, Math.max(MIN_ORBIT, height / -offset.y));
  };

  window.addEventListener('keydown', (event) => {
    if (!(event.code in KEY_MOVES) || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    pressed.add(event.code);
  });
  window.addEventListener('keyup', (event) => pressed.delete(event.code));
  window.addEventListener('blur', () => pressed.clear());

  // Zachytává se na rodiči, aby Shift + kolečko zároveň nepřibližovalo.
  container.addEventListener('wheel', (event) => {
    if (!event.shiftKey) return;
    event.preventDefault();
    event.stopPropagation();
    // Některé prohlížeče se Shiftem hlásí kolečko jako vodorovný posun.
    const delta = event.deltaY || event.deltaX;
    moveVertically(-Math.sign(delta) * Math.max(1, distance() * 0.05));
  }, { capture: true, passive: false });

  return (deltaSeconds) => {
    if (pressed.size > 0) {
      let right = 0;
      let up = 0;
      let forward = 0;
      pressed.forEach((code) => {
        const [x, y, z] = KEY_MOVES[code];
        right += x;
        up += y;
        forward += z;
      });
      const heading = controls.getAzimuthalAngle();
      const step = THREE.MathUtils.clamp(distance() * 0.5, 10, 200) * deltaSeconds;
      offset.set(
        right * Math.cos(heading) - forward * Math.sin(heading),
        0,
        -right * Math.sin(heading) - forward * Math.cos(heading),
      ).normalize().multiplyScalar(step);
      move();
      if (up !== 0) moveVertically(Math.sign(up) * step);
    }
    const lowest = groundHeight(camera.position.x, camera.position.z) + MIN_CLEARANCE;
    if (camera.position.y < lowest) {
      offset.set(0, lowest - camera.position.y, 0);
      move();
    }
  };
}
