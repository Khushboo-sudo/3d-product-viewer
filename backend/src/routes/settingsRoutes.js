import { Router } from 'express';
import {
  createViewerSetting,
  listViewerSettings,
  deleteViewerSetting,
} from '../services/settingsStore.js';

const router = Router();
const HEX_COLOR_RE = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

/**
 * POST /api/settings
 * Saves viewer configuration (backgroundColor, wireframeMode, timestamp, and optional enhancements).
 */
router.post('/', async (req, res, next) => {
  try {
    const {
      name,
      backgroundColor,
      wireframeMode,
      modelUrl,
      materialPreset,
      materialColor,
      hdriEnvironment,
      hotspots,
      timestamp,
    } = req.body;

    if (!backgroundColor || !HEX_COLOR_RE.test(String(backgroundColor).trim())) {
      return res.status(400).json({
        success: false,
        message: 'A valid hex backgroundColor (e.g. #0f172a) is required.',
      });
    }

    if (typeof wireframeMode !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'wireframeMode must be a boolean.',
      });
    }

    const saved = await createViewerSetting({
      name,
      backgroundColor: String(backgroundColor).trim(),
      wireframeMode,
      modelUrl,
      materialPreset,
      materialColor,
      hdriEnvironment,
      hotspots,
      timestamp: timestamp ? new Date(timestamp) : new Date(),
    });

    return res.status(201).json({
      success: true,
      data: saved,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    return next(error);
  }
});

/**
 * GET /api/settings
 * Fetches all saved viewer configurations sorted by newest first.
 */
router.get('/', async (_req, res, next) => {
  try {
    const settings = await listViewerSettings();
    return res.json({
      success: true,
      count: settings.length,
      data: settings,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * DELETE /api/settings/:id
 * Deletes a saved viewer configuration.
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await deleteViewerSetting(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Configuration not found.',
      });
    }
    return res.json({
      success: true,
      message: 'Configuration deleted.',
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
