import asyncio
import json
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Dict, Set
from sqlalchemy import select
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import init_db, close_db, get_db
from app.core.security import get_current_user
from app.api import auth, projects, media, tasks, annotations, review, exports, plugins
from app.models import User

settings = get_settings()

class ConnectionManager:
    def __init__(self):
        self.project_connections: Dict[int, Set[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, project_id: int):
        await websocket.accept()
        if project_id not in self.project_connections:
            self.project_connections[project_id] = set()
        self.project_connections[project_id].add(websocket)

    def disconnect(self, websocket: WebSocket, project_id: int):
        if project_id in self.project_connections:
            self.project_connections[project_id].discard(websocket)
            if not self.project_connections[project_id]:
                del self.project_connections[project_id]

    async def broadcast(self, project_id: int, message: dict):
        if project_id in self.project_connections:
            dead = set()
            for ws in self.project_connections[project_id]:
                try:
                    await ws.send_json(message)
                except Exception:
                    dead.add(ws)
            for ws in dead:
                self.disconnect(ws, project_id)


manager = ConnectionManager()


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings.ensure_dirs()
    await init_db()
    plugin_dir = settings.DATA_DIR / "plugins"
    if plugin_dir.exists():
        from app.plugins.registry import plugin_registry
        plugin_registry.load_plugins_from_dir(plugin_dir)
    yield
    await close_db()


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(media.router)
app.include_router(tasks.router)
app.include_router(annotations.router)
app.include_router(review.router)
app.include_router(review.review_queue_router)
app.include_router(exports.router)
app.include_router(plugins.router)


@app.websocket("/api/ws/projects/{project_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    project_id: int,
    token: str = None,
):
    if not token:
        await websocket.close(code=4001)
        return

    from app.core.security import get_current_user
    from jose import jwt, JWTError
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id = int(payload.get("sub", 0))
    except (JWTError, ValueError):
        await websocket.close(code=4001)
        return

    async with get_db() as db:
        from app.models import ProjectMember, UserRole
        result = await db.execute(
            select(ProjectMember)
            .where(ProjectMember.project_id == project_id, ProjectMember.user_id == user_id)
        )
        if not result.scalar_one_or_none():
            await websocket.close(code=4003)
            return

    await manager.connect(websocket, project_id)
    try:
        while True:
            data = await websocket.receive_text()
            msg = json.loads(data)
    except WebSocketDisconnect:
        manager.disconnect(websocket, project_id)
    except Exception:
        manager.disconnect(websocket, project_id)


@app.get("/api/health")
async def health():
    from app.core.database import engine
    try:
        async with engine.connect() as conn:
            await conn.execute(select(1))
        db_status = "ok"
    except Exception:
        db_status = "error"

    return {
        "status": "ok" if db_status == "ok" else "degraded",
        "version": settings.APP_VERSION,
        "database": db_status,
    }


frontend_dir = Path(__file__).parent.parent.parent / "frontend" / "dist"
if frontend_dir.exists():
    app.mount("/", StaticFiles(directory=frontend_dir, html=True), name="frontend")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host=settings.HOST, port=settings.PORT)