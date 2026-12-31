import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { LocalOrigin } from './geo/coords';
import { TerrainLayer, type TerrainData } from './layers/terrain';
import { BuildingsLayer, type BuildingGeoJson } from './layers/buildings';
import { LandmarksLayer, type LandmarkData } from './layers/landmarks';
import { createNavigation } from './navigation';

/**
 * Prototyp fáze 1a: DMR 5G terén, OSM budovy, ortofoto a parametrické dominanty.
 * Souřadnice scény jsou lokální metry od středu výřezu v EPSG:5514.
 */

const app = document.getElementById('app');
if (!app) throw new Error('Chází element #app');
const appElement = app;
const info = document.getElementById('info');

// --- renderer, scéna, kamera -------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b5dc);
scene.fog = new THREE.Fog(0x87b5dc, 800, 3000);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  5000,
);
camera.position.set(250, 180, 250);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 20, 0);
controls.maxPolarAngle = Math.PI / 2 - 0.02; // nedívát se pod terén
controls.enableDamping = true;
controls.update();

let groundTerrain: TerrainLayer | undefined;
const navigate = createNavigation(
  camera,
  controls,
  appElement,
  (x, z) => groundTerrain?.heightAt(x, z) ?? 0,
);

// --- světlo -------------------------------------------------------------------
const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x5a4d3a, 0.9);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xfff2d9, 1.6);
sun.position.set(-300, 400, 200);
scene.add(sun);

// --- dočasná pomocná podlaha (nahradí mesh terénu z DMR 5G) --------------------
const grid = new THREE.GridHelper(500, 50, 0x2f4f2a, 0x7aa264);
grid.position.y = 0.05;
scene.add(grid);

async function loadPrototype(): Promise<void> {
  const baseUrl = `${import.meta.env.BASE_URL}data/prototype/`;
  const status = document.createElement('div');
  status.style.cssText =
    'position:fixed;left:12px;bottom:32px;padding:8px 10px;background:rgba(20,30,20,.82);color:white;font:12px sans-serif;';
  status.textContent = 'Načítám prototyp fáze 1a…';
  appElement.appendChild(status);

  try {
    const [
      metadataResponse,
      terrainResponse,
      buildingsResponse,
      landmarksResponse,
    ] =
      await Promise.all([
        fetch(`${baseUrl}metadata.json`),
        fetch(`${baseUrl}terrain.json`),
        fetch(`${baseUrl}buildings.geojson`),
        // Ručně tvořená data jsou mimo výstup pipeline, sdílí je všechny výřezy.
        fetch(`${import.meta.env.BASE_URL}data/landmarks.json`),
      ]);

    if (
      !metadataResponse.ok ||
      !terrainResponse.ok ||
      !buildingsResponse.ok ||
      !landmarksResponse.ok
    ) {
      throw new Error('Datová sada prototypu zatím není vytvořená.');
    }

    const metadata = await metadataResponse.json() as {
      origin: LocalOrigin;
      sources?: { orthophoto?: string };
    };
    const terrainData = await terrainResponse.json() as TerrainData;
    const buildingsData = await buildingsResponse.json() as BuildingGeoJson;
    const landmarksData = await landmarksResponse.json() as LandmarkData;

    const terrain = new TerrainLayer(terrainData, metadata.origin);
    if (metadata.sources?.orthophoto) {
      const orthophoto = await new THREE.TextureLoader().loadAsync(
        `${baseUrl}orthophoto.jpg`,
      );
      terrain.setTexture(orthophoto);
    }
    scene.add(terrain.mesh);
    scene.remove(grid);
    groundTerrain = terrain;

    const landmarks = new LandmarksLayer(
      landmarksData,
      metadata.origin,
      terrain,
    );
    const buildings = new BuildingsLayer(
      buildingsData,
      terrain,
      landmarks.hiddenBuildingIds,
      metadata.origin,
    );
    scene.add(buildings.group);
    scene.add(landmarks.group);

    const landmarkCount = landmarksData.landmarks.length;
    const landmarkLabel = `${landmarkCount} ${
      landmarkCount === 1 ? 'model dominanty'
        : landmarkCount >= 2 && landmarkCount <= 4 ? 'modely dominant'
          : 'modelů dominant'
    }`;
    status.textContent =
      `${buildingsData.features.length - landmarks.hiddenBuildingIds.size} OSM budov; ` +
      `${landmarkLabel}; DMR 5G terén; EPSG:5514`;
    if (info) {
      info.textContent =
        `Vlašim 3D – prototyp fáze 1a (${buildingsData.features.length - landmarks.hiddenBuildingIds.size} OSM budov, ` +
        `${landmarkLabel}, DMR 5G, ortofoto ČÚZK).`;
    }
  } catch (error) {
    if (info) {
      info.textContent = 'Vlašim 3D – prototyp fáze 1a; data se nepodařilo načíst.';
    }
    status.textContent =
      `Data prototypu se nepodařilo načíst: ${error instanceof Error ? error.message : 'neznámá chyba'}`;
  }
}

void loadPrototype();

// --- smyčka --------------------------------------------------------------------
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  controls.update();
  // Po uspání panelu nesmí první snímek kameru odhodit daleko.
  navigate(Math.min(clock.getDelta(), 0.1));
  renderer.render(scene, camera);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
