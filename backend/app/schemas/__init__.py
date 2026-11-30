from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from enum import Enum


class UserRole(str, Enum):
    OWNER = "owner"
    ADMIN = "admin"
    LABELER = "labeler"
    REVIEWER = "reviewer"


class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None


class UserCreate(UserBase):
    password: str = Field(min_length=8)


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    is_active: Optional[bool] = None


class UserResponse(UserBase):
    id: int
    role: UserRole
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# --- Project ---

class ProjectBase(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = None
    annotation_type: str = Field(default="detection", pattern="^(detection|segmentation|pose|classification)$")


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
    annotation_type: Optional[str] = Field(default=None, pattern="^(detection|segmentation|pose|classification)$")


class ProjectResponse(ProjectBase):
    id: int
    owner_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ProjectStats(BaseModel):
    total_frames: int
    labeled_frames: int
    approved_frames: int
    rejected_frames: int
    in_progress_frames: int
    unassigned_frames: int
    class_distribution: Dict[str, int]
    labeler_progress: List[Dict[str, Any]]


# --- Class ---

class ClassBase(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    color: str = Field(default="#3b82f6", pattern="^#[0-9a-fA-F]{6}$")
    hotkey: Optional[str] = Field(default=None, max_length=10)
    type: str = Field(default="box", pattern="^(box|polygon|keypoint|segmentation|classification)$")
    attributes_schema: Dict[str, Any] = Field(default_factory=dict)
    order: int = 0


class ClassCreate(ClassBase):
    pass


class ClassUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    color: Optional[str] = Field(default=None, pattern="^#[0-9a-fA-F]{6}$")
    hotkey: Optional[str] = Field(default=None, max_length=10)
    type: Optional[str] = Field(default=None, pattern="^(box|polygon|keypoint|segmentation|classification)$")
    attributes_schema: Optional[Dict[str, Any]] = None
    order: Optional[int] = None


class ClassResponse(ClassBase):
    id: int
    project_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ClassReorder(BaseModel):
    class_ids: List[int]


# --- Media ---

class MediaType(str, Enum):
    VIDEO = "video"
    IMAGE = "image"


class MediaResponse(BaseModel):
    id: int
    project_id: int
    filename: str
    original_filename: str
    type: MediaType
    mime_type: str
    size_bytes: int
    fps: Optional[float] = None
    duration_seconds: Optional[float] = None
    frame_count: Optional[int] = None
    width: Optional[int] = None
    height: Optional[int] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class FrameExtractConfig(BaseModel):
    stride: int = Field(default=5, ge=1, le=1000)
    start_frame: int = Field(default=0, ge=0)
    end_frame: Optional[int] = Field(default=None, ge=0)
    max_frames: int = Field(default=500, ge=1, le=5000)
    keyframes_only: bool = False


# --- Task ---

class TaskStatus(str, Enum):
    UNASSIGNED = "unassigned"
    IN_PROGRESS = "in_progress"
    SUBMITTED = "submitted"
    APPROVED = "approved"
    REJECTED = "rejected"


class TaskBase(BaseModel):
    frame_index: int
    frame_number: int
    frame_path: str


class TaskResponse(TaskBase):
    id: int
    project_id: int
    media_id: int
    status: TaskStatus
    assignee_id: Optional[int] = None
    started_at: Optional[datetime] = None
    submitted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TaskListResponse(BaseModel):
    tasks: List[TaskResponse]
    total: int
    page: int
    page_size: int


class TaskAssign(BaseModel):
    assignee_id: Optional[int] = None


class TaskStatusUpdate(BaseModel):
    status: TaskStatus


# --- Annotation ---

class AnnotationBase(BaseModel):
    class_id: int
    type: str = Field(pattern="^(box|polygon|keypoint|segmentation|classification)$")
    data: Dict[str, Any]
    attributes: Dict[str, Any] = Field(default_factory=dict)


class AnnotationCreate(AnnotationBase):
    pass


class AnnotationUpdate(BaseModel):
    class_id: Optional[int] = None
    type: Optional[str] = Field(default=None, pattern="^(box|polygon|keypoint|segmentation|classification)$")
    data: Optional[Dict[str, Any]] = None
    attributes: Optional[Dict[str, Any]] = None


class AnnotationResponse(AnnotationBase):
    id: int
    task_id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AnnotationBulkCreate(BaseModel):
    annotations: List[AnnotationCreate]


# --- Review ---

class ReviewDecision(str, Enum):
    APPROVE = "approve"
    REJECT = "reject"


class ReviewCreate(BaseModel):
    decision: ReviewDecision
    comment: Optional[str] = None


class ReviewResponse(BaseModel):
    id: int
    task_id: int
    reviewer_id: int
    decision: ReviewDecision
    comment: Optional[str]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Export ---

class ExportFormat(str, Enum):
    YOLO = "yolo"
    COCO = "coco"
    VOC = "voc"
    CSV = "csv"


class ExportCreate(BaseModel):
    format: ExportFormat
    filter_query: Dict[str, Any] = Field(default_factory=dict)


class ExportResponse(BaseModel):
    id: int
    project_id: int
    creator_id: int
    format: str
    filter_query: Dict[str, Any]
    file_path: str
    file_size: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Plugin ---

class PluginInfo(BaseModel):
    name: str
    version: str
    description: str
    type: str


# --- WebSocket ---

class WSMessageType(str, Enum):
    TASK_UPDATE = "task_update"
    PROGRESS_UPDATE = "progress_update"
    USER_PRESENCE = "user_presence"
    ANNOTATION_CHANGE = "annotation_change"


class WSMessage(BaseModel):
    type: WSMessageType
    payload: Dict[str, Any]


# --- Health ---

class HealthResponse(BaseModel):
    status: str
    version: str
    database: str