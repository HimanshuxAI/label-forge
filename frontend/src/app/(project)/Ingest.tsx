import { useState, useEffect, useRef } from 'react'
import { useProject } from '@/hooks/useProject'
import { api } from '@/lib/api'
import { MediaResponse, FrameExtractConfig, MediaType } from '@/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Video, Image, Upload, Loader2, Trash2, Play, Settings, X } from 'lucide-react'
import { clsx } from 'clsx'
import toast from 'react-hot-toast'

export function Ingest() {
  const { currentProject, setMedia } = useProject()
  const [media, setMediaList] = useState<MediaResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [showExtract, setShowExtract] = useState<string | null>(null)
  const [extractConfig, setExtractConfig] = useState<FrameExtractConfig>({
    stride: 5,
    start_frame: 0,
    end_frame: null,
    max_frames: 500,
    keyframes_only: false,
  })
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (currentProject) loadMedia()
  }, [currentProject])

  const loadMedia = async () => {
    if (!currentProject) return
    try {
      const res = await api.get<MediaResponse[]>(`/projects/${currentProject.id}/media`)
      setMediaList(res.data)
      setMedia(res.data)
    } catch (e) {
      toast.error('Failed to load media')
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    uploadFiles(Array.from(files))
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.dataTransfer.files.length > 0) {
      uploadFiles(Array.from(e.dataTransfer.files))
    }
  }

  const uploadFiles = async (files: File[]) => {
    if (!currentProject) return
    setUploading(true)
    for (const file of files) {
      const formData = new FormData()
      formData.append('file', file)
      try {
        const res = await api.post<MediaResponse>(`/projects/${currentProject.id}/media`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        setMediaList(prev => [...prev, res.data])
        setMedia(prev => [...prev, res.data])
        toast.success(`Uploaded ${file.name}`)
      } catch (err) {
        toast.error(`Failed to upload ${file.name}`)
      }
    }
    setUploading(false)
  }

  const handleDeleteMedia = async (mediaId: number) => {
    if (!confirm('Delete this media and all its extracted frames?')) return
    try {
      await api.delete(`/projects/${currentProject!.id}/media/${mediaId}`)
      setMediaList(prev => prev.filter(m => m.id !== mediaId))
      setMedia(prev => prev.filter(m => m.id !== mediaId))
      toast.success('Media deleted')
    } catch (e) {
      toast.error('Failed to delete media')
    }
  }

  const handleExtractFrames = async (mediaId: number) => {
    try {
      await api.post(`/projects/${currentProject!.id}/media/${mediaId}/extract-frames`, extractConfig)
      toast.success('Frames extracted and tasks created')
      setShowExtract(null)
    } catch (e) {
      toast.error('Failed to extract frames')
    }
  }

  const getTypeIcon = (type: MediaType) => type === 'video' ? Video : Image
  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Ingest Media</h1>
        <p className="text-slate-500">Upload videos or images and extract frames for labeling</p>
      </div>

      <Card className={clsx('border-2 border-dashed', uploading && 'border-primary-300 bg-primary-50')}>
        <div
          className="p-12 text-center"
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".mp4,.mov,.avi,.mkv,.webm,.jpg,.jpeg,.png,.webp,.bmp,.tiff"
            onChange={handleFileSelect}
            className="hidden"
            disabled={uploading}
          />
          <Upload className="mx-auto h-12 w-12 text-slate-300 mb-4" />
          <p className="text-lg font-medium text-slate-900">Drag & drop videos or images here</p>
          <p className="text-slate-500 mt-1">or click to browse</p>
          <p className="text-xs text-slate-400 mt-2">MP4, MOV, AVI, MKV, WebM, JPG, PNG, WebP, BMP, TIFF</p>
          {uploading && (
            <div className="mt-4 flex items-center justify-center gap-2 text-primary-600">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Uploading...</span>
            </div>
          )}
        </div>
      </Card>

      {media.length === 0 && !uploading ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Video className="mx-auto h-16 w-16 text-slate-300 mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">No media uploaded</h3>
            <p className="text-slate-500">Upload videos or images to get started</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {media.map((m) => (
            <MediaCard
              key={m.id}
              media={m}
              onDelete={() => handleDeleteMedia(m.id)}
              onExtract={() => setShowExtract(String(m.id))}
              showExtract={showExtract === String(m.id)}
              extractConfig={extractConfig}
              setExtractConfig={setExtractConfig}
              closeExtract={() => setShowExtract(null)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function MediaCard({
  media,
  onDelete,
  onExtract,
  showExtract,
  extractConfig,
  setExtractConfig,
  closeExtract,
}: {
  media: MediaResponse
  onDelete: () => void
  onExtract: () => void
  showExtract: boolean
  extractConfig: FrameExtractConfig
  setExtractConfig: (c: FrameExtractConfig) => void
  closeExtract: () => void
}) {
  const TypeIcon = media.type === 'video' ? Video : Image
  const canExtract = media.type === 'video'

  return (
    <Card className="overflow-hidden">
      <div className="p-4">
        <div className="flex items-center gap-4">
          <div className={clsx('h-14 w-14 rounded-lg flex items-center justify-center', media.type === 'video' ? 'bg-blue-100' : 'bg-green-100')}>
            <TypeIcon className={clsx('h-7 w-7', media.type === 'video' ? 'text-blue-600' : 'text-green-600')} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-slate-900 truncate">{media.original_filename}</p>
            <p className="text-sm text-slate-500">
              {media.type === 'video' && media.duration_seconds
                ? `${Math.floor(media.duration_seconds / 60)}:${String(Math.floor(media.duration_seconds % 60)).padStart(2, '0')} • ${media.frame_count} frames • ${media.width}×${media.height}`
                : `${media.width}×${media.height}`}
            </p>
            <p className="text-xs text-slate-400">{formatSize(media.size_bytes)}</p>
          </div>
          <div className="flex items-center gap-2">
            {canExtract && (
              <>
                <button
                  onClick={onExtract}
                  className={clsx('btn-secondary', showExtract && 'bg-primary-50 border-primary-300 text-primary-700')}
                >
                  <Settings className="h-4 w-4" /> {showExtract ? 'Configure' : 'Extract Frames'}
                </button>
                <button onClick={onDelete} className="btn-ghost text-red-600 hover:bg-red-50">
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {showExtract && canExtract && (
          <div className="border-t border-slate-200 p-4 bg-slate-50 animate-slide-down">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-medium text-slate-900">Frame Extraction Settings</h4>
              <button onClick={closeExtract} className="p-1 rounded hover:bg-slate-200"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Stride (every N frames)</label>
                <input
                  type="number"
                  min="1"
                  max="1000"
                  value={extractConfig.stride}
                  onChange={(e) => setExtractConfig({ ...extractConfig, stride: parseInt(e.target.value) || 1 })}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Start Frame</label>
                <input
                  type="number"
                  min="0"
                  value={extractConfig.start_frame}
                  onChange={(e) => setExtractConfig({ ...extractConfig, start_frame: parseInt(e.target.value) || 0 })}
                  className="input"
                />
              </div>
              <div>
                <label className="label">End Frame (optional)</label>
                <input
                  type="number"
                  min="0"
                  value={extractConfig.end_frame || ''}
                  onChange={(e) => setExtractConfig({ ...extractConfig, end_frame: e.target.value ? parseInt(e.target.value) : null })}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Max Frames</label>
                <input
                  type="number"
                  min="1"
                  max="5000"
                  value={extractConfig.max_frames}
                  onChange={(e) => setExtractConfig({ ...extractConfig, max_frames: parseInt(e.target.value) || 500 })}
                  className="input"
                />
              </div>
              <div className="sm:col-span-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  id="keyframes"
                  checked={extractConfig.keyframes_only}
                  onChange={(e) => setExtractConfig({ ...extractConfig, keyframes_only: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                />
                <label htmlFor="keyframes" className="text-sm text-slate-700">Keyframes only (I-frames)</label>
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={closeExtract} className="btn-secondary">Cancel</button>
              <button onClick={onExtract} className="btn-primary">
                <Play className="h-4 w-4" /> Extract & Create Tasks
              </button>
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}