import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Generates procedural PMREM environment textures for Three.js without external HDRI network calls.
 */
export function createEnvironmentMap(renderer, preset) {
  if (!renderer || preset === 'none') {
    return null;
  }

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();

  let envScene;

  if (preset === 'studio') {
    envScene = new RoomEnvironment();
  } else {
    envScene = new THREE.Scene();

    const colors =
      preset === 'sunset'
        ? { sky: 0xf97316, ground: 0x1e1b4b, key: 0xfef08a, rim: 0xc084fc }
        : { sky: 0xe0f2fe, ground: 0x334155, key: 0xffffff, rim: 0x38bdf8 };

    envScene.background = new THREE.Color(colors.ground);

    const hemi = new THREE.HemisphereLight(colors.sky, colors.ground, 2.2);
    envScene.add(hemi);

    const panelGeo = new THREE.PlaneGeometry(10, 6);
    const keyMat = new THREE.MeshBasicMaterial({ color: colors.key, side: THREE.DoubleSide });
    const keyPanel = new THREE.Mesh(panelGeo, keyMat);
    keyPanel.position.set(6, 5, 6);
    keyPanel.lookAt(0, 0, 0);
    envScene.add(keyPanel);

    const rimMat = new THREE.MeshBasicMaterial({ color: colors.rim, side: THREE.DoubleSide });
    const rimPanel = new THREE.Mesh(panelGeo, rimMat);
    rimPanel.position.set(-6, 3, -6);
    rimPanel.lookAt(0, 0, 0);
    envScene.add(rimPanel);
  }

  const renderTarget = pmremGenerator.fromScene(envScene, 0.04);
  if (typeof envScene.dispose === 'function') {
    envScene.dispose();
  }
  pmremGenerator.dispose();

  return renderTarget;
}
