# Contributing to LabelForge

Thank you for your interest in contributing! This guide will help you get started.

## 🚀 Quick Start

```bash
# Fork the repo on GitHub, then:
git clone https://github.com/YOUR_USERNAME/label-forge
cd label-forge

# Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
pre-commit install

# Frontend
cd ../frontend
npm install
```

## 🧪 Running Tests

```bash
# Backend tests
cd backend
pytest -v --cov=app

# Frontend tests
cd frontend
npm test

# E2E tests
npm run test:e2e
```

## 🔍 Code Quality

```bash
# Backend
ruff check .           # Lint
ruff format .          # Format
mypy app/              # Typecheck

# Frontend
npm run lint           # ESLint
npm run typecheck      # TypeScript
```

Pre-commit hooks run automatically on commit.

## 📝 Pull Request Process

1. **Create an issue first** for bugs/features (lets us discuss design)
2. **Branch from `main`**: `git checkout -b feat/my-feature`
3. **Write tests** for new functionality
4. **Update docs** if API changes
5. **Run all checks** locally before pushing
6. **Open PR** with clear description

### PR Title Format
```
feat: add polygon annotation tool
fix: resolve frame extraction memory leak
docs: update plugin development guide
refactor: simplify plugin registry
test: add export format tests
chore: update dependencies
```

### Commit Messages
Follow [Conventional Commits](https://www.conventionalcommits.org/):
```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `perf`, `ci`

## 🏗️ Architecture Guidelines

### Backend (FastAPI + SQLAlchemy 2.0)
- **Models**: `app/models/` — SQLAlchemy 2.0 Mapped, use `Mapped` + `mapped_column`
- **Schemas**: `app/schemas/` — Pydantic v2, separate request/response models
- **API**: `app/api/` — One router per resource, dependency injection for auth/DB
- **Services**: `app/services/` — Business logic, plugin integration
- **Plugins**: `app/plugins/` — Abstract bases + registry, dynamic loading

### Frontend (React 18 + TypeScript + Vite + Tailwind)
- **Routes**: `src/app/` — Flat structure, React Router v6
- **Components**: `src/components/` — Reusable UI primitives
- **Hooks**: `src/hooks/` — Zustand stores + custom hooks
- **Types**: `src/types/` — Mirror backend schemas exactly
- **API**: `src/lib/api.ts` — Axios instance with interceptors

### Plugin System
- **Exporters**: Implement `Exporter` ABC, output to temp dir
- **Samplers**: Implement `Sampler` ABC, return frame indices
- **ML Backends**: Implement `MLBackend` ABC, `predict()` + `train()`

## 🐛 Reporting Bugs

Use the [bug report template](.github/ISSUE_TEMPLATE/bug_report.yml) with:
- Clear reproduction steps
- Expected vs actual behavior
- Environment (OS, Python/Node versions, Docker vs binary)
- Logs/screenshots

## 💡 Feature Requests

Use the [feature request template](.github/ISSUE_TEMPLATE/feature_request.yml) with:
- Problem statement (what pain point?)
- Proposed solution
- Alternatives considered
- Mockups/screenshots if UI

## 🔒 Security

Report vulnerabilities to **security@label-forge.dev** (not public issues).

## 📄 License

By contributing, you agree your contributions are licensed under Apache 2.0.

---

## 🎯 Good First Issues

Look for labels: `good first issue`, `help wanted`, `documentation`

Examples:
- Add new export format (CSV variations, TFRecord)
- Improve keyboard shortcut help overlay
- Add dark mode toggle
- Write unit tests for sampler plugins
- Add more attribute types (difficult, crowd, etc.)

---

## 💬 Getting Help

- **Discord**: [discord.gg/label-forge](https://discord.gg/label-forge)
- **Discussions**: [GitHub Discussions](https://github.com/HimanshuxAI/label-forge/discussions)
- **Email**: maintainers@label-forge.dev

---

*Thank you for contributing to LabelForge! 🙏*