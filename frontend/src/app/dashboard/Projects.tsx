import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, Filter, MoreVertical, Edit, Trash2, Users, Eye, Download } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useProject } from '@/hooks/useProject'
import { api } from '@/lib/api'
import { ProjectResponse, ProjectCreate } from '@/types'
import toast from 'react-hot-toast'

export function Projects() {
  const { user } = useAuth()
  const { setProject, clear } = useProject()
  const [projects, setProjects] = useState<ProjectResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')

  useEffect(() => {
    loadProjects()
  }, [])

  const loadProjects = async () => {
    try {
      const res = await api.get<ProjectResponse[]>('/projects')
      setProjects(res.data)
    } catch (e) {
      toast.error('Failed to load projects')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    try {
      const res = await api.post<ProjectResponse>('/projects', { name: newName.trim(), annotation_type: 'detection' })
      toast.success('Project created')
      setShowCreate(false)
      setNewName('')
      loadProjects()
    } catch (e) {
      toast.error('Failed to create project')
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this project? This cannot be undone.')) return
    try {
      await api.delete(`/projects/${id}`)
      toast.success('Project deleted')
      loadProjects()
    } catch (e) {
      toast.error('Failed to delete project')
    }
  }

  if (loading) return <div className="flex items-center justify-center h-64">Loading...</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
          <p className="text-slate-500">Manage your labeling projects</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" /> New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="mx-auto h-16 w-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
            <Video className="h-8 w-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-medium text-slate-900 mb-2">No projects yet</h3>
          <p className="text-slate-500 mb-6">Create your first project to start labeling</p>
          <button onClick={() => setShowCreate(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Create Project
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} onDelete={handleDelete} />
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card w-full max-w-md p-6">
            <h2 className="text-lg font-semibold mb-4">Create Project</h2>
            <form onSubmit={handleCreate}>
              <div className="mb-4">
                <label className="label">Project Name</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="input"
                  placeholder="My Ring Detection Project"
                  autoFocus
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function ProjectCard({ project, onDelete }: { project: ProjectResponse; onDelete: (id: number) => void }) {
  return (
    <Link to={`/projects/${project.id}`} className="card p-5 hover:shadow-md transition-shadow group">
      <div className="flex items-start justify-between mb-3">
        <h3 className="font-semibold text-slate-900 truncate pr-2">{project.name}</h3>
        <div className="relative">
          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDelete(project.id) }}
            className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
            aria-label="Delete project"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      {project.description && <p className="text-sm text-slate-500 mb-3 line-clamp-2">{project.description}</p>}
      <div className="flex items-center gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {project.annotation_type}</span>
        <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> Owner: {project.owner_id}</span>
      </div>
    </Link>
  )
}