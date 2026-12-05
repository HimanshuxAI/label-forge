import { create } from 'zustand'
import { ProjectResponse, ClassResponse, MediaResponse, TaskResponse, AnnotationResponse } from '@/types'
import { ReactNode } from 'react'

interface ProjectState {
  currentProject: ProjectResponse | null
  classes: ClassResponse[]
  media: MediaResponse[]
  tasks: TaskResponse[]
  annotations: Map<number, AnnotationResponse[]>
  loading: boolean
  setProject: (project: ProjectResponse | null) => void
  setClasses: (classes: ClassResponse[]) => void
  addClass: (cls: ClassResponse) => void
  updateClass: (cls: ClassResponse) => void
  deleteClass: (id: number) => void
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

const useProjectStore = create<ProjectState>(
  (set) => ({
    currentProject: null,
    classes: [],
    media: [],
    tasks: [],
    annotations: new Map(),
    loading: false,

    setProject: function(project: ProjectResponse | null) {
      return set({ currentProject: project })
    },
    setClasses: function(classes: ClassResponse[]) {
      return set({ classes })
    },
    addClass: function(cls: ClassResponse) {
      return set((state) => ({ classes: [...state.classes, cls] }))
    },
    updateClass: function(cls: ClassResponse) {
      return set((state) => ({
        classes: state.classes.map(function(c) { return (c.id === cls.id ? cls : c) })
      }))
    },
    deleteClass: function(id: number) {
      return set((state) => ({ classes: state.classes.filter(function(c) { return c.id !== id }) }))
    },
    setMedia: function(media: MediaResponse[]) {
      return set({ media })
    },
    setTasks: function(tasks: TaskResponse[]) {
      return set({ tasks })
    },
    addTask: function(task: TaskResponse) {
      return set((state) => ({ tasks: [...state.tasks, task] }))
    },
    updateTask: function(task: TaskResponse) {
      return set((state) => ({
        tasks: state.tasks.map(function(t) { return (t.id === task.id ? task : t) })
      }))
    },
    setAnnotations: function(taskId: number, annotations: AnnotationResponse[]) {
      return set(function(state) {
        var newMap = new Map(state.annotations)
        newMap.set(taskId, annotations)
        return { annotations: newMap }
      })
    },
    addAnnotation: function(taskId: number, annotation: AnnotationResponse) {
      return set(function(state) {
        var newMap = new Map(state.annotations)
        var existing = newMap.get(taskId) || []
        newMap.set(taskId, [...existing, annotation])
        return { annotations: newMap }
      })
    },
    updateAnnotation: function(taskId: number, annotation: AnnotationResponse) {
      return set(function(state) {
        var newMap = new Map(state.annotations)
        var existing = newMap.get(taskId) || []
        newMap.set(taskId, existing.map(function(a) { return (a.id === annotation.id ? annotation : a) }))
        return { annotations: newMap }
      })
    },
    deleteAnnotation: function(taskId: number, annotationId: number) {
      return set(function(state) {
        var newMap = new Map(state.annotations)
        var existing = newMap.get(taskId) || []
        newMap.set(taskId, existing.filter(function(a) { return a.id !== annotationId }))
        return { annotations: newMap }
      })
    },
    clear: function() {
      return set({ currentProject: null, classes: [], media: [], tasks: [], annotations: new Map() })
    }
  })
)

export const useProject = function() { return useProjectStore() }

// Provider component
interface ProjectProviderProps {
  children: ReactNode
}

export function ProjectProvider(props: ProjectProviderProps) {
  return <>{props.children}</>
}