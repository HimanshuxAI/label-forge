import os
import shutil
import uuid
from pathlib import Path
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
import ffmpeg
from app.core.database import get_db
from app.core.security import get_current_active_user
from app.core.config import get_settings
from app.models import Media, MediaType, Project, ProjectMember, UserRole, Task, TaskStatus
from app.schemas import MediaResponse, FrameExtractConfig

router = APIRouter(prefix="/projects/{project_id}/media", tags=["media"])
settings = get_settings()


def get_media_type(filename: str, mime_type: str) -> MediaType:
    ext = Path(filename).suffix.lower()
    if ext in settings.ALLOWED_VIDEO_EXTS or mime_type.startswith("video/"):
        return MediaType.VIDEO
    return MediaType.IMAGE


async def probe_video(filepath: Path) -> dict:
    try:
        probe = ffmpeg.probe(str(filepath))
        video_stream = next((s for s in probe["streams"] if s["codec_type"] == "video"), None)
        if not video_stream:
            return {}
        return {
            "fps": eval(video_stream.get("r_frame_rate", "0/1")) if "/" in video_stream.get("r_frame_rate", "") else float(video_stream.get("r_frame_rate", 0)),
            "duration": float(probe["format"].get("duration", 0)),
            "frame_count": int(video_stream.get("nb_frames", 0)) if video_stream.get("nb_frames") else None,
            "width": video_stream.get("width"),
            "height": video_stream.get("height"),
        }
    except Exception:
        return {}


def extract_frames_ffmpeg(
    video_path: Path,
    output_dir: Path,
    config: FrameExtractConfig,
) -> List[int]:
    output_dir.mkdir(parents=True, exist_ok=True)

    filters = []
    if config.keyframes_only:
        filters.append("select='eq(pict_type,I)'")
    if config.stride > 1:
        filters.append(f"select='not(mod(n,{config.stride}))'")
    if config.start_frame > 0:
        filters.append(f"select='gte(n,{config.start_frame})'")
    if config.end_frame is not None:
        filters.append(f"select='lte(n,{config.end_frame})'")

    filter_str = ",".join(filters) if filters else None

    stream = ffmpeg.input(str(video_path))
    if filter_str:
        stream = stream.filter("select", filter_str.split("=")[-1].strip("'")) if "select=" in filter_str else stream

    stream = ffmpeg.output(
        stream,
        str(output_dir / "frame_%06d.jpg"),
        vframes=config.max_frames,
        **({"vsync": "vfr"} if config.keyframes_only else {})
    )

    try:
        ffmpeg.run(stream, overwrite_output=True, capture_stdout=True, capture_stderr=True)
    except ffmpeg.Error as e:
        raise HTTPException(status_code=500, detail=f"Frame extraction failed: {e.stderr.decode()}")

    frames = sorted(output_dir.glob("frame_*.jpg"))
    frame_numbers = [int(f.stem.split("_")[1]) for f in frames]
    return frame_numbers


@router.post("", response_model=MediaResponse, status_code=status.HTTP_201_CREATED)
async def upload_media(
    project_id: int,
    file: UploadFile = File(...),
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ProjectMember)
        .where(ProjectMember.project_id == project_id, ProjectMember.user_id == current_user.id, ProjectMember.role.in_([UserRole.OWNER, UserRole.ADMIN, UserRole.LABELER]))
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    ext = Path(file.filename).suffix.lower()
    allowed = settings.ALLOWED_VIDEO_EXTS + settings.ALLOWED_IMAGE_EXTS
    if ext not in allowed:
        raise HTTPException(status_code=400, detail=f"File type not allowed. Allowed: {allowed}")

    media_dir = settings.DATA_DIR / "media" / str(project_id)
    media_dir.mkdir(parents=True, exist_ok=True)

    unique_name = f"{uuid.uuid4().hex}{ext}"
    file_path = media_dir / unique_name

    content = await file.read()
    if len(content) > settings.MAX_UPLOAD_SIZE:
        raise HTTPException(status_code=413, detail="File too large")

    file_path.write_bytes(content)

    media_type = get_media_type(file.filename, file.content_type or "")
    probe_data = {}
    if media_type == MediaType.VIDEO:
        probe_data = await probe_video(file_path)

    media = Media(
        project_id=project_id,
        filename=unique_name,
        original_filename=file.filename,
        type=media_type,
        mime_type=file.content_type or "application/octet-stream",
        size_bytes=len(content),
        storage_path=str(file_path.relative_to(settings.DATA_DIR / "media")),
        **probe_data,
    )
    db.add(media)
    await db.commit()
    await db.refresh(media)
    return media


