import React, { useRef, useState } from 'react';
import {
  Upload,
  Box,
  Palette,
  Grid,
  Sparkles,
  MapPin,
  Save,
  Trash2,
  RotateCcw,
  Check,
  Copy,
  Sun,
  Layers,
} from 'lucide-react';

const BG_SWATCHES = ['#0f172a', '#18181b', '#1e293b', '#f8fafc', '#e2e8f0', '#0c4a6e'];

const MATERIAL_OPTIONS = [
  { id: 'original', label: 'Original' },
  { id: 'matte', label: 'Matte' },
  { id: 'metallic', label: 'Metallic' },
  { id: 'glossy', label: 'Glossy' },
  { id: 'ceramic', label: 'Ceramic' },
];

const HDRI_OPTIONS = [
  { id: 'none', label: 'Minimal Lights' },
  { id: 'studio', label: 'Studio Softbox' },
  { id: 'sunset', label: 'Warm Sunset' },
  { id: 'warehouse', label: 'Showroom' },
];

export default function ControlPanel({
  backgroundColor,
  onBackgroundColorChange,
  wireframeMode,
  onWireframeChange,
  materialPreset,
  onMaterialPresetChange,
  materialColor,
  onMaterialColorChange,
  hdriEnvironment,
  onHdriChange,
  isAddingHotspot,
  onToggleAddHotspot,
  hotspots,
  onSelectHotspot,
  onDeleteHotspot,
  pendingPoint,
  onConfirmPendingHotspot,
  onCancelPendingHotspot,
  onUploadFile,
  isUploading,
  uploadedModelUrl,
  uploadedModels,
  onSelectUploadedModel,
  onLoadSampleModel,
  savedSettings,
  onSaveSettings,
  isSavingSettings,
  onLoadSetting,
  onDeleteSetting,
}) {
  const fileInputRef = useRef(null);
  const [configName, setConfigName] = useState('');
  const [hotspotTitle, setHotspotTitle] = useState('');
  const [hotspotDesc, setHotspotDesc] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
      e.target.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) onUploadFile(file);
  };

  const handleCopyUrl = async () => {
    if (!uploadedModelUrl) return;
    await navigator.clipboard?.writeText(uploadedModelUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
  };

  const handleSaveClick = (e) => {
    e.preventDefault();
    onSaveSettings(configName.trim() || 'Viewer Snapshot');
    setConfigName('');
  };

  const handleHotspotSubmit = (e) => {
    e.preventDefault();
    if (!hotspotTitle.trim()) return;
    onConfirmPendingHotspot({
      title: hotspotTitle.trim(),
      description: hotspotDesc.trim(),
    });
    setHotspotTitle('');
    setHotspotDesc('');
  };

  return (
    <aside className="control-panel">
      {/* 1. Model Upload */}
      <section className="panel-section">
        <div className="section-header">
          <Box size={16} />
          <h2>3D Model (.glb / .gltf)</h2>
        </div>

        <div
          className="upload-dropzone"
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={20} />
          <span>{isUploading ? 'Uploading model...' : 'Click or drop .glb / .gltf file'}</span>
          <small>Stored locally on Express server (max 50 MB)</small>
          <input
            ref={fileInputRef}
            type="file"
            accept=".glb,.gltf"
            onChange={handleFileChange}
            hidden
          />
        </div>

        {uploadedModelUrl && (
          <div className="uploaded-url-box">
            <span className="truncate" title={uploadedModelUrl}>
              {uploadedModelUrl}
            </span>
            <button type="button" className="icon-btn" onClick={handleCopyUrl} title="Copy URL">
              {copiedUrl ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
        )}

        <div className="row-actions">
          <button type="button" className="btn-secondary btn-sm" onClick={onLoadSampleModel}>
            <RotateCcw size={13} /> Load Built-in Sample
          </button>
        </div>

        {uploadedModels.length > 0 && (
          <div className="sub-list">
            <span className="sub-label">Server Models</span>
            <div className="chip-list">
              {uploadedModels.slice(0, 5).map((m) => (
                <button
                  key={m.filename}
                  type="button"
                  className="chip-btn"
                  onClick={() => onSelectUploadedModel(m.relativeUrl || m.url)}
                  title={m.filename}
                >
                  {m.filename}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 2. Scene & Display */}
      <section className="panel-section">
        <div className="section-header">
          <Palette size={16} />
          <h2>Scene & Display</h2>
        </div>

        <div className="control-row">
          <label htmlFor="bg-color-picker">Background Color</label>
          <div className="color-picker-wrap">
            <input
              id="bg-color-picker"
              type="color"
              value={backgroundColor}
              onChange={(e) => onBackgroundColorChange(e.target.value)}
            />
            <span className="mono-tag">{backgroundColor}</span>
          </div>
        </div>

        <div className="swatch-row">
          {BG_SWATCHES.map((hex) => (
            <button
              key={hex}
              type="button"
              className={`swatch ${backgroundColor.toLowerCase() === hex ? 'active' : ''}`}
              style={{ backgroundColor: hex }}
              onClick={() => onBackgroundColorChange(hex)}
              title={hex}
            />
          ))}
        </div>

        <div className="control-row" style={{ marginTop: '0.75rem' }}>
          <label htmlFor="wireframe-toggle" className="label-icon">
            <Grid size={15} /> Wireframe Mode
          </label>
          <button
            id="wireframe-toggle"
            type="button"
            role="switch"
            aria-checked={wireframeMode}
            className={`toggle-switch ${wireframeMode ? 'on' : ''}`}
            onClick={() => onWireframeChange(!wireframeMode)}
          >
            <span className="toggle-thumb" />
          </button>
        </div>
      </section>

      {/* 3. Material & HDRI (Bonus) */}
      <section className="panel-section">
        <div className="section-header">
          <Sparkles size={16} />
          <h2>Material & Lighting</h2>
        </div>

        <span className="sub-label">
          <Layers size={12} /> Surface Finish
        </span>
        <div className="pill-grid">
          {MATERIAL_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`pill-btn ${materialPreset === opt.id ? 'active' : ''}`}
              onClick={() => onMaterialPresetChange(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="control-row" style={{ marginTop: '0.65rem' }}>
          <label htmlFor="mat-color-picker">Material Tint</label>
          <div className="color-picker-wrap">
            <input
              id="mat-color-picker"
              type="color"
              value={materialColor || '#ffffff'}
              onChange={(e) => onMaterialColorChange(e.target.value)}
            />
            {materialColor && (
              <button
                type="button"
                className="btn-link"
                onClick={() => onMaterialColorChange('')}
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <span className="sub-label" style={{ marginTop: '0.65rem' }}>
          <Sun size={12} /> HDRI Environment
        </span>
        <div className="pill-grid">
          {HDRI_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`pill-btn ${hdriEnvironment === opt.id ? 'active' : ''}`}
              onClick={() => onHdriChange(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* 4. 3D Hotspots (Bonus) */}
      <section className="panel-section">
        <div className="section-header">
          <MapPin size={16} />
          <h2>3D Hotspots ({hotspots.length})</h2>
        </div>

        <button
          type="button"
          className={`btn-full ${isAddingHotspot ? 'btn-accent' : 'btn-secondary'}`}
          onClick={onToggleAddHotspot}
        >
          <MapPin size={14} />
          {isAddingHotspot ? 'Cancel Placement (Click Model)' : 'Add 3D Hotspot'}
        </button>

        {pendingPoint && (
          <form className="inline-form" onSubmit={handleHotspotSubmit}>
            <small>
              Point: [{pendingPoint.join(', ')}]
            </small>
            <input
              type="text"
              placeholder="Hotspot title (e.g. Tweeter)"
              value={hotspotTitle}
              onChange={(e) => setHotspotTitle(e.target.value)}
              required
              autoFocus
            />
            <input
              type="text"
              placeholder="Short description (optional)"
              value={hotspotDesc}
              onChange={(e) => setHotspotDesc(e.target.value)}
            />
            <div className="row-actions">
              <button type="submit" className="btn-primary btn-sm">
                Add Pin
              </button>
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={onCancelPendingHotspot}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {hotspots.length > 0 && (
          <ul className="item-list">
            {hotspots.map((hs, idx) => (
              <li key={hs.id} className="item-card">
                <button
                  type="button"
                  className="item-main"
                  onClick={() => onSelectHotspot(hs)}
                >
                  <span className="badge-num">{idx + 1}</span>
                  <div className="item-text">
                    <strong>{hs.title}</strong>
                    {hs.description && <small>{hs.description}</small>}
                  </div>
                </button>
                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => onDeleteHotspot(hs.id)}
                  title="Remove hotspot"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 5. Saved Configurations (MongoDB) */}
      <section className="panel-section">
        <div className="section-header">
          <Save size={16} />
          <h2>Saved Configurations</h2>
        </div>

        <form className="save-form" onSubmit={handleSaveClick}>
          <input
            type="text"
            placeholder="Preset name (e.g. Dark Studio)"
            value={configName}
            onChange={(e) => setConfigName(e.target.value)}
          />
          <button type="submit" className="btn-primary" disabled={isSavingSettings}>
            <Save size={14} /> {isSavingSettings ? 'Saving...' : 'Save'}
          </button>
        </form>

        {savedSettings.length === 0 ? (
          <p className="empty-hint">No saved configurations yet.</p>
        ) : (
          <ul className="item-list">
            {savedSettings.map((cfg) => (
              <li key={cfg._id} className="item-card">
                <button
                  type="button"
                  className="item-main"
                  onClick={() => onLoadSetting(cfg)}
                  title="Click to restore this configuration"
                >
                  <span
                    className="color-dot"
                    style={{ backgroundColor: cfg.backgroundColor }}
                  />
                  <div className="item-text">
                    <strong>{cfg.name || 'Viewer Snapshot'}</strong>
                    <small>
                      {cfg.wireframeMode ? 'Wireframe' : 'Solid'} •{' '}
                      {new Date(cfg.timestamp).toLocaleString()}
                    </small>
                  </div>
                </button>
                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => onDeleteSetting(cfg._id)}
                  title="Delete configuration"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
}
