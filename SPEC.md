# LabelForge — Open-Source Data Labeling Platform (Fully Offline)

**Tagline:** *From raw video to training-ready dataset in one flow. No cloud. No network. Ever.*

---

## 1. Vision & Positioning

| | |
|---|---|
| **Problem** | CVAT/Label Studio are powerful but heavy, complex to deploy, and keyboard-hostile. Lightweight tools (LabelImg, makesense.ai) lack video, collaboration, and review workflows. Cloud SaaS requires internet and leaks data. |
| **Solution** | Single binary or Docker image. Runs 100% offline. Video-first ingestion → class definition → frame sampling → keyboard-optimized labeling → review → export. Extensible via local plugins. |
| **Target users** | ML teams (2–20 people) who label weekly, need video support, require air-gapped / offline operation, hate Kubernetes. |
| **Differentiators** | • Video → frames → classes → labeling in one linear flow<br>• Keyboard-first (no mouse required)<br>• Plugin system for exporters / samplers / ML-assisted labeling (all local)<br>• Built-in review & approval workflow<br>• Single binary / Docker image, zero config, zero external services |

---

## 2. Core Workflow (The "Happy Path")

```
┌─────────────┐   ┌─────────────┐   ┌─────────────┐   ┌─────────────┐   ┌─────────────┐
│ 1. CREATE   │──▶│ 2. INGEST   │──▶│ 3. DEFINE   │──▶│ 4. SAMPLE   │──▶│ 5. LABEL    │
│  PROJECT    │   │  VIDEO/IMG  │   │  CLASSES    │   │  FRAMES     │   │  (KEYBOARD) │
└─────────────┘   └─────────────┘   └─────────────┘   └─────────────┘   └─────────────┘
                                                                    │
                                                                    ▼
┌─────────────┐   ┌─────────────┐   ┌─────────────┐   ┌─────────────┐
│ 9. EXPORT   │◀──│ 8. REVIEW   │◀──│ 7. ASSIGN   │◀──│ 6. PROGRESS │
│ (PLUGINS)   │   │  & APPROVE  │   │  TASKS      │   │  TRACKING   │
└─────────────┘   └─────────────┘   └─────────────┘   └─────────────┘
```

**Step details:**

1. **Create Project** — name, description, annotation type (detection/segmentation/pose/classification)
2. **Ingest** — drag/drop videos (mp4, mov, avi) or images (jpg, png, webp); auto-extract frames with configurable stride/range (uses bundled ffmpeg)
3. **Define Classes** — name, color, hotkey (1–9, a–z), type (box/polygon/keypoint/segmentation), attributes (occluded, truncated, etc.)
4. **Sample Frames** — stride, random %, keyframe-only, manual select; creates "tasks" (frame + metadata)
5. **Label** — keyboard-optimized canvas (our Pro Labeler evolved), multi-user, real-time presence (local WebSocket)
6. **Progress** — dashboard: % done, per-class distribution, labeler velocity, ETA
7. **Assign** — auto-assign by workload, or manual; task states: `unassigned` → `in_progress` → `submitted` → `approved` / `rejected`
8. **Review** — side-by-side diff, approve/reject with comments, reopen
9. **Export** — plugin system: YOLO, COCO, VOC, TFRecord, custom; versioned exports to local disk

---

## 3. Data Model

```
Project
  ├─ id, name, description, annotation_type, created_at, owner_id
  ├─ members (ProjectMember: user_id, role: owner/admin/labeler/reviewer)
  ├─ classes (Class: name, color, hotkey, type, attributes_schema, order)
  ├─ media (Media: id, filename, type: video/image, fps, duration, frame_count, storage_path)
  ├─ tasks (Task: id, project_id, media_id, frame_index, frame_number, status, assignee_id, created_at, updated_at)
  │     status: unassigned | in_progress | submitted | approved | rejected
  ├─ annotations (Annotation: id, task_id, user_id, class_id, type, data_json, created_at, updated_at)
  │     data_json: {box: {cx,cy,w,h}, polygon: [[x,y],...], keypoints: [[x,y,v],...], segmentation: rle}
  ├─ reviews (Review: id, task_id, reviewer_id, decision: approve/reject, comment, created_at)
  └─ exports (Export: id, project_id, format, filter_query, file_path, created_by, created_at)
```

