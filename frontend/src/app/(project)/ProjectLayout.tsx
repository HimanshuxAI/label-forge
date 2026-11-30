import { Outlet, NavLink, useParams, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { LayoutDashboard, Video, Tag, SlidersHorizontal, MousePointer, CheckCircle, Download, ChevronLeft, ChevronRight } from 'lucide-react'
import { useProject } from '@/hooks/useProject'
import { api } from '@/lib/api'
import { ProjectResponse, ClassResponse, MediaResponse } from '@/types'
import { clsx } from 'clsx'
import { useState } from 'react'
import toast from 'react-hot-toast'

const projectNav = [
  { path: 'overview', label: 'Overview', icon: LayoutDashboard },
  { path: 'ingest', label: 'Ingest', icon: Video },
  { path: 'classes', label: 'Classes', icon: Tag },
  { path: 'sampling', label: 'Sampling', icon: SlidersHorizontal },
  { path: 'labeling', label: 'Labeling', icon: MousePointer },
  { path: 'review', label: 'Review', icon: CheckCircle },
  { path: 'export', label: 'Export', icon: Download },
]

export function ProjectLayout() {
  const { projectId } = useParams<{ projectId: string }>()
  const { currentProject, setProject, setClasses, setMedia, clear } = useProject()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    if (projectId) {
      loadProject(projectId)
    }
    return () => clear()
  }, [projectId])

  const loadProject = async (id: string) => {
    try {
      const [projRes, classesRes, mediaRes] = await Promise.all([
        api.get<ProjectResponse>(`/projects/${id}`),
        api.get<ClassResponse[]>(`/projects/${id}/classes`),
        api.get<MediaResponse[]>(`/projects/${id}/media`),
      ])
      setProject(projRes.data)
      setClasses(classesRes.data)
      setMedia(mediaRes.data)
    } catch (e) {
      toast.error('Failed to load project')
    }
  }

  if (!currentProject) return <div className="flex items-center justify-center h-64">Loading project...</div>

  return (
    <div className="min-h-screen bg-slate-50">
      <aside
        className={clsx(
          'fixed left-0 top-0 z-40 h-screen bg-white border-r border-slate-200 transition-all duration-200 lg:ml-64',
          collapsed ? 'w-16' : 'w-56'
        )}
      >
        <div className="flex h-full flex-col">
          <div className={clsx('flex h-16 items-center gap-3 border-b border-slate-200 px-3', collapsed && 'justify-center')}>
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="p-1 rounded hover:bg-slate-100 flex-shrink-0"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
            </button>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-900 truncate">{currentProject.name}</p>
                <p className="text-xs text-slate-500 capitalize">{currentProject.annotation_type}</p>
              </div>
            )}
          </div>

          <nav className="flex-1 overflow-y-auto p-2 space-y-1" aria-label="Project navigation">
            {projectNav.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname.endsWith(item.path)
              return (
                <NavLink
                  key={item.path}
                  to={`/projects/${projectId}/${item.path}`}
                  className={({ isActive }) =>
                    clsx(
                      'flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-primary-50 text-primary-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                      collapsed && 'justify-center'
                    )
                  }
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                  {!collapsed && <span>{item.label}</span>}
                </NavLink>
              )
            })}
          </nav>
        </div>
      </aside>

      <main className={clsx('transition-all duration-200', collapsed ? 'lg:ml-72' : 'lg:ml-112')}>
        <Outlet />
      </main>
    </div>
  )
}