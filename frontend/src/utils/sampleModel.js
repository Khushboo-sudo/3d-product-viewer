import * as THREE from 'three';

/**
 * Creates a sleek procedural 3D Smart Studio Speaker product model
 * so the viewer has an immediate interactive 3D product before any GLB is uploaded.
 */
export function createSampleProductModel() {
  const group = new THREE.Group();
  group.name = 'StudioSpeakerSample';

  // Main brushed-slate cylindrical body
  const bodyGeo = new THREE.CylinderGeometry(0.85, 0.92, 1.8, 48);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.35,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Anodized copper accent ring at the base
  const baseRingGeo = new THREE.CylinderGeometry(0.95, 0.97, 0.12, 48);
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.25,
    metalness: 0.85,
  });
  const baseRing = new THREE.Mesh(baseRingGeo, accentMat);
  baseRing.position.y = -0.88;
  baseRing.castShadow = true;
  group.add(baseRing);

  // Top control cap
  const topCapGeo = new THREE.CylinderGeometry(0.82, 0.85, 0.08, 48);
  const topCapMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.2,
    metalness: 0.6,
  });
  const topCap = new THREE.Mesh(topCapGeo, topCapMat);
  topCap.position.y = 0.93;
  group.add(topCap);

  // Rotary volume dial on top
  const dialGeo = new THREE.CylinderGeometry(0.28, 0.3, 0.12, 32);
  const dial = new THREE.Mesh(dialGeo, accentMat.clone());
  dial.position.y = 1.02;
  dial.castShadow = true;
  group.add(dial);

  // Front woofer housing ring
  const wooferRingGeo = new THREE.TorusGeometry(0.42, 0.045, 20, 48);
  const wooferRing = new THREE.Mesh(wooferRingGeo, accentMat.clone());
  wooferRing.position.set(0, -0.15, 0.86);
  group.add(wooferRing);

  // Front woofer cone
  const wooferConeGeo = new THREE.ConeGeometry(0.4, 0.18, 36);
  const coneMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.55,
    metalness: 0.2,
  });
  const wooferCone = new THREE.Mesh(wooferConeGeo, coneMat);
  wooferCone.rotation.x = -Math.PI / 2;
  wooferCone.position.set(0, -0.15, 0.8);
  group.add(wooferCone);

  // Dust cap
  const dustCapGeo = new THREE.SphereGeometry(0.13, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const dustCap = new THREE.Mesh(dustCapGeo, topCapMat.clone());
  dustCap.rotation.x = Math.PI / 2;
  dustCap.position.set(0, -0.15, 0.84);
  group.add(dustCap);

  // Tweeter dome above woofer
  const tweeterRingGeo = new THREE.TorusGeometry(0.17, 0.025, 16, 32);
  const tweeterRing = new THREE.Mesh(tweeterRingGeo, accentMat.clone());
  tweeterRing.position.set(0, 0.48, 0.85);
  group.add(tweeterRing);

  const tweeterDomeGeo = new THREE.SphereGeometry(0.14, 24, 16);
  const tweeterDomeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.9,
  });
  const tweeterDome = new THREE.Mesh(tweeterDomeGeo, tweeterDomeMat);
  tweeterDome.position.set(0, 0.48, 0.82);
  group.add(tweeterDome);

  return group;
}