---

## 4. Plugin Architecture

```python
# label_forge/plugins/base.py
from abc import ABC, abstractmethod
from typing import Any, Dict, List
from pathlib import Path

class Exporter(ABC):
    name: str
    version: str = "1.0.0"
    description: str = ""
    output_ext: str = ".zip"

    @abstractmethod
    def export(self, project, annotations: List[Any], out_dir: Path) -> Path:
        pass


class Sampler(ABC):
    name: str
    version: str = "1.0.0"
    description: str = ""

    @abstractmethod
    def sample(self, media, config: Dict[str, Any]) -> List[int]:
        pass


class MLBackend(ABC):
    name: str
    version: str = "1.0.0"
    description: str = ""

    @abstractmethod
    def predict(self, frame) -> List[Any]:
        pass

    @abstractmethod
    def train(self, project) -> None:
        pass
```

**Built-in plugins (core, zero external deps):**
- `exporter.yolo` — YOLOv8 txt + data.yaml
- `exporter.coco` — COCO JSON
- `exporter.voc` — Pascal VOC XML
- `exporter.csv` — Flat CSV for spreadsheet review
- `sampler.stride` — every N frames
- `sampler.random` — random %
- `sampler.keyframe` — I-frames only (uses ffmpeg)
- `ml_backend.onnx` — Local ONNX Runtime inference (optional, bundled)
- `ml_backend.tensorrt` — TensorRT engine inference (Jetson, optional)

**User plugins:** Drop `.py` files in `~/.labelforge/plugins/` — auto-loaded on restart.

---

## 5. Tech Stack (Zero External Services)

| Layer | Choice | Rationale |
|---|---|---|
| **API** | FastAPI + SQLAlchemy 2.0 + Alembic | Async, type-safe, fast, zero external deps |
| **DB** | SQLite (embedded) + SQLCipher optional | Single file, no server, works offline, encrypted option |
| **Auth** | Local JWT + bcrypt, no OIDC | No identity provider needed |
| **Storage** | Local filesystem only | No S3, no network storage |
| **Task queue** | SQLite-backed (APScheduler) or thread pool | No Redis, no Celery worker process |
| **Realtime** | WebSocket (FastAPI native) | Works on localhost only |
| **Frontend** | React 18 + TypeScript + Vite + Tailwind | Builds to static files, served by FastAPI |
| **Canvas** | Fabric.js (bundled) | Polygon/keypoint/segmentation, no CDN |
| **Video** | FFmpeg (static binary bundled) | Frame extraction, keyframe detection |
| **Deploy** | Single binary (PyInstaller) or Docker | `./labelforge` runs everything |
| **Tests** | pytest + Playwright (headless) | Fully offline CI |

---

## 6. API Surface (REST + WS)

```
POST   /api/auth/register          # First run only — creates owner
POST   /api/auth/login
GET    /api/auth/me

# Projects
POST   /api/projects
GET    /api/projects
GET    /api/projects/{id}
PATCH  /api/projects/{id}
DELETE /api/projects/{id}
GET    /api/projects/{id}/stats
GET    /api/projects/{id}/progress

# Classes
POST   /api/projects/{id}/classes
GET    /api/projects/{id}/classes
PATCH  /api/projects/{id}/classes/{cid}
DELETE /api/projects/{id}/classes/{cid}
POST   /api/projects/{id}/classes/reorder

# Media
POST   /api/projects/{id}/media          # multipart upload (local files only)
GET    /api/projects/{id}/media
GET    /api/projects/{id}/media/{mid}
DELETE /api/projects/{id}/media/{mid}
POST   /api/projects/{id}/media/{mid}/extract-frames  # sync, shows progress

# Tasks
POST   /api/projects/{id}/tasks/sample   # create tasks from sampler
GET    /api/projects/{id}/tasks
GET    /api/projects/{id}/tasks/{tid}
PATCH  /api/projects/{id}/tasks/{tid}    # assign, status
GET    /api/projects/{id}/tasks/next     # get next unassigned for user

# Annotations
GET    /api/tasks/{tid}/annotations
POST   /api/tasks/{tid}/annotations
PATCH  /api/tasks/{tid}/annotations/{aid}
DELETE /api/tasks/{tid}/annotations/{aid}
POST   /api/tasks/{tid}/annotations/bulk

# Review
POST   /api/tasks/{tid}/review
GET    /api/projects/{id}/reviews

# Export
POST   /api/projects/{id}/exports
GET    /api/projects/{id}/exports
GET    /api/exports/{eid}/download

# Plugins
GET    /api/plugins/exporters
GET    /api/plugins/samplers
GET    /api/plugins/ml-backends

# WebSocket (single connection per tab)
WS     /api/ws/projects/{id}   # presence, progress, task updates

# Health / Info
GET    /api/health
GET    /api/version
```

