import { create } from 'zustand'
import { ProjectResponse, ClassResponse, MediaResponse, TaskResponse, TaskStatus, AnnotationResponse } from '@/types'

interface ProjectState {
  currentProject: ProjectResponse | null
  classes: ClassResponse[]
  media: MediaResponse[]
  tasks: TaskResponse[]
  annotations: Map<number, AnnotationResponse[]>
  loading: boolean
  setProject: (project: ProjectResponse | null) => void
  setClasses: (classes: ClassResponse[]) => void
  setMedia: (media: MediaResponse[]) => void
  setTasks: (tasks: TaskResponse[]) => void
  addTask: (task: TaskResponse) => void
  updateTask: (task: TaskResponse) => void
  setAnnotations: (taskId: number, annotations: AnnotationResponse[]) => void
  addAnnotation: (taskId: number, annotation: AnnotationResponse) => void
  updateAnnotation: (taskId: number, annotation: AnnotationResponse) => void
  deleteAnnotation: (taskId: number, annotationId: number) => void
  clear: () => void
}

export const useProject = create<ProjectState>((set) => ({
  currentProject: null,
  classes: [],
  media: [],
  tasks: [],
  annotations: new Map(),
  loading: false,

  setProject: (project) => set({ currentProject: project }),
  setClasses: (classes) => set({ classes }),
  setMedia: (media) => set({ media }),
  setTasks: (tasks) => set({ tasks }),
  addTask: (task) => set((state) => ({ tasks: [...state.tasks, task] })),
  updateTask: (task) => set((state) => ({
    tasks: state.tasks.map((t) => (t.id === task.id ? task : t)),
  })),
  setAnnotations: (taskId, annotations) => set((state) => {
    const newMap = new Map(state.annotations)
    newMap.set(taskId, annotations)
    return { annotations: newMap }
  }),
  addAnnotation: (taskId, annotation) => set((state) => {
    const newMap = new Map(state.annotations)
    const existing = newMap.get(taskId) || []
    newMap.set(taskId, [...existing, annotation])
    return { annotations: newMap }
  }),
  updateAnnotation: (taskId, annotation) => set((state) => {
    const newMap = new Map(state.annotations)
    const existing = newMap.get(taskId) || []
    newMap.set(taskId, existing.map((a) => (a.id === annotation.id ? annotation : a)))
    return { annotations: newMap }
  }),
  deleteAnnotation: (taskId, annotationId) => set((state) => {
    const newMap = new Map(state.annotations)
    const existing = newMap.get(taskId) || []
    newMap.set(taskId, existing.filter((a) => a.id !== annotationId))
    return { annotations: newMap }
  }),
  clear: () => set({ currentProject: null, classes: [], media: [], tasks: [], annotations: new Map() }),
}))