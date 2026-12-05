import { useEffect, useState } from 'react'
import { useProject } from '@/hooks/useProject.tsx'
import { api } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Video, Tag, MousePointer, CheckCircle, Clock, Users, SlidersHorizontal } from 'lucide-react'
import { clsx } from 'clsx'
import { ProjectStats } from '@/types'

interface StatCardProps {
  title: string
  value: number
  icon: React.ComponentType<{ className?: string }>
  color: string
  description?: string
}

function StatCard({ title, value, icon: Icon, color, description }: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">{title}</p>
            <p className="text-3xl font-bold text-slate-900 mt-1">{value.toLocaleString()}</p>
            {description && <p className="text-xs text-slate-400 mt-1">{description}</p>}
          </div>
          <div className={clsx('h-12 w-12 rounded-xl flex items-center justify-center', color)}>
            <Icon className="h-6 w-6 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function Overview() {
  const { currentProject } = useProject()
  const [stats, setStats] = useState<ProjectStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (currentProject) {
      loadStats()
    }
  }, [currentProject])

  const loadStats = async () => {
    if (!currentProject) return
    try {
      const res = await api.get(`/projects/${currentProject.id}/stats`)
      setStats(res.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <div className="flex items-center justify-center h-64">Loading...</div>
  if (!stats) return <div className="text-center py-12">No stats available</div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Overview</h1>
        <p className="text-slate-500">Project progress and statistics</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Frames" value={stats.total_frames} icon={Video} color="bg-blue-500" />
        <StatCard title="Labeled" value={stats.labeled_frames} icon={MousePointer} color="bg-green-500" description={`${stats.total_frames > 0 ? Math.round(stats.labeled_frames / stats.total_frames * 100) : 0}% complete`} />
        <StatCard title="Approved" value={stats.approved_frames} icon={CheckCircle} color="bg-emerald-500" />
        <StatCard title="Pending Review" value={stats.submitted_frames || 0} icon={Clock} color="bg-amber-500" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Tag className="h-5 w-5" /> Class Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {Object.entries(stats.class_distribution || {}).length === 0 ? (
              <p className="text-slate-500 text-center py-8">No annotations yet</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(stats.class_distribution || {}).map(([name, count]) => (
                  <div key={name} className="flex items-center gap-3">
                    <div className="h-3 w-3 rounded-full bg-primary-500" />
                    <span className="text-sm font-medium text-slate-700 capitalize">{name}</span>
                    <span className="ml-auto text-sm font-mono text-slate-500">{count}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" /> Labeler Progress</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.labeler_progress?.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No labeling activity</p>
            ) : (
              <div className="space-y-3">
                {stats.labeler_progress.map((p: any) => (
                  <div key={p.user} className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-medium text-sm">
                      {p.user[0].toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-700">{p.user}</p>
                      <div className="h-1.5 bg-slate-200 rounded-full mt-1 overflow-hidden">
                        <div
                          className="h-full bg-primary-500 rounded-full transition-all"
                          style={{ width: `${Math.min(100, p.frames * 10)}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-sm font-mono text-slate-500">{p.frames} frames</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <a href={`/projects/${currentProject?.id}/ingest`} className="btn-secondary">
              <Video className="h-4 w-4" /> Add Media
            </a>
            <a href={`/projects/${currentProject?.id}/classes`} className="btn-secondary">
              <Tag className="h-4 w-4" /> Manage Classes
            </a>
            <a href={`/projects/${currentProject?.id}/sampling`} className="btn-secondary">
              <SlidersHorizontal className="h-4 w-4" /> Configure Sampling
            </a>
            <a href={`/projects/${currentProject?.id}/labeling`} className="btn-primary">
              <MousePointer className="h-4 w-4" /> Start Labeling
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}