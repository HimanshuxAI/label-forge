# LabelForge

<p align="center">
  <strong>Offline-first, keyboard-driven data labeling platform for video & images.</strong><br>
  <em>Single binary • Zero dependencies • Air-gapped ready • Plugin extensible</em>
</p>

<p align="center">
  <a href="https://github.com/HimanshuxAI/label-forge/blob/main/LICENSE"><img alt="License" src="https://img.shields.io/github/license/HimanshuxAI/label-forge?color=blue"></a>
  <a href="https://github.com/HimanshuxAI/label-forge/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/HimanshuxAI/label-forge?style=social"></a>
  <a href="https://github.com/HimanshuxAI/label-forge/issues"><img alt="Issues" src="https://img.shields.io/github/issues/HimanshuxAI/label-forge"></a>
  <a href="https://github.com/HimanshuxAI/label-forge/pulls"><img alt="Pull Requests" src="https://img.shields.io/github/issues-pr/HimanshuxAI/label-forge"></a>
  <br>
  <img alt="Python" src="https://img.shields.io/badge/Python-3.11%2B-blue?logo=python">
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-0.112-009688?logo=fastapi">
  <img alt="React" src="https://img.shields.io/badge/React-18-61DAFB?logo=react">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.4-3178C6?logo=typescript">
  <img alt="Tailwind" src="https://img.shields.io/badge/Tailwind-3.4-38B2AC?logo=tailwindcss">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-ready-2496ED?logo=docker">
  <img alt="Platform" src="https://img.shields.io/badge/Platform-Linux%20%7C%20macOS%20%7C%20Windows-lightgrey">
</p>

---

## 🎯 Why LabelForge?

| Problem | Existing Tools | LabelForge |
|---|---|---|
| **Video → frames → labeling** | Manual ffmpeg → separate tool → import | **One linear flow** |
| **Air-gapped / offline** | Need PostgreSQL, Redis, MinIO, Nuclio | **Single binary, zero services** |
| **Keyboard-first speed** | Mouse-centric, shortcuts as afterthought | **Every action has a key** (200+ frames/hr) |
| **Deploy in 30 seconds** | Docker Compose (5+ containers), K8s Helm | `./labelforge` or `docker run` |
| **Review & QA workflow** | Enterprise-only or missing | **Built-in: submit → review → approve/reject** |
| **Plugin ecosystem** | Closed / complex SDK | **Drop `.py` in `~/.labelforge/plugins/`** |
| **ML-assisted labeling** | Remote backend, complex setup | **Local ONNX/TensorRT, zero config** |

---

## ✨ Features

### 🎬 Video-First Ingestion
- Drag-and-drop MP4, MOV, AVI, MKV, WebM
- **Frame extraction**: stride, keyframes-only, random %, time range
- Bundled static FFmpeg — works offline

### 🏷️ Class Definition
- Name, color, hotkey (1–9, a–z), type (box/polygon/keypoint/segmentation/classification)
- Attributes schema (occluded, truncated, difficult, custom)
- Drag-to-reorder, search, bulk import/export

### 🎯 Smart Sampling
- **Stride**: every N frames
- **Keyframes**: I-frames only (fast, small)
- **Random**: percentage with cap
- **Manual**: cherry-pick frames
- Preview before creating tasks

### ⌨️ Keyboard-Native Canvas *(v0.3+)*
| Action | Shortcut |
|---|---|
| Select class | `1`–`9`, `a`–`z` |
| Box tool | `B` |
| Polygon tool | `P` |
| Keypoint tool | `K` |
| Segmentation brush | `S` |
| Vertex select | `V` |
| Pan | `Space` + drag |
| Zoom | Scroll / `+` `-` / `0` (fit) |
| Next frame (save) | `N` / `→` |
| Previous frame | `B` / `←` |
| Delete selected | `Delete` / `D` (last) |
| Undo / Redo | `Ctrl+Z` / `Ctrl+Shift+Z` |
| Submit for review | `Enter` |
| Shortcuts help | `?` |