---

## 7. Frontend Architecture

```
src/
├── app/                    # Route groups
│   ├── (auth)/login, register
│   ├── (dashboard)/projects, settings
│   └── (project)/
│       ├── layout.tsx      # Project shell + sidebar
│       ├── overview/       # Stats, progress, recent activity
│       ├── ingest/         # Upload, frame extraction config
│       ├── classes/        # Class manager (drag reorder, hotkeys)
│       ├── sampling/       # Sampler config + preview
│       ├── labeling/
│       │   ├── page.tsx    # Task list + filter
│       │   └── canvas/     # The labeler (separate route for fullscreen)
│       ├── review/         # Review queue, diff view
│       └── export/         # Format picker, history
├── components/
│   ├── ui/                 # Button, Input, Modal, Toast, Tooltip, etc.
│   ├── canvas/             # Fabric.js wrapper, tools, toolbar
│   ├── labeling/           # ClassPicker, ShortcutsHelp, SaveIndicator
│   └── project/            # ProjectCard, MemberAvatar, StatusBadge
├── hooks/
│   ├── useProject.ts
│   ├── useTasks.ts
│   ├── useAnnotations.ts
│   ├── useWebSocket.ts
│   └── useKeyboard.ts
├── lib/
│   ├── api.ts              # Typed fetch wrapper
│   ├── plugins.ts          # Plugin registry
│   └── constants.ts
└── types/                  # Shared TypeScript types (mirrors API)
```

**Build output:** `dist/` — static files served by FastAPI at `/` (SPA fallback).

---

## 8. Labeling Canvas — Feature Matrix

| Feature | Box | Polygon | Keypoint | Segmentation | Classification |
|---|---|---|---|---|---|
| Draw | ✓ | ✓ | ✓ | ✓ (brush) | ✓ (click) |
| Edit vertices | ✓ | ✓ | ✓ | — | — |
| Move/rotate/scale | ✓ | ✓ | ✓ | — | — |
| Copy/paste | ✓ | ✓ | ✓ | — | — |
| Duplicate (D) | ✓ | ✓ | ✓ | — | — |
| Attributes panel | ✓ | ✓ | ✓ | ✓ | ✓ |
| Occluded / truncated | ✓ | ✓ | ✓ | ✓ | — |
| Keyboard shortcuts | Full | Full | Full | Partial | Full |
| ML-assisted (ONNX) | — | ✓ | — | ✓ | — |
| Interpolation (video) | ✓ | ✓ | ✓ | — | — |

**Keyboard map (extendable per project):**
```
1–9, a–z     Select class
V            Select tool (vertex)
B            Box tool
P            Polygon tool
K            Keypoint tool
S            Segmentation brush
Esc          Cancel / deselect
Delete       Delete selected
Ctrl+Z / Y   Undo / redo
Space+Drag   Pan
Scroll       Zoom
N / →        Next task (save)
B / ←        Previous task
Enter        Submit for review
```

---

## 9. Review Workflow

```
Labeler submits  ──▶  Task status: submitted
                        │
                        ▼
              Reviewer sees in queue
                        │
        ┌───────────────┴───────────────┐
        ▼                               ▼
   Approve                          Reject
        │                               │
        ▼                               ▼
   Task: approved              Task: rejected
   Export includes             Labeler sees
   this annotation             comment, reopens
```

