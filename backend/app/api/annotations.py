from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, delete
from app.core.database import get_db
from app.core.security import get_current_active_user
from app.models import Annotation, Task, TaskStatus, Project, ProjectMember, UserRole, Class
from app.schemas import AnnotationCreate, AnnotationUpdate, AnnotationResponse, AnnotationBulkCreate

router = APIRouter(prefix="/tasks/{task_id}/annotations", tags=["annotations"])


async def verify_task_access(task_id: int, user_id: int, db: AsyncSession, require_write: bool = False):
    result = await db.execute(select(Task).where(Task.id == task_id))
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    from app.models import ProjectMember
    result = await db.execute(
        select(ProjectMember)
        .where(ProjectMember.project_id == task.project_id, ProjectMember.user_id == user_id)
    )
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=403, detail="Not a member of this project")

    if require_write and member.role == UserRole.REVIEWER:
        raise HTTPException(status_code=403, detail="Reviewers cannot create annotations")

    if member.role == UserRole.LABELER and task.assignee_id != user_id:
        raise HTTPException(status_code=403, detail="Not assigned to this task")

    if task.status in [TaskStatus.APPROVED, TaskStatus.REJECTED] and member.role not in [UserRole.OWNER, UserRole.ADMIN]:
        raise HTTPException(status_code=400, detail="Task is locked (approved/rejected)")

    return task, member.role


@router.post("", response_model=AnnotationResponse, status_code=status.HTTP_201_CREATED)
async def create_annotation(
    task_id: int,
    annotation_data: AnnotationCreate,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    task, role = await verify_task_access(task_id, current_user.id, db, require_write=True)

    result = await db.execute(
        select(Class).where(Class.id == annotation_data.class_id, Class.project_id == task.project_id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Class not found in this project")

    annotation = Annotation(
        task_id=task_id,
        user_id=current_user.id,
        class_id=annotation_data.class_id,
        type=annotation_data.type,
        data=annotation_data.data,
        attributes=annotation_data.attributes,
    )
    db.add(annotation)

    if task.status == TaskStatus.UNASSIGNED:
        task.status = TaskStatus.IN_PROGRESS
        task.assignee_id = current_user.id

    await db.commit()
    await db.refresh(annotation)
    return annotation


@router.post("/bulk", response_model=List[AnnotationResponse])
async def create_annotations_bulk(
    task_id: int,
    bulk_data: AnnotationBulkCreate,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    task, role = await verify_task_access(task_id, current_user.id, db, require_write=True)

    class_ids = [a.class_id for a in bulk_data.annotations]
    result = await db.execute(
        select(Class.id).where(Class.id.in_(class_ids), Class.project_id == task.project_id)
    )
    valid_class_ids = {row[0] for row in result.all()}
    for ann in bulk_data.annotations:
        if ann.class_id not in valid_class_ids:
            raise HTTPException(status_code=400, detail=f"Class {ann.class_id} not in this project")

    annotations = []
    for ann_data in bulk_data.annotations:
        annotation = Annotation(
            task_id=task_id,
            user_id=current_user.id,
            class_id=ann_data.class_id,
            type=ann_data.type,
            data=ann_data.data,
            attributes=ann_data.attributes,
        )
        annotations.append(annotation)

    db.add_all(annotations)

    if task.status == TaskStatus.UNASSIGNED:
        task.status = TaskStatus.IN_PROGRESS
        task.assignee_id = current_user.id

    await db.commit()
    for ann in annotations:
        await db.refresh(ann)
    return annotations


@router.get("", response_model=List[AnnotationResponse])
async def list_annotations(
    task_id: int,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    task, role = await verify_task_access(task_id, current_user.id, db)

    result = await db.execute(
        select(Annotation).where(Annotation.task_id == task_id).order_by(Annotation.created_at)
    )
    return result.scalars().all()


@router.patch("/{annotation_id}", response_model=AnnotationResponse)
async def update_annotation(
    task_id: int,
    annotation_id: int,
    annotation_data: AnnotationUpdate,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    task, role = await verify_task_access(task_id, current_user.id, db, require_write=True)

    result = await db.execute(
        select(Annotation).where(Annotation.id == annotation_id, Annotation.task_id == task_id)
    )
    annotation = result.scalar_one_or_none()
    if not annotation:
        raise HTTPException(status_code=404, detail="Annotation not found")

    if annotation.user_id != current_user.id and role not in [UserRole.OWNER, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Cannot edit another user's annotation")

    for field, value in annotation_data.model_dump(exclude_unset=True).items():
        if field == "class_id" and value is not None:
            result = await db.execute(
                select(Class).where(Class.id == value, Class.project_id == task.project_id)
            )
            if not result.scalar_one_or_none():
                raise HTTPException(status_code=400, detail="Class not found in this project")
        setattr(annotation, field, value)

    await db.commit()
    await db.refresh(annotation)
    return annotation


@router.delete("/{annotation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_annotation(
    task_id: int,
    annotation_id: int,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    task, role = await verify_task_access(task_id, current_user.id, db, require_write=True)

    result = await db.execute(
        select(Annotation).where(Annotation.id == annotation_id, Annotation.task_id == task_id)
    )
    annotation = result.scalar_one_or_none()
    if not annotation:
        raise HTTPException(status_code=404, detail="Annotation not found")

    if annotation.user_id != current_user.id and role not in [UserRole.OWNER, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Cannot delete another user's annotation")

    await db.delete(annotation)
    await db.commit()


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def clear_annotations(
    task_id: int,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    task, role = await verify_task_access(task_id, current_user.id, db, require_write=True)

    await db.execute(
        delete(Annotation).where(Annotation.task_id == task_id, Annotation.user_id == current_user.id)
    )

    remaining = await db.execute(select(func.count(Annotation.id)).where(Annotation.task_id == task_id))
    if remaining.scalar() == 0:
        task.status = TaskStatus.UNASSIGNED
        task.assignee_id = None

    await db.commit()