# LabelForge — Improvement Plan & Competitive Analysis

## Executive Summary

**Goal:** Make LabelForge the best offline-first, keyboard-driven, plugin-extensible labeling tool for small ML teams (2–20 people) who need video support, air-gapped operation, and zero-config deployment.

**Differentiation:** Not a CVAT clone. Not a Label Studio clone. A **purpose-built tool for video→frames→labeling→export** with keyboard-first UX, single-binary deployment, and local ML backends.

---

## Competitive Landscape (2024/2025)

| Tool | Strengths | Weaknesses | License |
|---|---|---|---|
| **CVAT** | Video tracks, 3D cuboids, 20+ export formats, Nuclio ML backend, active community | Heavy (Django + PostgreSQL + Redis + Nuclio), complex deploy, mouse-centric, QA features in Enterprise | MIT |
| **Label Studio** | Multi-modal (text/audio/video), customizable UI via XML, ML backend SDK, active learning | Complex setup, many QA features Enterprise-only, customization requires React/TypeScript expertise | Apache 2.0 |
| **Make Sense** | Zero-setup (browser only), keyboard shortcuts, YOLO/COCO/VOC export | No video, no collaboration, no review workflow, limited annotation types | GPL-3.0 |
| **LabelImg** | Simple, cross-platform, YOLO/PascalVOC | Boxes only, no video, no team features, unmaintained | MIT |
| **LabelForge (Target)** | **Single binary, offline-first, keyboard-native, video→frames pipeline, plugin SDK, review workflow** | Early stage, no 3D, no audio/text, no cloud sync | Apache 2.0 |

---

## Critical Gaps to Close (Priority Order)

### P0 — Must Have for v1.0

| # | Feature | Why | Effort |
|---|---|---|---|
| 1 | **Validation split in data.yaml** | Training needs train/val; current exports only `train: images` | 1 day |
| 2 | **Auto 80/20 split on task creation** | Users shouldn't manually split frames | 2 days |
| 3 | **Labeling canvas (Fabric.js) — Box tool** | Core value prop; currently placeholder | 5 days |
| 4 | **Keyboard shortcuts engine** | Differentiator; must work in canvas | 3 days |
| 5 | **Auto-save + sendBeacon on close** | Data loss prevention | 1 day |
| 6 | **YOLO/COCO/VOC export working end-to-end** | Current code untested | 3 days |
| 7 | **Dockerfile + PyInstaller spec** | Single-binary promise | 2 days |
| 8 | **README + docs + screenshots** | Adoption blocker | 2 days |

### P1 — Should Have for v1.1

| # | Feature | Why | Effort |
|---|---|---|---|
| 9 | **Polygon / Keypoint / Segmentation tools** | Parity with CVAT for detection/pose/seg | 10 days |
| 10 | **Attributes panel (occluded, truncated, difficult)** | Quality specs requirement | 2 days |
| 11 | **ML backend plugin (ONNX Runtime)** | Auto-labeling / pre-labeling | 5 days |
| 12 | **Active learning sampler (uncertainty)** | Reduce labeling effort | 3 days |
| 13 | **Review diff view (side-by-side)** | QA workflow | 3 days |
| 14 | **Project cloning / templating** | Team workflows | 1 day |
| 15 | **Dark mode** | User preference | 1 day |

### P2 — Nice to Have for v1.2+

| # | Feature | Why |
|---|---|---|
| 16 | **3D cuboid / point cloud support** | Autonomous driving use cases |
| 17 | **Audio / text annotation** | Multi-modal parity with Label Studio |
| 18 | **Custom labeling interface builder (XML/JSON)** | Flexible UI like Label Studio |
| 19 | **Webhooks / API for CI/CD integration** | MLOps pipelines |
| 20 | **Annotation analytics dashboard** | Class balance, annotator velocity, edge case detection |

---

## Technical Debt to Address

| Area | Issue | Fix |
|---|---|---|
| **Frontend routing** | Uses Next.js-style `(auth)` folders but Vite doesn't support route groups | Rename to flat routes or use React Router v6 layout routes |
| **API types** | `TaskResponse` imports `MediaType` but schemas use string enum | Align types |
| **WebSocket auth** | Token in query param (logged in server logs) | Use cookie or header upgrade |
| **FFmpeg probe** | Sync call blocks event loop | Move to thread pool / background job |
| **Error handling** | Raw HTTPException, no standardized error codes | RFC 7807 Problem Details |
| **Tests** | Zero tests | pytest + Playwright E2E |
| **Migrations** | `create_all` only, no Alembic migrations | Add Alembic |
| **Logging** | Print statements only | Structured JSON logging (structlog) |

---

## Architecture Improvements

### 1. Plugin System → First-Class SDK
```python
# Current: Abstract base classes in registry.py
# Target: Installable package `labelforge-sdk`
pip install labelforge-sdk

from labelforge.sdk import Exporter, Sampler, MLBackend, register

class MyExporter(Exporter):
    name = "my_format"
    def export(self, project, annotations, out_dir): ...

register(MyExporter)
```

