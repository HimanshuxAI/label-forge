import { useEffect, useState } from 'react'
import { useProject } from '@/hooks/useProject'
import { api } from '@/lib/api'
import { ClassResponse, ClassCreate } from '@/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Plus, Trash2, GripVertical, Palette, Keyboard } from 'lucide-react'
import { clsx } from 'clsx'
import toast from 'react-hot-toast'

export function Classes() {
  const { currentProject, classes, setClasses } = useProject()
  const [showCreate, setShowCreate] = useState(false)
  const [newClass, setNewClass] = useState<Partial<ClassCreate>>({ name: '', color: '#3b82f6', type: 'box', hotkey: '', order: 0 })

  useEffect(() => {
    if (currentProject && classes.length === 0) {
      loadClasses()
    }
  }, [currentProject, classes.length])

  const loadClasses = async () => {
    if (!currentProject) return
    try {
      const res = await api.get<ClassResponse[]>(`/projects/${currentProject.id}/classes`)
      setClasses(res.data)
    } catch (e) {
      toast.error('Failed to load classes')
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newClass.name?.trim()) return
    try {
      const res = await api.post<ClassResponse>(`/projects/${currentProject!.id}/classes`, newClass)
      setClasses(prev => [...prev, res.data])
      toast.success('Class created')
      setShowCreate(false)
      setNewClass({ name: '', color: '#3b82f6', type: 'box', hotkey: '', order: 0 })
    } catch (e) {
      toast.error('Failed to create class')
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this class?')) return
    try {
      await api.delete(`/projects/${currentProject!.id}/classes/${id}`)
      setClasses(prev => prev.filter(c => c.id !== id))
      toast.success('Class deleted')
    } catch (e) {
      toast.error('Failed to delete class')
    }
  }

  const handleReorder = async (newOrder: ClassResponse[]) => {
    try {
      await api.post(`/projects/${currentProject!.id}/classes/reorder`, { class_ids: newOrder.map(c => c.id) })
      setClasses(newOrder)
    } catch (e) {
      toast.error('Failed to reorder')
      loadClasses()
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Classes</h1>
          <p className="text-slate-500">Define annotation classes with colors and hotkeys</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Class
        </button>
      </div>

      <Card>
        <CardContent className="p-4">
          {classes.length === 0 ? (
            <div className="text-center py-12">
              <Palette className="mx-auto h-12 w-12 text-slate-300 mb-4" />
              <h3 className="text-lg font-medium text-slate-900 mb-2">No classes defined</h3>
              <p className="text-slate-500 mb-6">Create classes for your annotation types</p>
              <button onClick={() => setShowCreate(true)} className="btn-primary">
                <Plus className="h-4 w-4" /> Create First Class
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {classes.map((cls, idx) => (
                <div key={cls.id} className="flex items-center gap-4 p-3 bg-slate-50 rounded-lg group">
                  <GripVertical className="h-5 w-5 text-slate-400 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100" />
                  <div className="h-8 w-8 rounded-lg flex-shrink-0" style={{ backgroundColor: cls.color }} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900">{cls.name}</p>
                    <p className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-slate-200 rounded text-slate-700">{cls.type}</span>
                      {cls.hotkey && <Keyboard className="h-3 w-3" />}
                      {cls.hotkey && <span className="px-2 py-0.5 bg-slate-200 rounded text-slate-700 text-xs font-mono">{cls.hotkey}</span>}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDelete(cls.id)}
                    className="p-1 rounded hover:bg-red-50 text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card w-full max-w-md p-6">
            <h2 className="text-lg font-semibold mb-4">Create Class</h2>
            <form onSubmit={handleCreate}>
              <div className="mb-4">
                <label className="label">Name</label>
                <input
                  type="text"
                  value={newClass.name}
                  onChange={(e) => setNewClass({ ...newClass, name: e.target.value })}
                  className="input"
                  placeholder="person, car, ring, etc."
                  required
                />
              </div>
              <div className="mb-4">
                <label className="label">Color</label>
                <input
                  type="color"
                  value={newClass.color}
                  onChange={(e) => setNewClass({ ...newClass, color: e.target.value })}
                  className="input h-10 w-20 cursor-pointer"
                />
              </div>
              <div className="mb-4">
                <label className="label">Type</label>
                <select
                  value={newClass.type}
                  onChange={(e) => setNewClass({ ...newClass, type: e.target.value as any })}
                  className="input"
                >
                  <option value="box">Box</option>
                  <option value="polygon">Polygon</option>
                  <option value="keypoint">Keypoint</option>
                  <option value="segmentation">Segmentation</option>
                  <option value="classification">Classification</option>
                </select>
              </div>
              <div className="mb-4">
                <label className="label">Hotkey (optional)</label>
                <input
                  type="text"
                  value={newClass.hotkey || ''}
                  onChange={(e) => setNewClass({ ...newClass, hotkey: e.target.value })}
                  className="input"
                  placeholder="1, a, etc."
                  maxLength={1}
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