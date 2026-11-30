from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from app.core.database import get_db
from app.core.security import get_current_active_user
from app.core.config import get_settings
from app.models import Task, TaskStatus, Project, ProjectMember, UserRole, User, Media, MediaType, Annotation, Class
from app.schemas import TaskResponse, TaskListResponse, TaskAssign, TaskStatusUpdate, FrameExtractConfig
from app.services.sampler import get_sampler

router = APIRouter(prefix="/projects/{project_id}/tasks", tags=["tasks"])
settings = get_settings()


async def get_user_project_role(project_id: int, user_id: int, db: AsyncSession):
    from app.models import ProjectMember
    result = await db.execute(
        select(ProjectMember)
        .where(ProjectMember.project_id == project_id, ProjectMember.user_id == user_id)
    )
    return result.scalar_one_or_none()


@router.post("/sample", response_model=dict)
async def sample_tasks(
    project_id: int,
    config: FrameExtractConfig,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    role = await get_user_project_role(project_id, current_user.id, db)
    if not role or role.role not in [UserRole.OWNER, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    result = await db.execute(select(Media).where(Media.project_id == project_id))
    media_list = result.scalars().all()

    if not media_list:
        raise HTTPException(status_code=400, detail="No media in project")

    sampler = get_sampler("stride")
    total_tasks = 0

    for media in media_list:
        if media.type != MediaType.VIDEO:
            continue

        frame_indices = sampler.sample(media, config.model_dump())

        tasks = []
        frames_dir = settings.DATA_DIR / "frames" / str(project_id) / str(media.id)
        frames_dir.mkdir(parents=True, exist_ok=True)

        for idx, frame_num in enumerate(frame_indices):
            frame_filename = f"frame_{frame_num:06d}.jpg"
            frame_path = frames_dir / frame_filename

            if frame_path.exists():
                task = Task(
                    project_id=project_id,
                    media_id=media.id,
                    frame_index=idx,
                    frame_number=frame_num,
                    frame_path=str(frame_path.relative_to(settings.DATA_DIR / "frames")),
                    status=TaskStatus.UNASSIGNED,
                )
                tasks.append(task)

        if tasks:
            db.add_all(tasks)
            total_tasks += len(tasks)

    await db.commit()
    return {"tasks_created": total_tasks, "media_processed": len(media_list)}


@router.get("", response_model=TaskListResponse)
async def list_tasks(
    project_id: int,
    status: Optional[TaskStatus] = None,
    assignee_id: Optional[int] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    role = await get_user_project_role(project_id, current_user.id, db)
    if not role:
        raise HTTPException(status_code=403, detail="Not a member of this project")

    query = select(Task).where(Task.project_id == project_id)

    if status:
        query = query.where(Task.status == status)
    if assignee_id:
        query = query.where(Task.assignee_id == assignee_id)
    elif role.role == UserRole.LABELER:
        query = query.where((Task.assignee_id == current_user.id) | (Task.status == TaskStatus.UNASSIGNED))

    total_result = await db.execute(select(func.count()).select_from(query.subquery()))
    total = total_result.scalar()

    query = query.order_by(Task.frame_index).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    tasks = result.scalars().all()

    return TaskListResponse(tasks=tasks, total=total, page=page, page_size=page_size)


@router.get("/next", response_model=Optional[TaskResponse])
async def get_next_task(
    project_id: int,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    role = await get_user_project_role(project_id, current_user.id, db)
    if not role:
        raise HTTPException(status_code=403, detail="Not a member of this project")

    result = await db.execute(
        select(Task)
        .where(
            Task.project_id == project_id,
            Task.status.in_([TaskStatus.UNASSIGNED, TaskStatus.IN_PROGRESS]),
            (Task.assignee_id == current_user.id) | (Task.assignee_id.is_(None))
        )
        .order_by(Task.frame_index)
        .limit(1)
    )
    task = result.scalar_one_or_none()
    return task


@router.get("/{task_id}", response_model=TaskResponse)
async def get_task(
    project_id: int,
    task_id: int,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    role = await get_user_project_role(project_id, current_user.id, db)
    if not role:
        raise HTTPException(status_code=403, detail="Not a member of this project")

    result = await db.execute(
        select(Task)
        .where(Task.id == task_id, Task.project_id == project_id)
    )
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/{task_id}", response_model=TaskResponse)
async def update_task(
    project_id: int,
    task_id: int,
    task_data: TaskAssign,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    role = await get_user_project_role(project_id, current_user.id, db)
    if not role or role.role not in [UserRole.OWNER, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    result = await db.execute(select(Task).where(Task.id == task_id, Task.project_id == project_id))
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    if task_data.assignee_id is not None:
        task.assignee_id = task_data.assignee_id
        if task.status == TaskStatus.UNASSIGNED:
            task.status = TaskStatus.IN_PROGRESS

    await db.commit()
    await db.refresh(task)
    return task


@router.patch("/{task_id}/status", response_model=TaskResponse)
async def update_task_status(
    project_id: int,
    task_id: int,
    status_data: TaskStatusUpdate,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    role = await get_user_project_role(project_id, current_user.id, db)
    if not role:
        raise HTTPException(status_code=403, detail="Not a member of this project")

    result = await db.execute(select(Task).where(Task.id == task_id, Task.project_id == project_id))
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    if role.role == UserRole.LABELER and task.assignee_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not assigned to this task")

    valid = {
        TaskStatus.UNASSIGNED: [TaskStatus.IN_PROGRESS],
        TaskStatus.IN_PROGRESS: [TaskStatus.SUBMITTED, TaskStatus.UNASSIGNED],
        TaskStatus.SUBMITTED: [TaskStatus.APPROVED, TaskStatus.REJECTED, TaskStatus.IN_PROGRESS],
        TaskStatus.APPROVED: [TaskStatus.IN_PROGRESS],
        TaskStatus.REJECTED: [TaskStatus.IN_PROGRESS],
    }

    if status_data.status not in valid.get(task.status, []):
        raise HTTPException(status_code=400, detail=f"Invalid status transition from {task.status}")

    task.status = status_data.status
    if status_data.status == TaskStatus.IN_PROGRESS and task.assignee_id is None:
        task.assignee_id = current_user.id

    await db.commit()
    await db.refresh(task)
    return task