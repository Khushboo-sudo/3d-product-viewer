# Technical Documentation — 3D Product Viewer (MERN + Three.js)

## 1. System Architecture

The application follows a decoupled client-server MERN architecture where the React + Three.js frontend handles real-time WebGL rendering and user interaction, while the Node.js + Express backend manages `.glb`/`.gltf` file uploads and persists viewer configurations in MongoDB.

```mermaid
flowchart LR
    U[User Browser] -->|Interacts with UI| R[React 18 Frontend]
    R -->|WebGL Render Loop| T[Three.js Scene + OrbitControls + GLTFLoader]
    R -->|POST /api/models/upload| E[Express.js REST API]
    R -->|POST / GET /api/settings| E
    E -->|Multer Disk Storage| FS[(backend/uploads/*.glb)]
    E -->|Mongoose ODM| DB[(MongoDB)]
    E -.->|Dev Fallback when offline| JSON[(backend/data/settings.json)]
    FS -->|Static /uploads/*.glb| T
```

---

## 2. Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend Framework** | React 18 + Vite 6 | Fast SPA bundling, component state, and HMR dev proxy |
| **3D Rendering Engine** | Three.js (`GLTFLoader`, `DRACOLoader`, `OrbitControls`, `PMREMGenerator`) | Real-time WebGL rendering, camera controls, PBR materials, and raycasting |
| **UI Icons & Styling** | Lucide React + Custom CSS | Clean dark-studio glassmorphism HUD and responsive sidebar |
| **Backend Runtime** | Node.js + Express.js | REST API endpoints, CORS, static asset serving, and error handling |
| **File Upload** | Multer | Multipart `.glb`/`.gltf` validation (extension + 50 MB limit) and disk storage |
| **Database** | MongoDB + Mongoose | Schema-validated persistence for viewer configurations (`backgroundColor`, `wireframeMode`, `timestamp`, hotspots, material/HDRI state) |

---

## 3. Important Architectural Decisions

1. **Direct Three.js Integration via `useRef` + `useEffect` Lifecycle**:
   - Instead of abstracting WebGL behind heavier wrapper libraries, `ViewerCanvas.jsx` manages the `WebGLRenderer`, `PerspectiveCamera`, `OrbitControls`, and `ResizeObserver` directly. This ensures deterministic GPU resource disposal (`geometry.dispose()`, `material.dispose()`, `renderer.dispose()`), smooth `ACESFilmicToneMapping`, and zero React re-render overhead inside the 60 FPS `requestAnimationFrame` loop.

2. **Non-Destructive Material & Wireframe Overrides**:
   - On model load, `originalMaterialsRef` snapshots each mesh's initial `color`, `roughness`, and `metalness`. Toggling **Wireframe Mode** or switching **Material Finishes** (`Matte`, `Metallic`, `Glossy`, `Ceramic`) updates materials in place and cleanly restores original values when returning to `Original`.

3. **Procedural HDRI Environment Maps (`PMREMGenerator` + `RoomEnvironment`)**:
   - Rather than fetching external `.hdr` files that can fail due to CORS or offline networks, `hdriEnvironments.js` synthesizes studio, sunset, and showroom light scenes on the GPU using `PMREMGenerator.fromScene()`.

4. **3D-to-2D Hotspot Projection**:
   - Clicking the model in *Add Hotspot* mode casts a ray (`THREE.Raycaster`) from the pointer onto the model's mesh hierarchy to capture exact `[x, y, z]` world coordinates. Each animation frame projects those 3D coordinates into 2D viewport pixels (`vector.project(camera)`) to position interactive HTML annotation pins.

5. **Immediate Local Preview + Server Persistence**:
   - When a user selects a `.glb`/`.gltf` file, the viewer immediately renders it via `URL.createObjectURL(file)` for zero-latency feedback while uploading in parallel to `POST /api/models/upload`, then switches to the returned server URL.

6. **Resilient Storage Layer (`settingsStore.js`)**:
   - Mongoose connects to MongoDB via `MONGO_URI`. If `MONGO_URI` is not configured or MongoDB is unreachable in local development, the backend logs a warning and falls back to `backend/data/settings.json` so all API endpoints remain testable out of the box.

---

## 4. Folder Structure

```text
3d-product-viewer/
├── backend/
│   ├── src/
│   │   ├── config/db.js              # Mongoose connection + status helper
│   │   ├── middleware/upload.js      # Multer storage, .glb/.gltf filter, 50MB limit
│   │   ├── models/ViewerSetting.js   # Mongoose schema (color, wireframe, hotspots, timestamp)
│   │   ├── routes/
│   │   │   ├── modelRoutes.js        # POST /api/models/upload, GET /api/models
│   │   │   └── settingsRoutes.js     # POST/GET/DELETE /api/settings
│   │   ├── services/settingsStore.js # MongoDB + local JSON fallback abstraction
│   │   └── server.js                 # Express app, static /uploads, error handler
│   ├── uploads/                      # Persisted .glb/.gltf files
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/client.js             # Fetch wrapper for backend endpoints
│   │   ├── components/
│   │   │   ├── ViewerCanvas.jsx      # Three.js canvas, OrbitControls, GLTFLoader, hotspots
│   │   │   └── ControlPanel.jsx      # Upload, color picker, wireframe, material, HDRI, saved configs
│   │   ├── utils/
│   │   │   ├── hdriEnvironments.js   # Procedural PMREM studio/sunset/showroom maps
│   │   │   └── sampleModel.js        # Built-in 3D Studio Speaker product model
│   │   ├── App.jsx                   # Application state & API orchestration
│   │   ├── main.jsx                  # React entry point
│   │   └── styles.css                # Dark studio UI styling
│   ├── index.html
│   ├── vite.config.js                # Dev proxy (/api, /uploads -> localhost:5000)
│   └── package.json
├── render.yaml                       # Render Web Service blueprint for backend
├── README.md
└── TECHNICAL_DOCUMENTATION.md
```

---

## 5. Deployment Instructions

### Backend (Render / Railway)
1. Create a free MongoDB cluster on **MongoDB Atlas** and copy the connection string.
2. Deploy `backend/` as a Node Web Service on **Render** (or use `render.yaml`):
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Environment Variables**:
     - `MONGO_URI`: Your MongoDB Atlas URI
     - `CLIENT_ORIGIN`: Your deployed frontend URL (e.g., `https://your-app.vercel.app`)
     - `PORT`: `5000` (or platform default)

### Frontend (Vercel / Netlify)
1. Import the repository and set the root directory to `frontend`.
2. **Build Command**: `npm run build` | **Output Directory**: `dist`
3. **Environment Variable**:
   - `VITE_API_URL`: Your deployed backend URL (e.g., `https://3d-product-viewer-api.onrender.com`)
4. Deploy and verify `GET /api/health` and model upload/settings persistence.
