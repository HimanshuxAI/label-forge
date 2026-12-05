import { useProject } from '@/hooks/useProject.tsx'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Download, CheckCircle, FileText, Code, Database, MousePointer } from 'lucide-react'
import { Link } from 'react-router-dom'
import { clsx } from 'clsx'

function StepCard({ icon: Icon, title, description, href, current }: { icon: React.ComponentType<{ className?: string }>, title: string, description: string, href: string, current: boolean }) {
  return (
    <Link to={href} className={clsx('card p-6 flex items-start gap-4 transition-all', current && 'ring-2 ring-primary-500 bg-primary-50')}>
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

const formats = [
  { id: 'yolo', name: 'YOLO', ext: '.zip', icon: Code, desc: 'YOLOv8 txt + data.yaml (Ultralytics)' },
  { id: 'coco', name: 'COCO', ext: '.zip', icon: Database, desc: 'COCO JSON format (Detectron2, MMDetection)' },
  { id: 'voc', name: 'Pascal VOC', ext: '.zip', icon: FileText, desc: 'VOC XML annotations' },
  { id: 'csv', name: 'CSV', ext: '.csv', icon: FileText, desc: 'Flat CSV for spreadsheet review' },
]

export function Export() {
  const { currentProject } = useProject()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Export</h1>
        <p className="text-slate-500">Export your labeled dataset in multiple formats</p>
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
          title="2. Review"
          description="Approve annotations"
          href={`/projects/${currentProject?.id}/review`}
          current={false}
        />
        <StepCard
          icon={Download}
          title="3. Export"
          description="Download dataset"
          href={`/projects/${currentProject?.id}/export`}
          current={true}
        />
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Download className="h-5 w-5" /> Create Export</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
            {formats.map((fmt) => (
              <div key={fmt.id} className="card p-4 hover:shadow-md transition-shadow cursor-pointer border-2 border-slate-200 hover:border-primary-300">
                <div className="flex items-center gap-3 mb-2">
                  <div className="h-10 w-10 rounded-lg bg-primary-100 flex items-center justify-center">
                    <fmt.icon className="h-5 w-5 text-primary-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">{fmt.name}</p>
                    <p className="text-xs text-slate-500">{fmt.ext}</p>
                  </div>
                </div>
                <p className="text-sm text-slate-600">{fmt.desc}</p>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <div>
              <label className="label">Filter</label>
              <select className="input">
                <option value="approved">Approved only</option>
                <option value="all">All (approved + submitted)</option>
                <option value="custom">Custom filter...</option>
              </select>
            </div>
            <div>
              <label className="label">Split</label>
              <select className="input">
                <option value="none">No split (all in train)</option>
                <option value="train_val">Train/Val split (80/20)</option>
                <option value="train_val_test">Train/Val/Test (70/20/10)</option>
              </select>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button className="btn-primary">
              <Download className="h-4 w-4" /> Generate Export
            </button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Download className="h-5 w-5" /> Export History</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-slate-500 text-center py-8">No exports yet. Create your first export above.</p>
        </CardContent>
      </Card>
    </div>
  )
}