- **Auto-save** every 700ms + `sendBeacon` on tab close
- **Copy previous frame** annotations (`Ctrl+Shift+C`)
- **Interpolate** between keyframes for video
- **Attributes popover** on right-click

### 👥 Review & QA Workflow
```
Labeler: annotate → submit (Enter)
           ↓
Reviewer: queue → side-by-side diff → approve / reject + comment
           ↓
Export:   only approved annotations included
```
- Batch approve/reject
- Reviewer workload balancing
- Reopen rejected → labeler sees comments

### 📦 Export Formats (Plugins)
| Format | Use Case | Command |
|---|---|---|
| **YOLO** | Ultralytics, YOLOv5/v8/v9/v10 | `yolo` |
| **COCO** | Detectron2, MMDetection, FiftyOne | `coco` |
| **Pascal VOC** | Legacy pipelines, TensorFlow Object Detection API | `voc` |
| **CSV** | Spreadsheet audit, custom scripts | `csv` |
| **Custom** | Your format | `labelforge plugins add my_exporter.py` |

- Filter by status (approved / all / custom)
- Train/Val/Test split (configurable ratios)
- Versioned exports with metadata

### 🔌 Plugin System
```bash
# Install community plugin
labelforge plugins install https://github.com/user/labelforge-yolo-obb

# Or drop .py file
cp my_exporter.py ~/.labelforge/plugins/
labelforge restart
```

**Plugin Types:**
- **Exporter** — new export formats
- **Sampler** — custom frame sampling strategies
- **ML Backend** — local ONNX/TensorRT/PyTorch, remote HTTP

### 🤖 ML-Assisted Labeling *(v1.1+)*
- **ONNX Runtime** bundled — runs YOLO, RT-DETR, RTMDet locally
- **TensorRT** — Jetson Orin, desktop GPU acceleration
- **SAM (Segment Anything)** — click → polygon
- **Active Learning** — uncertainty sampling, diversity sampling

---

---

## 🚀 Quick Start

### Prerequisites

| Requirement | Version | Notes |
|-------------|---------|-------|
| **Python** | 3.11 or 3.12 | **Not 3.13+** (pydantic-core/cffi wheels not ready) |
| **Node.js** | 18+ | For frontend development |
| **FFmpeg** | 6+ | Bundled in binary/Docker; system install for source |
| **Docker** | 24+ | Optional, for containerized deploy |

