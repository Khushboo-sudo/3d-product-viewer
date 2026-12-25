import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import ViewerSetting from '../models/ViewerSetting.js';
import { getDbStatus } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const FALLBACK_FILE = path.join(DATA_DIR, 'settings.json');

async function readFallbackFile() {
  try {
    const raw = await fs.readFile(FALLBACK_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function writeFallbackFile(items) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FALLBACK_FILE, JSON.stringify(items, null, 2), 'utf-8');
}

export async function createViewerSetting(payload) {
  if (getDbStatus()) {
    const doc = new ViewerSetting(payload);
    return await doc.save();
  }

  const items = await readFallbackFile();
  const record = {
    _id: crypto.randomUUID(),
    name: payload.name || 'Viewer Snapshot',
    backgroundColor: payload.backgroundColor,
    wireframeMode: Boolean(payload.wireframeMode),
    modelUrl: payload.modelUrl || '',
    materialPreset: payload.materialPreset || 'original',
    materialColor: payload.materialColor || '',
    hdriEnvironment: payload.hdriEnvironment || 'studio',
    hotspots: Array.isArray(payload.hotspots) ? payload.hotspots : [],
    timestamp: payload.timestamp ? new Date(payload.timestamp).toISOString() : new Date().toISOString(),
  };
  items.unshift(record);
  await writeFallbackFile(items);
  return record;
}

export async function listViewerSettings() {
  if (getDbStatus()) {
    return await ViewerSetting.find().sort({ timestamp: -1 }).lean();
  }

  const items = await readFallbackFile();
  return items.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

export async function deleteViewerSetting(id) {
  if (getDbStatus()) {
    return await ViewerSetting.findByIdAndDelete(id);
  }

  const items = await readFallbackFile();
  const index = items.findIndex((item) => item._id === id);
  if (index === -1) return null;
  const [removed] = items.splice(index, 1);
  await writeFallbackFile(items);
  return removed;
}
