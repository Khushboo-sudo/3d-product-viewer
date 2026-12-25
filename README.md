# 3D Product Viewer (MERN + Three.js)

A full-stack **3D Product Viewer Web Application** built with **MongoDB, Express.js, React, Node.js, and Three.js**. Users can inspect a built-in 3D product or upload `.glb` / `.gltf` models, orbit/zoom/pan in real time, customize background color, wireframe mode, surface materials, HDRI studio lighting, place 3D hotspot annotations, and persist viewer configurations to MongoDB.

## Features

- **Interactive Three.js 3D Viewer**:
  - Load any `.glb` / `.gltf` model (including Draco-compressed models)
  - Smooth `OrbitControls` (Rotate, Zoom, Pan, Reset View)
  - Minimal light setup (`AmbientLight` + shadow-casting `DirectionalLight` + rim light)
- **Mandatory UI Controls**:
  - Upload local `.glb` / `.gltf` model (immediate preview + persisted on backend)
  - Background Color Picker + curated studio swatches
  - Toggle Wireframe Mode across all model meshes
- **Bonus Enhancements**:
  - **Material & Texture Finishes**: Switch between `Original`, `Matte`, `Metallic`, `Glossy`, and `Ceramic` finishes + custom Material Color Tint
  - **HDRI Environment Lighting**: Procedural `PMREMGenerator` studio environments (`Minimal Lights`, `Studio Softbox`, `Warm Sunset`, `Showroom`)
  - **3D Hotspots / Annotations**: Raycasted 3D pin placement projected to 2D interactive overlays
- **Backend REST API (Express + MongoDB)**:
  - `POST /api/models/upload` — Upload `.glb` / `.gltf` and return file URL
  - `GET /api/models` — List uploaded 3D models
  - `POST /api/settings` — Save `backgroundColor`, `wireframeMode`, `timestamp`, and bonus state
  - `GET /api/settings` — Fetch saved configurations from MongoDB
  - `DELETE /api/settings/:id` — Delete a saved configuration

## Quick Start

### 1. Backend
```bash
cd backend
cp .env.example .env   # Set MONGO_URI (optional: falls back to local JSON if MongoDB is unavailable)
npm install
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
