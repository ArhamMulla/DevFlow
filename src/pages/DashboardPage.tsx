import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, CheckCircle2, ClipboardList, FolderKanban, ListTodo, MoreHorizontal } from 'lucide-react'
import { ProjectCard } from '../components/ProjectCard'
import { StatCard } from '../components/StatCard'
import { useAuth } from '../context/AuthContext'
import { fetchProjects, type Project as DatabaseProject } from '../lib/projects'
import { fetchTasks, type Task } from '../lib/tasks'
import type { Project as CardProject } from '../data/sampleData'

const cardColors = ['bg-indigo-500', 'bg-amber-400', 'bg-emerald-500', 'bg-sky-500', 'bg-rose-500']
const statusLabels = { todo: 'To Do', in_progress: 'In Progress', done: 'Done' }

function getTimeGreeting(hour: number) {
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function getFriendlyDisplayName(email: string | undefined) {
  const localPart = email?.split('@')[0]?.trim()
  if (!localPart) return ''
  return localPart.replace(/[._+-]+/g, ' ').split(/\s+/).filter(Boolean).map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
}

function toDateOnly(date: string) { return new Date(`${date}T00:00:00`) }

function toCardProject(project: DatabaseProject, projectTasks: Task[], index: number): CardProject {
  const initials = project.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase() || 'P'
  const completedCount = projectTasks.filter(task => task.status === 'done').length
  const progress = projectTasks.length ? Math.round(completedCount / projectTasks.length * 100) : 0
  return { id: project.id, name: project.name, description: project.description ?? 'No description provided.', color: cardColors[index % cardColors.length], progress, taskCount: projectTasks.length, dueDate: `Created ${new Date(project.created_at).toLocaleDateString()}`, initials }
}

export function DashboardPage({ onOpenProject, onViewProjects }: { onOpenProject: (projectId: string) => void; onViewProjects: () => void }) {
  const { user } = useAuth()
  const [projects, setProjects] = useState<DatabaseProject[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDashboard = useCallback(async () => {
    if (!user) return
    setIsLoading(true)
    setError('')
    try {
      const [userProjects, userTasks] = await Promise.all([fetchProjects(user.id), fetchTasks(user.id)])
      setProjects(userProjects)
      setTasks(userTasks)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load your dashboard.')
    } finally { setIsLoading(false) }
  }, [user])

  useEffect(() => { void loadDashboard() }, [loadDashboard])

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const completedTasks = tasks.filter(task => task.status === 'done').length
  const pendingTasks = tasks.filter(task => task.status === 'todo' || task.status === 'in_progress').length
  const upcomingTasks = tasks.filter(task => task.due_date && toDateOnly(task.due_date) >= today).sort((a, b) => toDateOnly(a.due_date!).getTime() - toDateOnly(b.due_date!).getTime()).slice(0, 5)
  const recentTasks = [...tasks].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 5)
  const displayName = typeof user?.user_metadata?.display_name === 'string' ? user.user_metadata.display_name.trim() : ''
  const greetingName = displayName || getFriendlyDisplayName(user?.email)
  const greeting = `${getTimeGreeting(new Date().getHours())}${greetingName ? `, ${greetingName}` : ''}`

  if (isLoading) return <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">Loading your dashboard...</div>

  return <div className="space-y-8"><div><p className="text-sm text-slate-500">{greeting} 👋</p><h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Here&apos;s your project overview.</h2></div>{error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Total projects" value={String(projects.length)} detail="Your active workspace" icon={FolderKanban} tone="bg-indigo-50 text-indigo-600" /><StatCard label="Total tasks" value={String(tasks.length)} detail="Across your projects" icon={ClipboardList} tone="bg-blue-50 text-blue-600" /><StatCard label="Completed tasks" value={String(completedTasks)} detail={`${tasks.length ? Math.round(completedTasks / tasks.length * 100) : 0}% completion rate`} icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600" /><StatCard label="Pending tasks" value={String(pendingTasks)} detail="To do or in progress" icon={ListTodo} tone="bg-amber-50 text-amber-600" /></div><section><div className="mb-4 flex items-center justify-between"><div><h2 className="text-lg font-semibold text-slate-900">Your projects</h2><p className="mt-1 text-sm text-slate-500">Progress calculated from completed tasks.</p></div><button onClick={onViewProjects} className="flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700">View all <ArrowRight size={15} /></button></div>{projects.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center text-sm text-slate-500">No projects yet. Create one from the Projects page.</div> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{projects.slice(0, 3).map((project, index) => <ProjectCard key={project.id} project={toCardProject(project, tasks.filter(task => task.project_id === project.id), index)} onOpen={() => onOpenProject(project.id)} />)}</div>}</section><div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]"><section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div><h2 className="font-semibold text-slate-900">Upcoming deadlines</h2><p className="mt-1 text-sm text-slate-500">Future tasks ordered by due date.</p></div><MoreHorizontal size={18} className="text-slate-400" /></div>{upcomingTasks.length === 0 ? <p className="mt-5 text-sm text-slate-500">No upcoming deadlines.</p> : <div className="mt-5 divide-y divide-slate-100">{upcomingTasks.map(task => <div key={task.id} className="flex items-center gap-3 py-3 first:pt-0"><span className="h-2 w-2 rounded-full bg-amber-400" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-800">{task.title}</p><p className="mt-0.5 text-xs text-slate-400">{projects.find(project => project.id === task.project_id)?.name ?? 'Project'}</p></div><span className="text-xs text-slate-500">{toDateOnly(task.due_date!).toLocaleDateString()}</span></div>)}</div>}</section><div className="space-y-5"><section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div><h2 className="font-semibold text-slate-900">Recent tasks</h2><p className="mt-1 text-sm text-slate-500">Your latest task activity.</p></div>{recentTasks.length === 0 ? <p className="mt-5 text-sm text-slate-500">No tasks yet.</p> : <div className="mt-5 divide-y divide-slate-100">{recentTasks.map(task => <div key={task.id} className="flex items-center gap-3 py-3 first:pt-0"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-800">{task.title}</p><p className="mt-0.5 text-xs text-slate-400">{projects.find(project => project.id === task.project_id)?.name ?? 'Project'}</p></div><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-500">{statusLabels[task.status]}</span></div>)}</div>}</section><section className="rounded-xl border border-slate-200 bg-indigo-600 p-6 text-white shadow-sm"><p className="text-sm font-medium text-indigo-100">Overall progress</p><h2 className="mt-3 text-2xl font-semibold">Keep tasks moving.</h2><p className="mt-2 text-sm leading-6 text-indigo-100">{tasks.length ? `${completedTasks} of ${tasks.length} tasks are complete.` : 'Create a task to start tracking progress.'}</p><div className="mt-6 h-2 rounded-full bg-indigo-500"><div className="h-full rounded-full bg-white" style={{ width: `${tasks.length ? Math.round(completedTasks / tasks.length * 100) : 0}%` }} /></div><p className="mt-2 text-xs text-indigo-100">{tasks.length ? Math.round(completedTasks / tasks.length * 100) : 0}% complete</p></section></div></div></div>
}
