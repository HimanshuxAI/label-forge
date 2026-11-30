import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from '@/hooks/useAuth'
import { ProjectProvider } from '@/hooks/useProject'
import App from '@/App'

function renderApp() {
  return render(
    <BrowserRouter>
      <AuthProvider>
        <ProjectProvider>
          <App />
          <Toaster />
        </ProjectProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

describe('App', () => {
  it('renders login page when not authenticated', () => {
    renderApp()
    expect(screen.getByText('Welcome back')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('you@example.com')).toBeInTheDocument()
  })

  it('shows register link', () => {
    renderApp()
    expect(screen.getByText("Don't have an account?")).toBeInTheDocument()
    expect(screen.getByText('Sign up')).toBeInTheDocument()
  })
})