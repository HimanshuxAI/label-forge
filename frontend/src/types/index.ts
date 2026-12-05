export type UserRole = 'owner' | 'admin' | 'labeler' | 'reviewer'

export interface UserResponse {
  id: number
  email: string
  full_name: string | null
  role: UserRole
  is_active: boolean
  created_at: string
}

export interface Token {
  access_token: string
  token_type: string
}

export interface ProjectResponse {
  id: number
  name: string
  description: string | null
  annotation_type: string
  owner_id: number
  created_at: string
  updated_at: string
}

export interface ProjectCreate {
  name: string
  description?: string
  annotation_type: 'detection' | 'segmentation' | 'pose' | 'classification'
}

export interface ProjectStats {
  total_frames: number
  labeled_frames: number
  approved_frames: number
  rejected_frames: number
  in_progress_frames: number
  unassigned_frames: number
  submitted_frames: number
  class_distribution: Record<string, number>
  labeler_progress: Array<{ user: string; frames: number }>
}

export interface ClassResponse {
  id: number
  project_id: number
  name: string
  color: string
  hotkey: string | null
  type: 'box' | 'polygon' | 'keypoint' | 'segmentation' | 'classification'
  attributes_schema: Record<string, any>
  order: number
  created_at: string
}

export interface ClassCreate {
  name: string
  color?: string
  hotkey?: string
  type?: 'box' | 'polygon' | 'keypoint' | 'segmentation' | 'classification'
  attributes_schema?: Record<string, any>
  order?: number
}

export interface MediaResponse {
  id: number
  project_id: number
  filename: string
  original_filename: string
  type: 'video' | 'image'
  mime_type: string
  size_bytes: number
  fps: number | null
  duration_seconds: number | null
  frame_count: number | null
  width: number | null
  height: number | null
  created_at: string
}

export type TaskStatus = 'unassigned' | 'in_progress' | 'submitted' | 'approved' | 'rejected'

export interface TaskResponse {
  id: number
  project_id: number
  media_id: number
  frame_index: number
  frame_number: number
  frame_path: string
  status: TaskStatus
  assignee_id: number | null
  started_at: string | null
  submitted_at: string | null
  created_at: string
  updated_at: string
}

export interface TaskListResponse {
  tasks: TaskResponse[]
  total: number
  page: number
  page_size: number
}

export interface FrameExtractConfig {
  stride: number
  start_frame: number
  end_frame: number | null
  max_frames: number
  keyframes_only: boolean
}

export interface AnnotationResponse {
  id: number
  task_id: number
  user_id: number
  class_id: number
  type: 'box' | 'polygon' | 'keypoint' | 'segmentation' | 'classification'
  data: Record<string, any>
  attributes: Record<string, any>
  created_at: string
  updated_at: string
}

export interface AnnotationCreate {
  class_id: number
  type: 'box' | 'polygon' | 'keypoint' | 'segmentation' | 'classification'
  data: Record<string, any>
  attributes?: Record<string, any>
}

export interface ReviewDecision {
  decision: 'approve' | 'reject'
  comment?: string
}

export interface ReviewResponse {
  id: number
  task_id: number
  reviewer_id: number
  decision: 'approve' | 'reject'
  comment: string | null
  created_at: string
}

export type ExportFormat = 'yolo' | 'coco' | 'voc' | 'csv'

export interface ExportCreate {
  format: ExportFormat
  filter_query: Record<string, any>
}

export interface ExportResponse {
  id: number
  project_id: number
  creator_id: number
  format: string
  filter_query: Record<string, any>
  file_path: string
  file_size: number
  created_at: string
}

export interface PluginInfo {
  name: string
  version: string
  description: string
  type: 'exporter' | 'sampler' | 'ml_backend'
}