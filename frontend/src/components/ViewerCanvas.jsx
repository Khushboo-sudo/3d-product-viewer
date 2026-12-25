import React, { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { createSampleProductModel } from '../utils/sampleModel';
import { createEnvironmentMap } from '../utils/hdriEnvironments';

const MATERIAL_PRESETS = {
  matte: { roughness: 0.9, metalness: 0.05 },
  metallic: { roughness: 0.22, metalness: 0.92 },
  glossy: { roughness: 0.1, metalness: 0.15 },
  ceramic: { roughness: 0.18, metalness: 0.05 },
};

const ViewerCanvas = forwardRef(function ViewerCanvas(
  {
    modelUrl,
    backgroundColor,
    wireframeMode,
    materialPreset,
    materialColor,
    hdriEnvironment,
    hotspots,
    isAddingHotspot,
    selectedHotspotId,
    onAddHotspotPoint,
    onSelectHotspot,
    onModelLoaded,
    onModelError,
  },
  ref
) {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  const modelRootRef = useRef(null);
  const envTargetRef = useRef(null);
  const originalMaterialsRef = useRef(new Map());
  const hotspotsRef = useRef(hotspots);
  hotspotsRef.current = hotspots;

  const isAddingRef = useRef(isAddingHotspot);
  isAddingRef.current = isAddingHotspot;
  const onAddHotspotRef = useRef(onAddHotspotPoint);
  onAddHotspotRef.current = onAddHotspotPoint;

  const [projectedPins, setProjectedPins] = useState([]);
  const [isLoadingModel, setIsLoadingModel] = useState(false);

  // Expose resetCamera to parent
  useImperativeHandle(ref, () => ({
    resetCamera: () => {
      if (!cameraRef.current || !controlsRef.current) return;
      cameraRef.current.position.set(2.8, 1.8, 3.6);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    },
    focusHotspot: (position) => {
      if (!controlsRef.current || !position) return;
      controlsRef.current.target.set(position[0], position[1], position[2]);
      controlsRef.current.update();
    },
  }));

  // Initialize Three.js scene, camera, renderer, lights, and OrbitControls
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(backgroundColor || '#0f172a');
    sceneRef.current = scene;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.05, 200);
    camera.position.set(2.8, 1.8, 3.6);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.minDistance = 0.8;
    controls.maxDistance = 25;
    controlsRef.current = controls;

    // Minimal Light Setup: Ambient + Directional (+ soft fill)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.6);
    directionalLight.position.set(4, 6, 4);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.set(1024, 1024);
    scene.add(directionalLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    rimLight.position.set(-4, 2, -4);
    scene.add(rimLight);

    // Subtle ground shadow receiver
    const groundGeo = new THREE.PlaneGeometry(20, 20);
    const groundMat = new THREE.ShadowMaterial({ opacity: 0.22 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.05;
    ground.receiveShadow = true;
    ground.name = '__ground__';
    scene.add(ground);

    // Raycaster for placing 3D hotspots
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const handlePointerDown = (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e) => {
      if (!isAddingRef.current || !modelRootRef.current) return;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 5) return; // Ignore orbit drags

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObject(modelRootRef.current, true);
      if (intersects.length > 0) {
        const pt = intersects[0].point;
        onAddHotspotRef.current?.([
          Number(pt.x.toFixed(3)),
          Number(pt.y.toFixed(3)),
          Number(pt.z.toFixed(3)),
        ]);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // Resize observer
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = entry.contentRect.width;
      const h = entry.contentRect.height;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Render loop + 3D->2D hotspot projection
    let frameId;
    const tempVec = new THREE.Vector3();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);

      const currentHotspots = hotspotsRef.current;
      if (currentHotspots && currentHotspots.length > 0) {
        const cw = container.clientWidth;
        const ch = container.clientHeight;
        const nextPins = currentHotspots.map((hs) => {
          tempVec.set(hs.position[0], hs.position[1], hs.position[2]);
          tempVec.project(camera);
          const visible = tempVec.z < 1;
          return {
            ...hs,
            x: (tempVec.x * 0.5 + 0.5) * cw,
            y: (-tempVec.y * 0.5 + 0.5) * ch,
            visible,
          };
        });
        setProjectedPins(nextPins);
      } else {
        setProjectedPins((prev) => (prev.length === 0 ? prev : []));
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      if (envTargetRef.current) {
        envTargetRef.current.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update background color
  useEffect(() => {
    if (sceneRef.current && backgroundColor) {
      sceneRef.current.background = new THREE.Color(backgroundColor);
    }
  }, [backgroundColor]);

  // Update HDRI environment
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    if (!scene || !renderer) return;

    if (envTargetRef.current) {
      envTargetRef.current.dispose();
      envTargetRef.current = null;
    }

    const envTarget = createEnvironmentMap(renderer, hdriEnvironment);
    envTargetRef.current = envTarget;
    scene.environment = envTarget ? envTarget.texture : null;
  }, [hdriEnvironment]);

  // Load GLB/GLTF model or fallback sample product
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    const disposeCurrentModel = () => {
      if (modelRootRef.current) {
        scene.remove(modelRootRef.current);
        modelRootRef.current.traverse((obj) => {
          if (obj.isMesh) {
            obj.geometry?.dispose();
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => m?.dispose?.());
          }
        });
        modelRootRef.current = null;
      }
      originalMaterialsRef.current.clear();
    };

    const normalizeAndMountModel = (root) => {
      // Center and scale model to ~2.1 units max dimension
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 2.1 / maxDim;
      root.scale.setScalar(scale);

      box.setFromObject(root);
      box.getCenter(center);
      root.position.sub(center);

      // Snapshot original material properties for non-destructive editing
      root.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((mat) => {
            if (mat && !originalMaterialsRef.current.has(mat.uuid)) {
              originalMaterialsRef.current.set(mat.uuid, {
                color: mat.color ? mat.color.clone() : null,
                roughness: mat.roughness,
                metalness: mat.metalness,
              });
            }
          });
        }
      });

      scene.add(root);
      modelRootRef.current = root;
      applyMaterialOverrides(root);
    };

    if (!modelUrl) {
      disposeCurrentModel();
      const sample = createSampleProductModel();
      normalizeAndMountModel(sample);
      onModelLoaded?.({ name: 'Studio Speaker (Built-in Sample)' });
      return;
    }

    let cancelled = false;
    setIsLoadingModel(true);

    const loader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    loader.setDRACOLoader(dracoLoader);

    loader.load(
      modelUrl,
      (gltf) => {
        if (cancelled) return;
        disposeCurrentModel();
        normalizeAndMountModel(gltf.scene);
        setIsLoadingModel(false);
        onModelLoaded?.({ name: 'Custom 3D Model' });
      },
      undefined,
      (error) => {
        if (cancelled) return;
        setIsLoadingModel(false);
        console.error('[GLTFLoader Error]', error);
        onModelError?.('Failed to load 3D model. Ensure it is a valid .glb or .gltf file.');
      }
    );

    return () => {
      cancelled = true;
      dracoLoader.dispose();
    };
  }, [modelUrl]);

  // Helper to apply wireframe, material preset, and material color tint
  const applyMaterialOverrides = (root = modelRootRef.current) => {
    if (!root) return;
    root.traverse((obj) => {
      if (!obj.isMesh) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((mat) => {
        if (!mat) return;
        const orig = originalMaterialsRef.current.get(mat.uuid);

        mat.wireframe = Boolean(wireframeMode);

        if (materialPreset && materialPreset !== 'original' && MATERIAL_PRESETS[materialPreset]) {
          const presetVals = MATERIAL_PRESETS[materialPreset];
          if ('roughness' in mat) mat.roughness = presetVals.roughness;
          if ('metalness' in mat) mat.metalness = presetVals.metalness;
        } else if (orig) {
          if ('roughness' in mat && orig.roughness !== undefined) mat.roughness = orig.roughness;
          if ('metalness' in mat && orig.metalness !== undefined) mat.metalness = orig.metalness;
        }

        if (materialColor && mat.color) {
          mat.color.set(materialColor);
        } else if (orig?.color && mat.color) {
          mat.color.copy(orig.color);
        }

        mat.needsUpdate = true;
      });
    });
  };

  useEffect(() => {
    applyMaterialOverrides();
  }, [wireframeMode, materialPreset, materialColor]);

  return (
    <div
      ref={containerRef}
      className={`viewer-canvas-container ${isAddingHotspot ? 'cursor-crosshair' : ''}`}
    >
      {isLoadingModel && (
        <div className="canvas-overlay-badge">
          <span className="spinner" /> Loading 3D Model...
        </div>
      )}

      {isAddingHotspot && (
        <div className="canvas-instruction-banner">
          Click anywhere on the 3D model to place a hotspot annotation
        </div>
      )}

      {/* Projected 3D Hotspot Pins */}
      <div className="hotspot-layer">
        {projectedPins.map(
          (pin, idx) =>
            pin.visible && (
              <button
                key={pin.id}
                type="button"
                className={`hotspot-pin ${selectedHotspotId === pin.id ? 'active' : ''}`}
                style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectHotspot?.(pin);
                }}
                title={pin.title}
              >
                <span>{idx + 1}</span>
                {selectedHotspotId === pin.id && (
                  <div className="hotspot-popover" onClick={(e) => e.stopPropagation()}>
                    <strong>{pin.title}</strong>
                    {pin.description && <p>{pin.description}</p>}
                  </div>
                )}
              </button>
            )
        )}
      </div>
    </div>
  );
});

export default ViewerCanvas;
