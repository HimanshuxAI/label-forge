from typing import List, Optional
from pydantic import BaseModel, ConfigDict
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.core.database import get_db
from app.core.security import get_current_active_user
from app.models import Project, ProjectMember, Class, User, UserRole
from app.schemas import (
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectStats,
    ClassCreate, ClassUpdate, ClassResponse, ClassReorder,
    UserRole as SchemaUserRole
)

router = APIRouter(prefix="/projects", tags=["projects"])


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
async def create_project(
    project_data: ProjectCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    project = Project(
        name=project_data.name,
        description=project_data.description,
        annotation_type=project_data.annotation_type,
        owner_id=current_user.id,
    )
    db.add(project)
    await db.flush()

    member = ProjectMember(project_id=project.id, user_id=current_user.id, role=UserRole.OWNER)
    db.add(member)
    await db.commit()
    await db.refresh(project)
    return project


@router.get("", response_model=List[ProjectResponse])
async def list_projects(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project)
        .join(ProjectMember)
        .where(ProjectMember.user_id == current_user.id)
        .order_by(Project.updated_at.desc())
    )
    return result.scalars().all()


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(
    project_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project)
        .join(ProjectMember)
        .where(Project.id == project_id, ProjectMember.user_id == current_user.id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.patch("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: int,
    project_data: ProjectUpdate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project)
        .join(ProjectMember)
        .where(Project.id == project_id, ProjectMember.user_id == current_user.id, ProjectMember.role.in_([UserRole.OWNER, UserRole.ADMIN]))
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found or insufficient permissions")

    if project_data.name is not None:
        project.name = project_data.name
    if project_data.description is not None:
        project.description = project_data.description
    if project_data.annotation_type is not None:
        project.annotation_type = project_data.annotation_type

    await db.commit()
    await db.refresh(project)
    return project


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project)
        .join(ProjectMember)
        .where(Project.id == project_id, ProjectMember.user_id == current_user.id, ProjectMember.role == UserRole.OWNER)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found or insufficient permissions")

    await db.delete(project)
    await db.commit()


@router.get("/{project_id}/stats", response_model=ProjectStats)
async def get_project_stats(
    project_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project.id)
        .join(ProjectMember)
        .where(Project.id == project_id, ProjectMember.user_id == current_user.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Project not found")

    from app.models import Task, TaskStatus, Annotation

    status_counts = await db.execute(
        select(Task.status, func.count(Task.id))
        .where(Task.project_id == project_id)
        .group_by(Task.status)
    )
    status_map = {s.value: c for s, c in status_counts.all()}

    class_dist = await db.execute(
        select(Class.name, func.count(Annotation.id))
        .join(Annotation, Annotation.class_id == Class.id)
        .join(Task, Annotation.task_id == Task.id)
        .where(Task.project_id == project_id)
        .group_by(Class.name)
    )
    class_map = {name: count for name, count in class_dist.all()}

    labeler_progress = await db.execute(
        select(User.email, func.count(Task.id))
        .join(Task, Task.assignee_id == User.id)
        .where(Task.project_id == project_id, Task.status.in_([TaskStatus.IN_PROGRESS, TaskStatus.SUBMITTED, TaskStatus.APPROVED]))
        .group_by(User.email)
    )
    progress_list = [{"user": email, "frames": count} for email, count in labeler_progress.all()]

    return ProjectStats(
        total_frames=sum(status_map.values()),
        labeled_frames=status_map.get("approved", 0) + status_map.get("rejected", 0) + status_map.get("submitted", 0),
        approved_frames=status_map.get("approved", 0),
        rejected_frames=status_map.get("rejected", 0),
        in_progress_frames=status_map.get("in_progress", 0),
        unassigned_frames=status_map.get("unassigned", 0),
        class_distribution=class_map,
        labeler_progress=progress_list,
    )


# --- Classes ---

@router.post("/{project_id}/classes", response_model=ClassResponse, status_code=status.HTTP_201_CREATED)
async def create_class(
    project_id: int,
    class_data: ClassCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project.id)
        .join(ProjectMember)
        .where(Project.id == project_id, ProjectMember.user_id == current_user.id, ProjectMember.role.in_([UserRole.OWNER, UserRole.ADMIN]))
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Project not found or insufficient permissions")

    max_order = await db.execute(
        select(func.max(Class.order)).where(Class.project_id == project_id)
    )
    next_order = (max_order.scalar() or -1) + 1

    cls = Class(
        project_id=project_id,
        name=class_data.name,
        color=class_data.color,
        hotkey=class_data.hotkey,
        type=class_data.type,
        attributes_schema=class_data.attributes_schema,
        order=class_data.order if class_data.order is not None else next_order,
    )
    db.add(cls)
    await db.commit()
    await db.refresh(cls)
    return cls


@router.get("/{project_id}/classes", response_model=List[ClassResponse])
async def list_classes(
    project_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Class)
        .join(Project, Class.project_id == Project.id)
        .join(ProjectMember)
        .where(Project.id == project_id, ProjectMember.user_id == current_user.id)
        .order_by(Class.order)
    )
    return result.scalars().all()


