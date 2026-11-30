from typing import List
from fastapi import APIRouter, Depends
from app.core.security import get_current_active_user
from app.schemas import PluginInfo
from app.plugins.registry import plugin_registry

router = APIRouter(prefix="/plugins", tags=["plugins"])


@router.get("/exporters", response_model=List[PluginInfo])
async def list_exporters(current_user = Depends(get_current_active_user)):
    return [
        PluginInfo(name=p.name, version=p.version, description=p.description, type="exporter")
        for p in plugin_registry.get_exporters()
    ]


@router.get("/samplers", response_model=List[PluginInfo])
async def list_samplers(current_user = Depends(get_current_active_user)):
    return [
        PluginInfo(name=p.name, version=p.version, description=p.description, type="sampler")
        for p in plugin_registry.get_samplers()
    ]


@router.get("/ml-backends", response_model=List[PluginInfo])
async def list_ml_backends(current_user = Depends(get_current_active_user)):
    return [
        PluginInfo(name=p.name, version=p.version, description=p.description, type="ml_backend")
    ]