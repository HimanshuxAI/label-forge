# LabelForge — Project Planning

**Date:** 21 November 2026
**Author:** Himanshu
**Status:** Initial planning document

---

## 🎯 Vision

Build an **offline-first, keyboard-driven data labeling platform** for video & images that anyone can run with a single command — no cloud, no complex setup.

## 🏗️ Architecture

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | React 18 + TypeScript + Vite + Tailwind | Fast dev, type-safe, modern DX |
| Backend | FastAPI + SQLAlchemy (async) + SQLite | Zero-config DB, async performance |
| Packaging | PyInstaller single binary + Docker | Air-gapped ready, one-file deploy |
| ML | ONNX Runtime (local) | Zero-config model inference |

## 📋 Core Features (MVP)

1. **Auth** — register/login with JWT, roles (owner/admin/labeler/reviewer)
2. **Projects** — CRUD, team members with roles
3. **Ingest** — drag-drop video/image upload, frame extraction (stride/keyframes)
4. **Classes** — name, color, hotkey, type (box/polygon/keypoint/segmentation)
5. **Labeling** — canvas with bounding boxes, keyboard shortcuts, auto-save
6. **Sampling** — stride, keyframe, random, manual frame selection
7. **Review** — submit → review → approve/reject workflow
8. **Export** — YOLO, COCO, Pascal VOC, CSV formats

## 🔄 Workflow

```
Ingest → Classes → Sampling → Labeling → Review → Export
```

## 👥 Team Collaboration

- Multi-user with project-level roles
- Share via: Docker Compose, standalone binary, ngrok tunnel, or cloud deploy
- WebSocket for real-time updates

## 📅 Milestones

| Milestone | Target | Status |
|-----------|--------|--------|
| v0.1 — Core labeling | Dec 2026 | ✅ Done |
| v0.2 — Video interpolation | Q1 2027 | Planned |
| v0.3 — Keyboard-native canvas | Q1 2027 | Planned |
| v0.4 — Active learning | Q2 2027 | Planned |
| v1.0 — Production ready | Q3 2027 | Planned |

## 🔧 Tech Decisions

- **SQLite over PostgreSQL** — zero config, single file, perfect for offline-first
- **Zustand over Redux** — simpler state management for React
- **PyInstaller over Electron** — smaller binary, native performance
- **ngrok for sharing** — instant public URL without server setup

## 📦 Distribution

1. GitHub repo (source)
2. Docker image (ghcr.io)
3. Standalone binaries (macOS/Linux/Windows)
4. Homebrew tap (macOS)

---

*This document captures the initial planning for LabelForge on 21 Nov 2026.*