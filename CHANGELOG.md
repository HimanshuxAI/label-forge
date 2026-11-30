# Changelog

All notable changes to LabelForge are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased] - Development

### Added
- Initial scaffold: FastAPI backend, React frontend, plugin system
- Core models: Project, Class, Media, Task, Annotation, Review, Export
- REST API: auth, projects, media, tasks, annotations, review, exports, plugins
- WebSocket: per-project real-time updates
- Frame extraction with FFmpeg (stride, keyframes, random)
- SQLite embedded database, JWT auth
- Frontend: Projects dashboard, Ingest, Classes, Sampling, Overview pages
- Tailwind + shadcn/ui component system
- Zustand state management (auth, project)
- Apache 2.0 license

### Changed
- N/A

### Fixed
- N/A

---

## [0.1.0] - 2025-11-30

### Added
- Initial repository creation
- SPEC.md with full architecture
- IMPROVEMENT_PLAN.md with competitive analysis
- README.md with comprehensive documentation

---

## Release Template

```markdown
## [X.Y.Z] - YYYY-MM-DD

### Added
- Feature description (#PR)

### Changed
- Improvement description (#PR)

### Fixed
- Bug fix description (#PR)

### Removed
- Deprecated feature removal (#PR)

### Security
- Vulnerability fix (#PR)
```

---

## Versioning Policy

| Version | Meaning |
|---|---|
| **Major (X.0.0)** | Breaking API changes, schema migrations, plugin API changes |
| **Minor (X.Y.0)** | New features, new plugin types, new export formats, backward compatible |
| **Patch (X.Y.Z)** | Bug fixes, security patches, minor improvements |

### Release Cadence
- **Patch**: As needed (security → immediate, bugs → weekly)
- **Minor**: Monthly
- **Major**: Yearly or when plugin API breaks

### Support Window
| Version | Supported Until |
|---|---|
| Latest minor | 12 months |
| Previous minor | 6 months after next minor |
| Major - 1 | 12 months after next major |

---

## Upgrade Guide

### 0.x → 1.0 (Planned)
- Database migrations via Alembic
- Plugin API v1 stabilization
- Configuration format changes (TOML)

---

*For detailed migration steps, see [UPGRADE_GUIDE.md](UPGRADE_GUIDE.md).*