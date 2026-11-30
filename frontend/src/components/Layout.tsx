import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { LayoutDashboard, Video, Tag, Settings, LogOut, User, ChevronLeft, ChevronRight } from 'lucide-react'
import { clsx } from 'clsx'
import { useState } from 'react'

export function Layout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)

  const navItems = [
    { path: '/projects', label: 'Projects', icon: LayoutDashboard },
  ]

  return (
    <div className="min-h-screen bg-slate-50">
      <aside
        className={clsx(
          'fixed left-0 top-0 z-40 h-screen bg-white border-r border-slate-200 transition-all duration-200',
          collapsed ? 'w-16' : 'w-64'
        )}
      >
        <div className="flex h-full flex-col">
          <div className={clsx('flex h-16 items-center gap-3 border-b border-slate-200 px-4', collapsed && 'justify-center')}>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 text-white font-bold text-sm">LF</div>
            {!collapsed && <span className="font-semibold text-slate-900">LabelForge</span>}
          </div>

          <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname === item.path
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    clsx(
                      'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-primary-50 text-primary-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                      collapsed && 'justify-center'
                    )
                  }
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                  {!collapsed && <span>{item.label}</span>}
                </NavLink>
              )
            })}
          </nav>

          <div className="border-t border-slate-200 p-3">
            <div className={clsx('flex items-center gap-3', collapsed && 'justify-center')}>
              <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-medium text-sm">
                {user?.email?.[0]?.toUpperCase()}
              </div>
              {!collapsed && (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{user?.full_name || user?.email}</p>
                  <p className="text-xs text-slate-500 capitalize">{user?.role}</p>
                </div>
              )}
            </div>
            <button
              onClick={logout}
              className={clsx(
                'mt-2 flex items-center gap-2 w-full rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors',
                collapsed && 'justify-center'
              )}
              title={collapsed ? 'Logout' : undefined}
            >
              <LogOut className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
              {!collapsed && <span>Logout</span>}
            </button>
          </div>
        </div>
      </aside>

      <main
        className={clsx(
          'min-h-screen transition-all duration-200',
          collapsed ? 'lg:ml-16' : 'lg:ml-64'
        )}
      >
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-sm border-b border-slate-200">
          <div className="flex h-16 items-center justify-between px-4 sm:px-6">
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100"
              aria-label="Toggle sidebar"
            >
              {collapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
            </button>
            <h1 className="text-lg font-semibold text-slate-900">
              {location.pathname === '/projects' ? 'Projects' : 'Project'}
            </h1>
          </div>
        </header>
        <div className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}