@router.patch("/{project_id}/classes/{class_id}", response_model=ClassResponse)
async def update_class(
    project_id: int,
    class_id: int,
    class_data: ClassUpdate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Class)
        .join(Project)
        .join(ProjectMember)
        .where(Class.id == class_id, Class.project_id == project_id, ProjectMember.user_id == current_user.id, ProjectMember.role.in_([UserRole.OWNER, UserRole.ADMIN]))
    )
    cls = result.scalar_one_or_none()
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")

    for field, value in class_data.model_dump(exclude_unset=True).items():
        setattr(cls, field, value)

    await db.commit()
    await db.refresh(cls)
    return cls


@router.delete("/{project_id}/classes/{class_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_class(
    project_id: int,
    class_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Class)
        .join(Project)
        .join(ProjectMember)
        .where(Class.id == class_id, Class.project_id == project_id, ProjectMember.user_id == current_user.id, ProjectMember.role.in_([UserRole.OWNER, UserRole.ADMIN]))
    )
    cls = result.scalar_one_or_none()
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")

    await db.delete(cls)
    await db.commit()


@router.post("/{project_id}/classes/reorder")
async def reorder_classes(
    project_id: int,
    reorder: ClassReorder,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project.id)
        .join(ProjectMember)
        .where(Project.id == project_id, ProjectMember.user_id == current_user.id, ProjectMember.role.in_([UserRole.OWNER, UserRole.ADMIN]))
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Project not found")

    for idx, class_id in enumerate(reorder.class_ids):
        await db.execute(
            Class.__table__.update()
            .where(Class.id == class_id, Class.project_id == project_id)
            .values(order=idx)
        )
    await db.commit()
    return {"ok": True}


# --- Members ---

class MemberAdd(BaseModel):
    email: str
    role: SchemaUserRole = SchemaUserRole.LABELER


class MemberResponse(BaseModel):
    id: int
    user_id: int
    email: str
    full_name: Optional[str]
    role: SchemaUserRole

    model_config = ConfigDict(from_attributes=True)


@router.post("/{project_id}/members", response_model=MemberResponse)
async def add_member(
    project_id: int,
    member_data: MemberAdd,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ProjectMember)
        .where(ProjectMember.project_id == project_id, ProjectMember.user_id == current_user.id, ProjectMember.role.in_([UserRole.OWNER, UserRole.ADMIN]))
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    result = await db.execute(select(User).where(User.email == member_data.email))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    result = await db.execute(
        select(ProjectMember).where(ProjectMember.project_id == project_id, ProjectMember.user_id == user.id)
    )
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="User already a member")

    member = ProjectMember(project_id=project_id, user_id=user.id, role=UserRole(member_data.role.value))
    db.add(member)
    await db.commit()
    await db.refresh(member)
    return MemberResponse(id=member.id, user_id=user.id, email=user.email, full_name=user.full_name, role=member.role)


@router.get("/{project_id}/members", response_model=List[MemberResponse])
async def list_members(
    project_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ProjectMember, User)
        .join(User, ProjectMember.user_id == User.id)
        .where(ProjectMember.project_id == project_id)
    )
    return [
        MemberResponse(id=m.id, user_id=u.id, email=u.email, full_name=u.full_name, role=m.role)
        for m, u in result.all()
    ]


@router.delete("/{project_id}/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_member(
    project_id: int,
    user_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ProjectMember)
        .where(ProjectMember.project_id == project_id, ProjectMember.user_id == current_user.id, ProjectMember.role.in_([UserRole.OWNER, UserRole.ADMIN]))
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot remove yourself")

    result = await db.execute(
        select(ProjectMember).where(ProjectMember.project_id == project_id, ProjectMember.user_id == user_id)
    )
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    await db.delete(member)
    await db.commit()