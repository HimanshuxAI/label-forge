import { Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from '@/components/Layout'
import { Login } from '@/app/auth/Login'
import { Register } from '@/app/auth/Register'
import { Projects } from '@/app/dashboard/Projects'
import { ProjectLayout } from '@/app/project/ProjectLayout'
import { Overview } from '@/app/project/Overview'
import { Ingest } from '@/app/project/Ingest'
import { Classes } from '@/app/project/Classes'
import { Sampling } from '@/app/project/Sampling'
import { Labeling } from '@/app/project/Labeling'
import { Review } from '@/app/project/Review'
import { Export } from '@/app/project/Export'
import { Members } from '@/app/project/Members'
import { useAuth } from '@/hooks/useAuth.tsx'

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  return user ? <>{children}</> : <Navigate to="/login" replace />
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<PrivateRoute><Layout /></PrivateRoute>}>
        <Route path="/" element={<Navigate to="/projects" replace />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:projectId" element={<ProjectLayout />}>
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<Overview />} />
          <Route path="ingest" element={<Ingest />} />
          <Route path="classes" element={<Classes />} />
          <Route path="sampling" element={<Sampling />} />
          <Route path="labeling" element={<Labeling />} />
          <Route path="review" element={<Review />} />
          <Route path="export" element={<Export />} />
          <Route path="members" element={<Members />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App