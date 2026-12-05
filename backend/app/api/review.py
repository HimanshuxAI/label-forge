from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.core.database import get_db
from app.core.security import get_current_active_user
from app.models import Review, ReviewDecision, Task, TaskStatus, Project, ProjectMember, UserRole
from app.schemas import ReviewCreate, ReviewResponse, TaskResponse

router = APIRouter(prefix="/tasks/{task_id}/review", tags=["review"])


async def verify_review_access(task_id: int, user_id: int, db: AsyncSession):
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

    if member.role not in [UserRole.OWNER, UserRole.ADMIN, UserRole.REVIEWER]:
        raise HTTPException(status_code=403, detail="Insufficient permissions for review")

    if task.status != TaskStatus.SUBMITTED:
        raise HTTPException(status_code=400, detail="Task must be submitted for review")

    return task, member.role


@router.post("", response_model=ReviewResponse)
async def submit_review(
    task_id: int,
    review_data: ReviewCreate,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    task, role = await verify_review_access(task_id, current_user.id, db)

    result = await db.execute(
        select(Review).where(Review.task_id == task_id, Review.reviewer_id == current_user.id)
    )
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Already reviewed this task")

    review = Review(
        task_id=task_id,
        reviewer_id=current_user.id,
        decision=review_data.decision,
        comment=review_data.comment,
    )
    db.add(review)

    if review_data.decision == ReviewDecision.APPROVE:
        task.status = TaskStatus.APPROVED
    else:
        task.status = TaskStatus.REJECTED

    await db.commit()
    await db.refresh(review)
    return review


@router.get("", response_model=List[ReviewResponse])
async def list_reviews(
    task_id: int,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    await verify_review_access(task_id, current_user.id, db)

    result = await db.execute(
        select(Review).where(Review.task_id == task_id).order_by(Review.created_at)
    )
    return result.scalars().all()


# Project-level review queue
review_queue_router = APIRouter(prefix="/projects/{project_id}/reviews", tags=["review"])


@review_queue_router.get("", response_model=List[TaskResponse])
async def review_queue(
    project_id: int,
    status: Optional[TaskStatus] = None,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    from app.models import ProjectMember
    result = await db.execute(
        select(ProjectMember)
        .where(ProjectMember.project_id == project_id, ProjectMember.user_id == current_user.id, ProjectMember.role.in_([UserRole.OWNER, UserRole.ADMIN, UserRole.REVIEWER]))
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    query = select(Task).where(Task.project_id == project_id, Task.status == TaskStatus.SUBMITTED)
    if status:
        query = query.where(Task.status == status)

    query = query.order_by(Task.submitted_at)
    result = await db.execute(query)
    return result.scalars().all()