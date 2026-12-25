import { Router } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { uploadModelMiddleware, UPLOADS_DIR } from '../middleware/upload.js';

const router = Router();

/**
 * POST /api/models/upload
 * Accepts a .glb or .gltf file, stores it locally, and returns its accessible URL.
 */
router.post('/upload', uploadModelMiddleware.single('model'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No 3D model file provided. Send multipart/form-data with field "model".',
    });
  }

  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const relativeUrl = `/uploads/${req.file.filename}`;

  return res.status(201).json({
    success: true,
    data: {
      filename: req.file.filename,
      originalName: req.file.originalname,
      size: req.file.size,
      relativeUrl,
      url: `${baseUrl}${relativeUrl}`,
      uploadedAt: new Date().toISOString(),
    },
  });
});

/**
 * GET /api/models
 * Lists uploaded .glb/.gltf models available on the server.
 */
router.get('/', async (req, res, next) => {
  try {
    const entries = await fs.readdir(UPLOADS_DIR);
    const baseUrl = `${req.protocol}://${req.get('host')}`;

    const modelFiles = await Promise.all(
      entries
        .filter((name) => ['.glb', '.gltf'].includes(path.extname(name).toLowerCase()))
        .map(async (name) => {
          const stat = await fs.stat(path.join(UPLOADS_DIR, name));
          return {
            filename: name,
            relativeUrl: `/uploads/${name}`,
            url: `${baseUrl}/uploads/${name}`,
            size: stat.size,
            uploadedAt: stat.birthtime,
          };
        })
    );

    modelFiles.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));

    res.json({
      success: true,
      count: modelFiles.length,
      data: modelFiles,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
