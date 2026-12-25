import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Box } from 'lucide-react';
import ViewerCanvas from './components/ViewerCanvas';
import ControlPanel from './components/ControlPanel';
import {
  uploadModelFile,
  fetchUploadedModels,
  saveViewerSettings,
  fetchViewerSettings,
  deleteViewerSetting,
  resolveModelUrl,
} from './api/client';

export default function App() {
  const viewerRef = useRef(null);

  const [modelUrl, setModelUrl] = useState('');
  const [activeModelName, setActiveModelName] = useState('Studio Speaker (Built-in Sample)');
  const [uploadedModelUrl, setUploadedModelUrl] = useState('');
  const [uploadedModels, setUploadedModels] = useState([]);

  const [backgroundColor, setBackgroundColor] = useState('#0f172a');
  const [wireframeMode, setWireframeMode] = useState(false);
  const [materialPreset, setMaterialPreset] = useState('original');
  const [materialColor, setMaterialColor] = useState('');
  const [hdriEnvironment, setHdriEnvironment] = useState('studio');

  const [hotspots, setHotspots] = useState([]);
  const [isAddingHotspot, setIsAddingHotspot] = useState(false);
  const [pendingPoint, setPendingPoint] = useState(null);
  const [selectedHotspotId, setSelectedHotspotId] = useState(null);

  const [savedSettings, setSavedSettings] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      const [settingsRes, modelsRes] = await Promise.all([
        fetchViewerSettings(),
        fetchUploadedModels(),
      ]);
      setSavedSettings(settingsRes.data || []);
      setUploadedModels(modelsRes.data || []);
    } catch (err) {
      console.warn('Backend not reachable yet:', err.message);
    }
  };

  const handleUploadFile = async (file) => {
    const ext = file.name.toLowerCase();
    if (!ext.endsWith('.glb') && !ext.endsWith('.gltf')) {
      showToast('Please select a valid .glb or .gltf file.', 'error');
      return;
    }

    // Immediate local preview via object URL
    const localObjectUrl = URL.createObjectURL(file);
    setModelUrl(localObjectUrl);
    setActiveModelName(file.name);
    setHotspots([]);

    setIsUploading(true);
    try {
      const res = await uploadModelFile(file);
      const serverRelativeUrl = res.data.relativeUrl;
      const fullUrl = res.data.url;
      setUploadedModelUrl(fullUrl);
      setModelUrl(resolveModelUrl(serverRelativeUrl));
      showToast(`Uploaded "${file.name}" to server!`, 'success');

      const modelsRes = await fetchUploadedModels();
      setUploadedModels(modelsRes.data || []);
    } catch (err) {
      showToast(`Preview loaded locally; upload error: ${err.message}`, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSelectUploadedModel = (relUrl) => {
    setModelUrl(resolveModelUrl(relUrl));
    setUploadedModelUrl(resolveModelUrl(relUrl));
    setHotspots([]);
  };

  const handleLoadSampleModel = () => {
    setModelUrl('');
    setUploadedModelUrl('');
    setHotspots([]);
    setMaterialPreset('original');
    setMaterialColor('');
    viewerRef.current?.resetCamera();
  };

  const handleSaveSettings = async (name) => {
    setIsSavingSettings(true);
    try {
      const res = await saveViewerSettings({
        name,
        backgroundColor,
        wireframeMode,
        modelUrl: uploadedModelUrl || modelUrl || '',
        materialPreset,
        materialColor,
        hdriEnvironment,
        hotspots,
        timestamp: new Date().toISOString(),
      });
      setSavedSettings((prev) => [res.data, ...prev]);
      showToast(`Saved "${res.data.name}" configuration!`, 'success');
    } catch (err) {
      showToast(`Failed to save settings: ${err.message}`, 'error');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleLoadSetting = (cfg) => {
    setBackgroundColor(cfg.backgroundColor || '#0f172a');
    setWireframeMode(Boolean(cfg.wireframeMode));
    setMaterialPreset(cfg.materialPreset || 'original');
    setMaterialColor(cfg.materialColor || '');
    setHdriEnvironment(cfg.hdriEnvironment || 'studio');
    setHotspots(Array.isArray(cfg.hotspots) ? cfg.hotspots : []);
    if (cfg.modelUrl) {
      setModelUrl(resolveModelUrl(cfg.modelUrl));
      setUploadedModelUrl(cfg.modelUrl);
    }
    showToast(`Restored "${cfg.name || 'Configuration'}"`, 'info');
  };

  const handleDeleteSetting = async (id) => {
    try {
      await deleteViewerSetting(id);
      setSavedSettings((prev) => prev.filter((item) => item._id !== id));
      showToast('Configuration deleted.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddHotspotPoint = (point) => {
    setPendingPoint(point);
    setIsAddingHotspot(false);
  };

  const handleConfirmPendingHotspot = ({ title, description }) => {
    if (!pendingPoint) return;
    const newHotspot = {
      id: `hs-${Date.now()}`,
      title,
      description,
      position: pendingPoint,
    };
    setHotspots((prev) => [...prev, newHotspot]);
    setSelectedHotspotId(newHotspot.id);
    setPendingPoint(null);
  };

  const handleSelectHotspot = (pin) => {
    setSelectedHotspotId((prev) => (prev === pin.id ? null : pin.id));
    viewerRef.current?.focusHotspot(pin.position);
  };

  const handleDeleteHotspot = (id) => {
    setHotspots((prev) => prev.filter((h) => h.id !== id));
    if (selectedHotspotId === id) setSelectedHotspotId(null);
  };

  return (
    <div className="app-shell">
      <main className="viewer-stage">
        <header className="viewer-hud-top">
          <div className="brand-pill">
            <Box size={18} className="brand-icon" />
            <div>
              <h1>3D Product Studio</h1>
              <span className="model-subtitle">{activeModelName}</span>
            </div>
          </div>

          <div className="hud-actions">
            <span className="controls-hint">
              Left Drag: Rotate • Scroll: Zoom • Right Drag: Pan
            </span>
            <button
              type="button"
              className="btn-hud"
              onClick={() => viewerRef.current?.resetCamera()}
              title="Reset Camera View"
            >
              <RotateCcw size={15} /> Reset View
            </button>
          </div>
        </header>

        <ViewerCanvas
          ref={viewerRef}
          modelUrl={modelUrl}
          backgroundColor={backgroundColor}
          wireframeMode={wireframeMode}
          materialPreset={materialPreset}
          materialColor={materialColor}
          hdriEnvironment={hdriEnvironment}
          hotspots={hotspots}
          isAddingHotspot={isAddingHotspot}
          selectedHotspotId={selectedHotspotId}
          onAddHotspotPoint={handleAddHotspotPoint}
          onSelectHotspot={handleSelectHotspot}
          onModelLoaded={({ name }) => setActiveModelName(name)}
          onModelError={(msg) => showToast(msg, 'error')}
        />

        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </main>

      <ControlPanel
        backgroundColor={backgroundColor}
        onBackgroundColorChange={setBackgroundColor}
        wireframeMode={wireframeMode}
        onWireframeChange={setWireframeMode}
        materialPreset={materialPreset}
        onMaterialPresetChange={setMaterialPreset}
        materialColor={materialColor}
        onMaterialColorChange={setMaterialColor}
        hdriEnvironment={hdriEnvironment}
        onHdriChange={setHdriEnvironment}
        isAddingHotspot={isAddingHotspot}
        onToggleAddHotspot={() => {
          setIsAddingHotspot((v) => !v);
          setPendingPoint(null);
        }}
        hotspots={hotspots}
        onSelectHotspot={handleSelectHotspot}
        onDeleteHotspot={handleDeleteHotspot}
        pendingPoint={pendingPoint}
        onConfirmPendingHotspot={handleConfirmPendingHotspot}
        onCancelPendingHotspot={() => setPendingPoint(null)}
        onUploadFile={handleUploadFile}
        isUploading={isUploading}
        uploadedModelUrl={uploadedModelUrl}
        uploadedModels={uploadedModels}
        onSelectUploadedModel={handleSelectUploadedModel}
        onLoadSampleModel={handleLoadSampleModel}
        savedSettings={savedSettings}
        onSaveSettings={handleSaveSettings}
        isSavingSettings={isSavingSettings}
        onLoadSetting={handleLoadSetting}
        onDeleteSetting={handleDeleteSetting}
      />
    </div>
  );
}
