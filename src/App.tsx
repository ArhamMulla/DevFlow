import { useEffect, useState } from 'react'
import { AppShell } from './components/AppShell'
import { useAuth } from './context/AuthContext'
import { fetchProjects, type Project } from './lib/projects'
import { fetchTasks, type Task } from './lib/tasks'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { ProjectDetailsPage } from './pages/ProjectDetailsPage'
import { ProjectsPage } from './pages/ProjectsPage'
import { TasksPage } from './pages/TasksPage'
import { SettingsPage } from './pages/SettingsPage'

type AppView = 'dashboard' | 'projects' | 'tasks' | 'project-details' | 'settings' | 'login' | 'unknown'
type AppRoute = { view: AppView; projectId?: string; taskId?: string; focusBoard?: boolean }

function routeFromPath(pathname: string, search = ''): AppRoute {
  if (pathname === '/dashboard' || pathname === '/') return { view: 'dashboard' }
  if (pathname === '/projects') return { view: 'projects' }
  if (pathname === '/tasks') return { view: 'tasks' }
  if (pathname === '/settings') return { view: 'settings' }
  if (pathname === '/login') return { view: 'login' }
  const projectMatch = pathname.match(/^\/projects\/([^/]+)$/)
  if (projectMatch) {
    const params = new URLSearchParams(search)
    return { view: 'project-details', projectId: decodeURIComponent(projectMatch[1]), taskId: params.get('task') ?? undefined, focusBoard: params.get('board') === '1' }
  }
  return { view: 'unknown' }
}

function pathForView(view: string, projectId?: string, taskId?: string, focusBoard = false) {
  if (view === 'project-details' && projectId) {
    const params = new URLSearchParams()
    if (taskId) params.set('task', taskId)
    if (focusBoard) params.set('board', '1')
    const query = params.toString()
    return `/projects/${encodeURIComponent(projectId)}${query ? `?${query}` : ''}`
  }
  if (view === 'projects' || view === 'tasks' || view === 'dashboard' || view === 'settings') return `/${view}`
  return '/dashboard'
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => routeFromPath(window.location.pathname, window.location.search))
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchProjects, setSearchProjects] = useState<Project[]>([])
  const [searchTasks, setSearchTasks] = useState<Task[]>([])
  const { user, isLoading, signIn, signUp, signOut } = useAuth()

  useEffect(() => {
    const handlePopState = () => {
      setRoute(routeFromPath(window.location.pathname, window.location.search))
      setSidebarOpen(false)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    if (isLoading || !user || (route.view !== 'login' && route.view !== 'unknown')) return
    window.history.replaceState({}, '', '/dashboard')
    setRoute({ view: 'dashboard' })
  }, [isLoading, route.view, user])

  useEffect(() => {
    if (!user) {
      setSearchProjects([])
      setSearchTasks([])
      return
    }
    let isActive = true
    void Promise.all([fetchProjects(user.id), fetchTasks(user.id)]).then(([projects, tasks]) => {
      if (isActive) {
        setSearchProjects(projects)
        setSearchTasks(tasks)
      }
    }).catch(() => {
      if (isActive) {
        setSearchProjects([])
        setSearchTasks([])
      }
    })
    return () => { isActive = false }
  }, [route.projectId, route.view, user])

  const navigate = (nextView: string, projectId?: string, taskIdOrReplace?: string | boolean, replace = false, focusBoard = false) => {
    const taskId = typeof taskIdOrReplace === 'string' ? taskIdOrReplace : undefined
    const shouldReplace = typeof taskIdOrReplace === 'boolean' ? taskIdOrReplace : replace
    const nextPath = pathForView(nextView, projectId, taskId, focusBoard)
    const currentPath = `${window.location.pathname}${window.location.search}`
    if (currentPath !== nextPath) {
      if (shouldReplace) window.history.replaceState({}, '', nextPath)
      else window.history.pushState({}, '', nextPath)
    }
    const nextUrl = new URL(nextPath, window.location.origin)
    setRoute(routeFromPath(nextUrl.pathname, nextUrl.search))
    setSidebarOpen(false)
  }

  const handleLogout = async () => {
    await signOut()
    navigate('login', undefined, true)
  }

  if (isLoading) return <div className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500">Loading your workspace...</div>
  if (!user) return <LoginPage onLogin={signIn} onSignup={signUp} />
  if (route.view === 'login' || route.view === 'unknown') return <div className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500">Redirecting...</div>

  const title = route.view === 'project-details' ? 'Project board' : route.view === 'projects' ? 'Projects' : route.view === 'tasks' ? 'My tasks' : route.view === 'settings' ? 'Settings' : 'Dashboard'
  const activeView = route.view === 'project-details' ? 'projects' : route.view
  return <AppShell active={activeView} title={title} userEmail={user.email} projects={searchProjects} tasks={searchTasks} onLogout={handleLogout} onNavigate={navigate} onCreate={() => navigate('projects')} sidebarOpen={sidebarOpen} onToggleSidebar={() => setSidebarOpen(open => !open)}>{route.view === 'dashboard' && <DashboardPage onOpenProject={projectId => navigate('project-details', projectId)} onViewProjects={() => navigate('projects')} />}{route.view === 'projects' && <ProjectsPage onOpenProject={projectId => navigate('project-details', projectId)} onCreate={() => undefined} />}{route.view === 'tasks' && <TasksPage onOpenProject={(projectId, focusBoard) => navigate('project-details', projectId, undefined, false, focusBoard)} />}{route.view === 'settings' && <SettingsPage onLogout={handleLogout} />}{route.view === 'project-details' && <ProjectDetailsPage projectId={route.projectId ?? null} targetTaskId={route.taskId ?? null} focusBoard={route.focusBoard ?? false} onBack={() => navigate('projects')} />}</AppShell>
}