> **macOS:** `brew install python@3.12 ffmpeg`
> **Ubuntu/Debian:** `sudo apt install python3.12 python3.12-venv ffmpeg`
> **Windows:** Use [Python 3.12 installer](https://python.org/downloads/release/python-3120/) + [FFmpeg](https://ffmpeg.org/download.html)

---

### 👥 Share with Your Team (3 Ways)

#### Way 1: Docker Compose — One Command (Easiest)
```bash
# Send this folder to your friend, then they run:
./run.sh docker
# or
docker compose up --build

# Open http://localhost:8080 and sign up
```

#### Way 2: Standalone Binary — No Installation Needed
```bash
# Build a single executable file
./build-binary.sh

# Send backend/dist/labelforge-macos (or -linux/-windows) to your friend
# They just run: ./labelforge-macos
# Open http://localhost:8080
```

#### Way 3: GitHub Repo — Clone & Run
```bash
# Your friend clones
git clone https://github.com/HimanshuxAI/label-forge.git
cd label-forge
./run.sh local    # or: ./run.sh docker
```

> 📖 See **START_HERE.md** for a friend-friendly walkthrough.

#### 🌍 Share over Internet (friend in different network)
```bash
# 1. Install ngrok: brew install ngrok
# 2. Add token: ngrok config add-authtoken YOUR_TOKEN (from ngrok.com)
# 3. Run:
./share.sh docker
# → Copy the https://xxx.ngrok-free.app URL → send to friend!
```

---

### Option 1: Docker (Easiest, Air-Gapped Ready)
```bash
# Pull pre-built image (when available)
docker pull ghcr.io/himanshuxai/label-forge:latest

# Or build locally
cd /path/to/label-forge
docker build -t labelforge .

# Run
docker run -d \
  -p 8080:8080 \
  -v labelforge-data:/data \
  -e LF_SECRET_KEY="your-secret-key" \
  labelforge

# → Web UI: http://localhost:8080
# → API:    http://localhost:8080/api
# → Docs:   http://localhost:8080/docs
```

**Air-gapped deploy:**
```bash
# On internet-connected machine
docker save ghcr.io/himanshuxai/label-forge:latest -o labelforge.tar

# Transfer to air-gapped machine
docker load -i labelforge.tar
docker run -d -p 8080:8080 -v labelforge-data:/data labelforge
```

---

### Option 2: From Source (Development)
```bash
# 1. Clone
git clone https://github.com/HimanshuxAI/label-forge
cd label-forge

# 2. Backend (Python 3.11/3.12 required)
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"

# 3. Frontend (separate terminal)
cd ../frontend
npm install
npm run dev

# 4. Run backend (separate terminal)
cd backend
source .venv/bin/activate
python -m app.main

# → Frontend: http://localhost:3000 (proxies to :8080)
# → Backend:  http://localhost:8080
# → API Docs: http://localhost:8080/docs
```

---

### Option 3: Single Binary (Coming Soon)
```bash
# Download from GitHub Releases (when published)
# Linux x86_64:
curl -L https://github.com/HimanshuxAI/label-forge/releases/latest/download/labelforge-linux-amd64 -o labelforge

# macOS Apple Silicon:
curl -L https://github.com/HimanshuxAI/label-forge/releases/latest/download/labelforge-darwin-arm64 -o labelforge

chmod +x labelforge
./labelforge
```

> **Note:** Binary releases require PyInstaller build on each platform. Not yet published.

---

### Option 4: Build Binary Yourself (PyInstaller)
```bash
cd backend
pip install pyinstaller

# Build frontend first
cd ../frontend && npm run build

# Build binary
cd ../backend
pyinstaller --clean --onefile \
  --name labelforge \
  --add-data "../frontend/dist:frontend/dist" \
  --add-data "app:app" \
  --hidden-import=sqlalchemy \
  --hidden-import=fastapi \
  --hidden-import=uvicorn \
  --hidden-import=jwt \
  --hidden-import=passlib \
  --hidden-import=apscheduler \
  --hidden-import=ffmpeg \
  --hidden-import=onnxruntime \
  --hidden-import=email_validator \
  app/main.py

# Binary at: backend/dist/labelforge
```

## 📖 5-Minute Tutorial

### 1. Create Project
```
http://localhost:8080 → "New Project" → Name: "Ring Detection" → Type: Detection
```

### 2. Define Classes
```
Classes → "Add Class" × 6:
  1. bottle  (hotkey: 1, color: #64748b)
  2. green   (hotkey: 2, color: #16a34a)
  3. red     (hotkey: 3, color: #dc2626)
  4. blue    (hotkey: 4, color: #2563eb)
  5. yellow  (hotkey: 5, color: #ca8a04)
  6. hand    (hotkey: 6, color: #9333ea)
```

### 3. Ingest Video
```
Ingest → Drag video.mp4 → "Extract Frames" → Stride: 5 → "Create Tasks"
```

### 4. Label
```
Labeling → "Next Task" (or press N)
  • Press 1–6 to select class
  • Drag to draw box
  • Right-click to delete
  • N → next frame (auto-saves)
  • Enter → submit for review
```

### 5. Review (if multi-user)
```
Review → Queue shows submitted tasks
  • Side-by-side diff
  • Approve / Reject + comment
```

### 6. Export
```
Export → Format: YOLO → Filter: Approved → Split: 80/20 → Generate
→ Download .zip → Unzip → data.yaml + images/ + labels/
```

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      LabelForge Binary                       │
├─────────────────────────────────────────────────────────────┤
│  FastAPI + Uvicorn (API + WebSocket + Static Files)         │
│  ├── /api/*        → REST endpoints                         │
│  ├── /ws/*         → Real-time progress, presence           │
│  └── /               → React SPA (built-in)                 │
├─────────────────────────────────────────────────────────────┤
│  SQLite (embedded) + SQLAlchemy 2.0                         │
│  ├── Projects, Classes, Media, Tasks, Annotations, Reviews  │
│  └── Exports, Users, Plugin metadata                        │
├─────────────────────────────────────────────────────────────┤
│  Plugin Registry (dynamic .py loading)                      │
│  ├── Exporters: YOLO, COCO, VOC, CSV, ...                   │
│  ├── Samplers: Stride, Random, Keyframe, ...                │
│  └── ML Backends: ONNX, TensorRT, HTTP, ...                 │
├─────────────────────────────────────────────────────────────┤
│  Local FS Storage (~/.labelforge/)                          │
│  ├── label_forge.db        → SQLite database                │
│  ├── media/                → Original uploads               │
│  ├── frames/               → Extracted frames               │
│  ├── exports/              → Generated .zip files           │
│  ├── plugins/              → User .py plugins               │
│  └── logs/                 → Rotating logs                  │
└─────────────────────────────────────────────────────────────┘
```

**Zero External Dependencies:**
- ❌ No PostgreSQL, MySQL
- ❌ No Redis, RabbitMQ
- ❌ No MinIO, S3
- ❌ No Celery, Nuclio
- ✅ SQLite + Thread Pool + Bundled FFmpeg

---

## 🔧 Configuration

### Environment Variables
```bash
export LF_DATA_DIR=/custom/path          # Default: ~/.labelforge
export LF_PORT=8080                       # Default: 8080
export LF_HOST=0.0.0.0                    # Default: 0.0.0.0
export LF_SECRET_KEY=super-secret-key     # Change in production!
export LF_DEBUG=false                     # Default: false
```

### Config File (`~/.labelforge/labelforge.toml`)
```toml
[app]
port = 8080
host = "0.0.0.0"
debug = false

[database]
url = "sqlite+aiosqlite:///label_forge.db"

[storage]
backend = "local"
# backend = "s3"
# s3_endpoint = "https://s3.example.com"
# s3_bucket = "labelforge"
# s3_access_key = "..."
# s3_secret_key = "..."

[ml]
default_backend = "onnx"
onnx_model_path = "models/yolov8s.onnx"
tensorrt_engine_path = "models/yolov8s.engine"

[plugins]
auto_load = true
directories = ["plugins", "/opt/labelforge/plugins"]
```

---

## 🔌 Plugin Development

### Exporter Plugin
```python
# my_exporter.py
from labelforge.sdk import Exporter, register
from pathlib import Path

class MyExporter(Exporter):
    name = "my_format"
    version = "1.0.0"
    description = "Custom format for internal pipeline"
    output_ext = ".json"

    def export(self, project, annotations, out_dir: Path) -> Path:
        # project: Project ORM
        # annotations: List[Annotation ORM]
        # out_dir: temporary directory
        output = {"project": project.name, "annotations": []}
        for ann in annotations:
            output["annotations"].append({
                "class": ann.class_.name,
                "type": ann.type,
                "data": ann.data,
            })
        result = out_dir / f"export_{project.id}.json"
        result.write_text(json.dumps(output, indent=2))
        return result

register(MyExporter)
```

```bash
# Install
labelforge plugins install my_exporter.py
# Or drop in ~/.labelforge/plugins/
```

### ML Backend Plugin
```python
# yolov8_backend.py
from labelforge.sdk import MLBackend, register
import numpy as np
import onnxruntime as ort

class YOLOv8Backend(MLBackend):
    name = "yolov8"
    version = "1.0.0"
    description = "YOLOv8 via ONNX Runtime"

    def __init__(self, model_path: str):
        self.session = ort.InferenceSession(model_path)

    def predict(self, frame: np.ndarray) -> List[Annotation]:
        # Preprocess, run, postprocess → List[Annotation]
        return annotations

    def train(self, project_id: int) -> None:
        # Optional: fine-tune on project data
        pass

register(YOLOv8Backend)
```

---

## 🐳 Deployment

### Docker Compose (Production)
```yaml
# docker-compose.prod.yml
services:
  labelforge:
    image: himanshuxai/label-forge:latest
    ports: ["8080:8080"]
    volumes:
      - labelforge-data:/data
      - ./labelforge.toml:/app/labelforge.toml:ro
    environment:
      - LF_DATA_DIR=/data
      - LF_SECRET_KEY=${LF_SECRET_KEY}
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8080/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3

volumes:
  labelforge-data:
```

### Reverse Proxy (Nginx)
```nginx
server {
    listen 80;
    server_name label.yourdomain.com;

    location / {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # WebSocket support
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

### Systemd Service
```ini
# /etc/systemd/system/labelforge.service
[Unit]
Description=LabelForge Data Labeling Platform
After=network.target

[Service]
Type=simple
User=labelforge
WorkingDirectory=/opt/labelforge
ExecStart=/opt/labelforge/labelforge
Environment=LF_DATA_DIR=/var/lib/labelforge
Environment=LF_SECRET_KEY=your-secret-key
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

---

## 🧪 Testing

```bash
# Backend
cd backend
pip install -e ".[dev]"
pytest -v --cov=app --cov-report=html

# Frontend
cd frontend
npm install
npm run typecheck
npm run lint
npm test

# E2E (Playwright)
npm run test:e2e
```

---

## 🤝 Contributing

We welcome contributions! Please read our [Contributing Guide](CONTRIBUTING.md) first.

### Development Setup
```bash
git clone https://github.com/HimanshuxAI/label-forge
cd label-forge

# Backend (Python 3.11/3.12)
cd backend
python3.12 -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
pre-commit install

# Frontend
cd ../frontend
npm install
```

### PR Checklist
- [ ] Tests pass (`pytest`, `npm test`)
- [ ] Typecheck passes (`mypy`, `tsc --noEmit`)
- [ ] Lint passes (`ruff`, `eslint`)
- [ ] Docs updated if API changed
- [ ] CHANGELOG.md updated

### Plugin Contributions
Submit to [awesome-labelforge](https://github.com/HimanshuxAI/awesome-labelforge) or open a PR in `plugins/community/`.

---

## 📄 License

**Apache 2.0** — see [LICENSE](LICENSE) for details.

> **TL;DR:** Free for commercial use, modification, distribution. Patent grant included. No liability.

---

## 🙏 Acknowledgments

- **CVAT** — Inspiration for video annotation workflows
- **Label Studio** — Multi-modal architecture, ML backend pattern
- **Make Sense** — Keyboard-first UX philosophy
- **Ultralytics** — YOLO export format, training scripts
- **Fabric.js** — Canvas rendering engine
- **FastAPI** — Modern Python API framework
- **React + Tailwind** — Frontend stack

---

## 📞 Support & Community

| Channel | Purpose |
|---|---|
| [GitHub Issues](https://github.com/HimanshuxAI/label-forge/issues) | Bug reports, feature requests |
| [GitHub Discussions](https://github.com/HimanshuxAI/label-forge/discussions) | Questions, ideas, showcase |
| [Discord](https://discord.gg/label-forge) | Real-time chat, community help *(invite coming soon)* |
| [Documentation](https://github.com/HimanshuxAI/label-forge/tree/main/docs) | Full documentation |

---

## 🌟 Star History

[![Star History Chart](https://api.star-history.com/svg?repos=HimanshuxAI/label-forge&type=Date)](https://star-history.com/#HimanshuxAI/label-forge&Date)

---

<p align="center">
  <strong>Made with ❤️ for ML teams who label data.</strong><br>
  <em>If LabelForge saves you time, please ⭐ the repo!</em>
</p>