@router.get("", response_model=List[MediaResponse])
async def list_media(
    project_id: int,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Media)
        .join(ProjectMember, Media.project_id == ProjectMember.project_id)
        .where(Media.project_id == project_id, ProjectMember.user_id == current_user.id)
        .order_by(Media.created_at.desc())
    )
    return result.scalars().all()


@router.get("/{media_id}", response_model=MediaResponse)
async def get_media(
    project_id: int,
    media_id: int,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Media)
        .join(ProjectMember, Media.project_id == ProjectMember.project_id)
        .where(Media.id == media_id, Media.project_id == project_id, ProjectMember.user_id == current_user.id)
    )
    media = result.scalar_one_or_none()
    if not media:
        raise HTTPException(status_code=404, detail="Media not found")
    return media


@router.delete("/{media_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_media(
    project_id: int,
    media_id: int,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Media)
        .join(ProjectMember, Media.project_id == ProjectMember.project_id)
        .where(Media.id == media_id, Media.project_id == project_id, ProjectMember.user_id == current_user.id, ProjectMember.role.in_([UserRole.OWNER, UserRole.ADMIN]))
    )
    media = result.scalar_one_or_none()
    if not media:
        raise HTTPException(status_code=404, detail="Media not found or insufficient permissions")

    file_path = settings.DATA_DIR / "media" / media.storage_path
    if file_path.exists():
        file_path.unlink()

    frames_dir = settings.DATA_DIR / "frames" / str(project_id) / str(media_id)
    if frames_dir.exists():
        shutil.rmtree(frames_dir)

    await db.delete(media)
    await db.commit()


@router.post("/{media_id}/extract-frames")
async def extract_frames(
    project_id: int,
    media_id: int,
    config: FrameExtractConfig,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Media)
        .join(ProjectMember, Media.project_id == ProjectMember.project_id)
        .where(Media.id == media_id, Media.project_id == project_id, ProjectMember.user_id == current_user.id)
    )
    media = result.scalar_one_or_none()
    if not media:
        raise HTTPException(status_code=404, detail="Media not found")

    if media.type != MediaType.VIDEO:
        raise HTTPException(status_code=400, detail="Frame extraction only supported for videos")

    video_path = settings.DATA_DIR / "media" / media.storage_path
    if not video_path.exists():
        raise HTTPException(status_code=404, detail="Video file not found")

    frames_dir = settings.DATA_DIR / "frames" / str(project_id) / str(media_id)
    if frames_dir.exists():
        shutil.rmtree(frames_dir)

    frame_numbers = extract_frames_ffmpeg(video_path, frames_dir, config)

    tasks = []
    for idx, frame_num in enumerate(frame_numbers):
        frame_filename = f"frame_{frame_num:06d}.jpg"
        frame_path = frames_dir / frame_filename
        task = Task(
            project_id=project_id,
            media_id=media_id,
            frame_index=idx,
            frame_number=frame_num,
            frame_path=str(frame_path.relative_to(settings.DATA_DIR / "frames")),
            status=TaskStatus.UNASSIGNED,
        )
        tasks.append(task)

    db.add_all(tasks)
    await db.commit()

    return {
        "extracted_frames": len(frame_numbers),
        "tasks_created": len(tasks),
        "frame_numbers": frame_numbers,
    }