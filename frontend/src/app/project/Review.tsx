import { useProject } from '@/hooks/useProject'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { CheckCircle, MousePointer, SlidersHorizontal, Download, AlertCircle } from 'lucide-react'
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

export function Review() {
  const { currentProject } = useProject()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Review</h1>
        <p className="text-slate-500">Review and approve/reject submitted annotations</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StepCard
          icon={MousePointer}
          title="1. Label"
          description="Annotate frames"
          href={`/projects/${currentProject?.id}/labeling`}
          current={false}
        />
        <StepCard
          icon={CheckCircle}
          title="2. Submit"
          description="Submit for review"
          href={`/projects/${currentProject?.id}/labeling`}
          current={false}
        />
        <StepCard
          icon={AlertCircle}
          title="3. Review"
          description="Approve or reject"
          href={`/projects/${currentProject?.id}/review`}
          current={true}
        />
        <StepCard
          icon={Download}
          title="4. Export"
          description="Export dataset"
          href={`/projects/${currentProject?.id}/export`}
          current={false}
        />
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><AlertCircle className="h-5 w-5" /> Review Queue</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-slate-500 mb-6">Coming soon: Review workflow with:</p>
          <ul className="space-y-2 text-sm text-slate-700">
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-primary-500" /> Submitted tasks queue for reviewers</li>
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-primary-500" /> Side-by-side diff view (original vs annotated)</li>
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-primary-500" /> Approve / Reject with comments</li>
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-primary-500" /> Batch approve/reject</li>
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-primary-500" /> Reviewer workload balancing</li>
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-primary-500" /> Reopen rejected tasks for correction</li>
          </ul>
          <div className="mt-6 flex justify-center">
            <button className="btn-primary" disabled>
              <AlertCircle className="h-4 w-4" /> Open Review Queue (Not implemented yet)
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}