### 2. ML Backend Protocol
```python
# Standardize interface for local + remote backends
class MLBackend(Protocol):
    async def predict(self, frame: np.ndarray) -> List[Annotation]: ...
    async def train(self, project_id: int) -> ModelInfo: ...
    async def health(self) -> bool: ...

# Built-ins: ONNX Runtime, TensorRT, PyTorch (local), HTTP (remote)
```

### 3. Task Queue → SQLite + Background Workers
```python
# Replace APScheduler with proper job queue
# Table: jobs (id, type, payload_json, status, result_json, created_at, started_at, finished_at)
# Workers: `labelforge worker` CLI command
```

### 4. Configuration → TOML + Environment
```toml
# labelforge.toml
[app]
port = 8080
data_dir = "~/.labelforge"

[database]
url = "sqlite+aiosqlite:///label_forge.db"

[storage]
backend = "local"  # or "s3"
# s3 config...

[ml]
default_backend = "onnx"
onnx_model_path = "models/yolov8s.onnx"
```

---

## UX/UI Improvements (Research-Based)

### From CVAT/Label Studio Analysis:

| Pattern | Adopt? | Implementation |
|---|---|---|
| **Label specs / guidelines panel** | ✅ | Markdown file per project, shown in sidebar |
| **Keyboard shortcut overlay (? key)** | ✅ | Already in Pro Labeler, move to main app |
| **Quick annotation (R=rect, P=polygon)** | ✅ | Single-key tool switching |
| **Copy previous frame annotations** | ✅ | `Ctrl+Shift+C` → interpolate for video |
| **Zoom to fit annotation (F)** | ✅ | Frame selected annotation |
| **Attribute popover on select** | ✅ | Right-click → attributes menu |
| **Class imbalance indicator** | ✅ | Warning badge in class list |
| **Annotation history / timeline** | ✅ | Per-task undo stack + visual timeline |
| **Filter by: class, status, annotator, date** | ✅ | Already in API, add UI |

### From Make Sense / LabelImg:
| Pattern | Adopt? |
|---|---|
| **Drag-and-drop class reorder** | ✅ (already) |
| **Color picker with palette** | ✅ (already) |
| **Export format selector with preview** | ✅ (placeholder) |

---

## Documentation Strategy

### 1. README.md (This file — comprehensive)
- Badges, hero, quick start, features, architecture, plugins, contributing

### 2. docs/ (MkDocs + Material theme)
```
docs/
├── index.md                    # Landing
├── getting-started/
│   ├── installation.md         # Binary, Docker, Source
│   ├── quickstart.md           # 5-min tutorial
│   └── concepts.md             # Projects, Tasks, Annotations
├── user-guide/
│   ├── projects.md
│   ├── media-ingest.md
│   ├── class-definition.md
│   ├── sampling.md
│   ├── labeling-canvas.md
│   ├── review-workflow.md
│   └── exporting.md
├── admin-guide/
│   ├── deployment.md
│   ├── configuration.md
│   ├── backup-restore.md
│   └── troubleshooting.md
├── developer-guide/
│   ├── architecture.md
│   ├── plugin-sdk.md
│   ├── ml-backends.md
│   ├── api-reference.md
│   └── contributing.md
└── reference/
    ├── keyboard-shortcuts.md
    ├── export-formats.md
    └── faq.md
```

### 3. In-App Help
- `?` key → shortcut overlay
- `H` key → contextual help panel
- Tooltips on every button
- Empty states with guided actions

---

## Release Plan

| Version | Date | Scope |
|---|---|---|
| **v0.1.0** | Week 1 | Scaffold (done) |
| **v0.2.0** | Week 2–3 | P0 items 1–8 (core loop works) |
| **v0.3.0** | Week 4–5 | Labeling canvas (boxes) + shortcuts |
| **v0.4.0** | Week 6–7 | Polygon/Keypoint + attributes |
| **v0.5.0** | Week 8 | Review workflow + diff view |
| **v1.0.0** | Week 9–10 | Export tested, Docker, binary, docs, README |
| **v1.1.0** | Month 3 | ML backend (ONNX), active learning |
| **v1.2.0** | Month 4 | Segmentation, 3D, audio/text plugins |

---

## Success Metrics

| Metric | Target |
|---|---|
| **Time to first label** (fresh install → first box) | < 5 minutes |
| **Frames labeled/hour** (keyboard user) | > 200 |
| **Export success rate** (YOLO/COCO/VOC) | 100% |
| **Binary size** | < 150 MB |
| **Cold start time** | < 3 seconds |
| **GitHub stars** (6 months) | 500+ |
| **Docker pulls** (monthly) | 1,000+ |

---

## Immediate Next Steps (This Week)

1. **Fix frontend routing** — flatten route groups, use React Router layout routes
2. **Implement validation split** — add `val` to data.yaml, auto-split on task creation
3. **Build labeling canvas (Box tool)** — Fabric.js, keyboard shortcuts, auto-save
4. **Write README.md** — comprehensive, with badges, screenshots, quickstart
5. **Add GitHub Actions CI** — lint, typecheck, test, build binary + docker
6. **Create Dockerfile** — multi-stage, static FFmpeg, non-root user
7. **PyInstaller spec** — single binary build

---

*This plan is a living document. Update per sprint retrospective.*