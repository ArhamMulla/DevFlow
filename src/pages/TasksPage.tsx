import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { TaskCard } from '../components/TaskCard'
import { useAuth } from '../context/AuthContext'
import { fetchProjects, type Project } from '../lib/projects'
import { fetchTasks, type Task } from '../lib/tasks'

export function TasksPage({ onOpenProject }: { onOpenProject: (projectId: string, focusBoard?: boolean) => void }) {
  const { user } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return
    void Promise.all([fetchProjects(user.id), fetchTasks(user.id)]).then(([userProjects, userTasks]) => {
      setProjects(userProjects)
      setTasks(userTasks)
    }).catch(loadError => setError(loadError instanceof Error ? loadError.message : 'Unable to load your tasks.')).finally(() => setIsLoading(false))
  }, [user])

  if (isLoading) return <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">Loading tasks...</div>
  if (error) return <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-12 text-center text-sm text-rose-700">{error}</div>

  return <div className="space-y-7"><div><p className="text-sm text-slate-500">Workspace / My tasks</p><h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">My tasks</h2><p className="mt-1 text-sm text-slate-500">Tasks grouped by their associated project.</p></div>{tasks.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center text-sm text-slate-500">No tasks yet. Open a project to create one.</div> : <div className="space-y-6">{projects.map(project => { const projectTasks = tasks.filter(task => task.project_id === project.id); if (projectTasks.length === 0) return null; return <section key={project.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4 flex items-center justify-between gap-3"><div><h3 className="font-semibold text-slate-900">{project.name}</h3><p className="mt-1 text-sm text-slate-500">{projectTasks.length} task{projectTasks.length === 1 ? '' : 's'}</p></div><button onClick={() => onOpenProject(project.id, true)} className="flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700">Open board <ArrowRight size={15} /></button></div><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{projectTasks.map(task => <TaskCard key={task.id} task={task} />)}</div></section>})}</div>}</div>
}