- Side-by-side diff (original vs annotated)
- Per-annotation comments
- Batch approve/reject
- Reviewer workload balancing

---

## 10. Deployment (Fully Offline)

### Single Binary (Recommended)
```bash
# Download on internet-connected machine
curl -L https://github.com/label-forge/label-forge/releases/latest/download/labelforge-linux-amd64 -o labelforge
chmod +x labelforge

# Transfer to air-gapped machine (USB, scp, etc.)
# Run
./labelforge
# → Web UI: http://localhost:8080
# → API:    http://localhost:8080/api
# → Docs:   http://localhost:8080/docs
```

**What the binary contains:**
- Compiled Python (PyInstaller) with FastAPI + Uvicorn
- SQLite database (`~/.labelforge/label_forge.db`)
- React frontend (built static files, served by FastAPI)
- All plugins (built-in + user `~/.labelforge/plugins/`)
- FFmpeg (static) for video frame extraction

### Docker (Air-Gapped Compatible)
```bash
# Build once on internet-connected machine
docker build -t labelforge:latest .
docker save labelforge:latest -o labelforge.tar

# Transfer tar to air-gapped machine
docker load -i labelforge.tar
docker run -d -p 8080:8080 -v labelforge-data:/data labelforge:latest
```

### Docker Compose (Dev, Fully Offline After Build)
```yaml
services:
  labelforge:
    build: .
    ports: ["8080:8080"]
    volumes:
      - labelforge-data:/data
      - ./plugins:/app/plugins:ro    # optional local plugins
    environment:
      - LF_DATA_DIR=/data
      - LF_PORT=8080
volumes:
  labelforge-data:
```
**No external services.** No PostgreSQL, Redis, MinIO, Celery. Everything in-process.

### Data Directory Layout
```
~/.labelforge/                    # or $LF_DATA_DIR
├── label_forge.db                # SQLite (all metadata)
├── media/                        # Original videos/images (user-managed)
├── frames/                       # Extracted frames (project/media/frame_xxxx.jpg)
├── exports/                      # Generated export zips
├── plugins/                      # User-installed plugins (.py files)
└── logs/                         # Rotating log files
```

---

## 11. Roadmap (Offline-First)

| Phase | Scope | Target |
|---|---|---|
| **M0** | Spec, repo, CI, single-binary build | Week 1 |
| **M1** | Auth (local), Projects CRUD, Classes CRUD, Media upload + frame extraction (ffmpeg) | Week 2–3 |
| **M2** | Task sampling, Labeling canvas (boxes only), Basic save/next | Week 4–5 |
| **M3** | Polygons, Keypoints, Segmentation brush, Attributes | Week 6–8 |
| **M4** | Review workflow, Assignment, Progress dashboard | Week 9–10 |
| **M5** | Export plugins (YOLO, COCO, VOC), Plugin SDK | Week 11–12 |
| **M6** | ML backend plugin (local ONNX/TensorRT), Active learning sampler | Week 13–15 |
| **M7** | Single binary release, Docs, Demo video, Launch | Week 16 |

---

## 12. Open Source Strategy (Offline-Friendly)

- **License:** Apache 2.0 (per GitHub repo)
- **Distribution:** GitHub Releases (binaries), Docker Hub (images), source tarballs
- **No telemetry, no phone-home, no license server**
- **Plugin marketplace:** GitHub topics + local plugin folder (no central registry needed)
- **Air-gap install:** `docker load` or copy binary + run

---

## 13. Immediate Next Steps

1. **Initialize repo** with this SPEC as `SPEC.md`
2. **Scaffold backend** (FastAPI + SQLAlchemy + Alembic + APScheduler)
3. **Scaffold frontend** (React + TS + Vite + Tailwind + shadcn/ui)
4. **Dockerfile** for single-image build
5. **PyInstaller spec** for single binary
6. **CI/CD** (GitHub Actions: lint, typecheck, test, build binary + docker image)
7. **Implement M1** — auth, projects, classes, media ingestion

---

*This spec is the contract. Every PR must reference a SPEC section. Changes to SPEC require an RFC issue.*