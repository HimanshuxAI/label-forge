import { useProject } from '@/hooks/useProject'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { SlidersHorizontal, Video, MousePointer, CheckCircle, Download } from 'lucide-react'
import Link from 'next/link'
import { clsx } from 'clsx'

function StepCard({ icon: Icon, title, description, href, current }: { icon: React.ComponentType<{ className?: string }>, title: string, description: string, href: string, current: boolean }) {
  return (
    <Link href={href} className={clsx('card p-6 flex items-start gap-4 transition-all', current && 'ring-2 ring-primary-500 bg-primary-50')}>
      <div className={clsx('h-12 w-12 rounded-xl flex items-center justify-center flex-shrink-0', current ? 'bg-primary-100 text-primary-600' : 'bg-slate-100 text-slate-400')}>
        <Icon className="h-6 w-6" />
      </div>
      <div>
        <h3 className="font-semibold text-slate-900">{title}</h3>
        <p className="text-slate-500 text-sm mt-1">{description}</p>
      </div>
    </Link>
  )
}

export function Sampling() {
  const { currentProject } = useProject()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Sampling</h1>
        <p className="text-slate-500">Configure how frames are sampled from your media</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StepCard
          icon={Video}
          title="Ingest Media"
          description="Upload videos or images"
          href={`/projects/${currentProject?.id}/ingest`}
          current={false}
        />
        <StepCard
          icon={SlidersHorizontal}
          title="Configure Sampling"
          description="Set stride, keyframes, random sampling"
          href={`/projects/${currentProject?.id}/sampling`}
          current={true}
        />
        <StepCard
          icon={MousePointer}
          title="Start Labeling"
          description="Begin annotating frames"
          href={`/projects/${currentProject?.id}/labeling`}
          current={false}
        />
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><SlidersHorizontal className="h-5 w-5" /> Sampling Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-slate-500 mb-6">Coming soon: Configure frame sampling strategies</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Strategy</label>
              <select className="input">
                <option>Stride (every N frames)</option>
                <option>Random percentage</option>
                <option>Keyframes only</option>
              </select>
            </div>
            <div>
              <label className="label">Stride</label>
              <input type="number" defaultValue={5} min={1} max={1000} className="input" />
            </div>
            <div>
              <label className="label">Start Frame</label>
              <input type="number" defaultValue={0} min={0} className="input" />
            </div>
            <div>
              <label className="label">Max Frames per Media</label>
              <input type="number" defaultValue={500} min={1} max={5000} className="input" />
            </div>
            <div className="sm:col-span-2 flex items-center gap-2">
              <input type="checkbox" id="keyframes" className="h-4 w-4 rounded border-slate-300 text-primary-600" />
              <label htmlFor="keyframes" className="text-sm text-slate-700">Keyframes only (I-frames)</label>
            </div>
          </div>
          <div className="mt-6 flex justify-end">
            <button className="btn-primary">Create Tasks</button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}