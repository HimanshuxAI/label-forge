import { useProject } from '@/hooks/useProject'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { MousePointer, Video, Tag, SlidersHorizontal, CheckCircle, Download, ChevronLeft, ChevronRight } from 'lucide-react'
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

export function Labeling() {
  const { currentProject } = useProject()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Labeling</h1>
        <p className="text-slate-500">Annotate frames with keyboard-optimized tools</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StepCard
          icon={Video}
          title="1. Ingest"
          description="Upload media"
          href={`/projects/${currentProject?.id}/ingest`}
          current={false}
        />
        <StepCard
          icon={Tag}
          title="2. Classes"
          description="Define classes"
          href={`/projects/${currentProject?.id}/classes`}
          current={false}
        />
        <StepCard
          icon={SlidersHorizontal}
          title="3. Sampling"
          description="Create tasks"
          href={`/projects/${currentProject?.id}/sampling`}
          current={false}
        />
        <StepCard
          icon={MousePointer}
          title="4. Label"
          description="Annotate frames"
          href={`/projects/${currentProject?.id}/labeling`}
          current={true}
        />
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><MousePointer className="h-5 w-5" /> Labeling Canvas</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-slate-500 mb-6">Coming soon: Full keyboard-driven labeling canvas with:</p>
          <ul className="space-y-2 text-sm text-slate-700">
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-primary-500" /> Box, Polygon, Keypoint, Segmentation tools</li>
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-primary-500" /> 1-9, a-z class hotkeys</li>
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-primary-500" /> Space+Drag pan, Scroll zoom</li>
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-primary-500" /> N/→ next, B/← previous, Enter submit</li>
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-primary-500" /> Ctrl+Z undo, Ctrl+Shift+Z redo</li>
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-primary-500" /> Auto-save + sendBeacon on close</li>
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-primary-500" /> Attributes panel (occluded, truncated)</li>
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-primary-500" /> ML-assisted labeling (ONNX/SAM)</li>
          </ul>
          <div className="mt-6 flex justify-center">
            <button className="btn-primary" disabled>
              <MousePointer className="h-4 w-4" /> Open Labeler (Not implemented yet)
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}