import { useEffect, useState } from 'react'
import { useProject } from '@/hooks/useProject.tsx'
import { api } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Plus, Trash2, Users, Shield, Eye, PenTool } from 'lucide-react'
import toast from 'react-hot-toast'

interface Member {
  id: number
  user_id: number
  email: string
  full_name: string | null
  role: 'owner' | 'admin' | 'labeler' | 'reviewer'
}

const roleIcons = {
  owner: Shield,
  admin: Shield,
  labeler: PenTool,
  reviewer: Eye,
}

const roleColors = {
  owner: 'bg-purple-100 text-purple-700',
  admin: 'bg-blue-100 text-blue-700',
  labeler: 'bg-green-100 text-green-700',
  reviewer: 'bg-amber-100 text-amber-700',
}

export function Members() {
  const { currentProject } = useProject()
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [newRole, setNewRole] = useState<'labeler' | 'reviewer' | 'admin'>('labeler')

  useEffect(() => {
    if (currentProject) loadMembers()
  }, [currentProject])

  const loadMembers = async () => {
    if (!currentProject) return
    try {
      const res = await api.get<Member[]>(`/projects/${currentProject.id}/members`)
      setMembers(res.data)
    } catch (e) {
      toast.error('Failed to load members')
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newEmail.trim()) return
    try {
      await api.post(`/projects/${currentProject!.id}/members`, {
        email: newEmail.trim(),
        role: newRole,
      })
      toast.success('Member added! They can now access this project.')
      setShowAdd(false)
      setNewEmail('')
      loadMembers()
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to add member')
    }
  }

  const handleRemove = async (userId: number) => {
    if (!confirm('Remove this member from the project?')) return
    try {
      await api.delete(`/projects/${currentProject!.id}/members/${userId}`)
      toast.success('Member removed')
      loadMembers()
    } catch (e) {
      toast.error('Failed to remove member')
    }
  }

  if (loading) return <div className="flex items-center justify-center h-64">Loading...</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Team Members</h1>
          <p className="text-slate-500">Invite friends to label on this project</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Invite Member
        </button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" /> Project Members ({members.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {members.length === 0 ? (
            <p className="text-slate-500 text-center py-8">No members yet. Invite someone to collaborate!</p>
          ) : (
            <div className="space-y-3">
              {members.map((m) => {
                const RoleIcon = roleIcons[m.role]
                return (
                  <div key={m.id} className="flex items-center gap-4 p-3 bg-slate-50 rounded-lg">
                    <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-medium">
                      {(m.full_name || m.email)[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900">{m.full_name || m.email}</p>
                      <p className="text-sm text-slate-500">{m.email}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${roleColors[m.role]}`}>
                      <RoleIcon className="h-3 w-3" /> {m.role}
                    </span>
                    {m.role !== 'owner' && (
                      <button
                        onClick={() => handleRemove(m.user_id)}
                        className="p-1 rounded hover:bg-red-50 text-red-600"
                        title="Remove member"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>How to invite</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-2 text-sm text-slate-700 list-decimal list-inside">
            <li>Ask your friend to run LabelForge and create an account (they'll see a "Sign up" link)</li>
            <li>Click "Invite Member" above and enter their email</li>
            <li>Choose their role: <strong>labeler</strong> (can annotate), <strong>reviewer</strong> (can approve), <strong>admin</strong> (full access)</li>
            <li>They'll see the project in their dashboard and can start labeling!</li>
          </ol>
        </CardContent>
      </Card>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card w-full max-w-md p-6">
            <h2 className="text-lg font-semibold mb-4">Invite Member</h2>
            <form onSubmit={handleAdd}>
              <div className="mb-4">
                <label className="label">Email</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="input"
                  placeholder="friend@example.com"
                  required
                  autoFocus
                />
                <p className="text-xs text-slate-500 mt-1">They must have already signed up for LabelForge</p>
              </div>
              <div className="mb-4">
                <label className="label">Role</label>
                <select value={newRole} onChange={(e) => setNewRole(e.target.value as any)} className="input">
                  <option value="labeler">Labeler — can annotate frames</option>
                  <option value="reviewer">Reviewer — can approve/reject</option>
                  <option value="admin">Admin — full access</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAdd(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Invite</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}