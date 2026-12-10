import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, CalendarDays, MoreHorizontal, Plus, Users } from 'lucide-react'
import { KanbanColumn } from '../components/KanbanColumn'
import { GitHubRepositorySection } from '../components/GitHubRepositorySection'
import { TaskFormModal } from '../components/TaskFormModal'
import { useAuth } from '../context/AuthContext'
import { fetchProjects, type Project } from '../lib/projects'
import { createTask, deleteTask, fetchTasks, updateTask, updateTaskStatus, type Task, type TaskInput, type TaskStatus } from '../lib/tasks'

export function ProjectDetailsPage({ projectId, targetTaskId, focusBoard, onBack }: { projectId: string | null; targetTaskId: string | null; focusBoard: boolean; onBack: () => void }) {
  const { user } = useAuth()
  const [project, setProject] = useState<Project | null>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [taskFormOpen, setTaskFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>('todo')
  const [taskError, setTaskError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null)
  const [highlightedTaskId, setHighlightedTaskId] = useState<string | null>(null)
  const [taskNavigationNotice, setTaskNavigationNotice] = useState('')
  const loadRequest = useRef(0)

  const loadData = useCallback(async () => {
    const requestId = ++loadRequest.current
    if (!user || !projectId) {
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    setError('')
    try {
      const userProjects = await fetchProjects(user.id)
      if (requestId !== loadRequest.current) return
      const selectedProject = userProjects.find(item => String(item.id) === String(projectId)) ?? null
      if (!selectedProject) throw new Error('This project is not available for the current user.')
      setProjects(userProjects)
      setProject(selectedProject)
      const projectTasks = await fetchTasks(user.id, String(selectedProject.id))
      if (requestId !== loadRequest.current) return
      setTasks(projectTasks)
    } catch (loadError) {
      if (requestId !== loadRequest.current) return
      setError(loadError instanceof Error ? loadError.message : 'Unable to load this project.')
    } finally {
      if (requestId === loadRequest.current) setIsLoading(false)
    }
  }, [projectId, user])

  useEffect(() => { void loadData() }, [loadData])

  useEffect(() => {
    if (isLoading || !targetTaskId) {
      setHighlightedTaskId(null)
      setTaskNavigationNotice('')
      return
    }

    const targetTask = tasks.find(task => task.id === targetTaskId)
    if (!targetTask) {
      setHighlightedTaskId(null)
      setTaskNavigationNotice('That task is no longer available in this project.')
      return
    }

    setTaskNavigationNotice('')
    setHighlightedTaskId(targetTaskId)
    const frameId = window.requestAnimationFrame(() => {
      document.querySelector<HTMLElement>(`[data-task-id="${targetTaskId}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
    const timeoutId = window.setTimeout(() => setHighlightedTaskId(null), 2500)
    return () => {
      window.cancelAnimationFrame(frameId)
      window.clearTimeout(timeoutId)
    }
  }, [isLoading, targetTaskId, tasks])

  useEffect(() => {
    if (isLoading || !focusBoard) return
    const boardElement = document.querySelector<HTMLElement>('.flex.gap-5.overflow-x-auto.pb-3')
    if (!boardElement) return
    const highlightClasses = ['rounded-xl', 'bg-indigo-50/60', 'p-3', 'ring-2', 'ring-indigo-300', 'ring-offset-4', 'transition-all', 'duration-300']
    boardElement.classList.add(...highlightClasses)
    const frameId = window.requestAnimationFrame(() => {
      boardElement.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
    const timeoutId = window.setTimeout(() => boardElement.classList.remove(...highlightClasses), 2500)
    return () => {
      window.cancelAnimationFrame(frameId)
      window.clearTimeout(timeoutId)
      boardElement.classList.remove(...highlightClasses)
    }
  }, [focusBoard, isLoading, projectId, tasks])

  const openCreateTask = (status: TaskStatus = 'todo') => {
    setEditingTask(null)
    setDefaultStatus(status)
    setTaskError('')
    setTaskFormOpen(true)
  }

  const openEditTask = (task: Task) => {
    setEditingTask(task)
    setDefaultStatus(task.status)
    setTaskError('')
    setTaskFormOpen(true)
  }

  const handleTaskSubmit = async (input: TaskInput) => {
    if (!user) return
    setIsSubmitting(true)
    setTaskError('')
    try {
      if (editingTask) await updateTask(user.id, editingTask.id, input)
      else await createTask(user.id, input)
      setTaskFormOpen(false)
      await loadData()
    } catch (saveError) {
      setTaskError(saveError instanceof Error ? saveError.message : 'Unable to save this task.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteTask = async (task: Task) => {
    if (!user || !window.confirm(`Delete “${task.title}”? This cannot be undone.`)) return
    setDeletingTaskId(task.id)
    setError('')
    try {
      await deleteTask(user.id, task.id)
      await loadData()
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete this task.')
    } finally {
      setDeletingTaskId(null)
    }
  }

  const handleStatusChange = async (task: Task, status: TaskStatus) => {
    if (!user || status === task.status) return
    setError('')
    try {
      await updateTaskStatus(user.id, task.id, status)
      await loadData()
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : 'Unable to update task status.')
    }
  }

  if (isLoading) return <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">Loading project and tasks...</div>
  if (error || !project) return <div className="space-y-5"><button onClick={onBack} className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600"><ArrowLeft size={16} /> Back to projects</button><div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-12 text-center text-sm text-rose-700">{error || 'Project not found.'}</div></div>

  return <div className="space-y-7"><button onClick={onBack} className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600"><ArrowLeft size={16} /> Back to projects</button><div className="flex flex-wrap items-end justify-between gap-4"><div><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-500 text-sm font-bold text-white">{project.name.slice(0, 2).toUpperCase()}</span><div><p className="text-sm text-slate-500">Project / {project.name}</p><h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">{project.name}</h2></div></div><p className="mt-4 max-w-2xl text-sm leading-6 text-slate-500">{project.description || 'No description provided.'}</p></div><button onClick={() => openCreateTask()} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"><Plus size={17} /> New task</button></div><div className="flex flex-wrap items-center gap-4 border-y border-slate-200 py-4 text-sm text-slate-500"><span className="flex items-center gap-2"><CalendarDays size={16} /> Created {new Date(project.created_at).toLocaleDateString()}</span><span className="flex items-center gap-2"><Users size={16} /> {tasks.length} tasks</span><button aria-label="Project options" className="ml-auto rounded-lg border border-slate-200 bg-white p-2.5 text-slate-500 hover:bg-slate-50"><MoreHorizontal size={18} /></button></div>{error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}{taskNavigationNotice && <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">{taskNavigationNotice}</div>}<GitHubRepositorySection repoUrl={project.github_repo_url} /><div className="flex gap-5 overflow-x-auto pb-3">{(['todo', 'in_progress', 'done'] as const).map(status => <KanbanColumn key={status} status={status} tasks={tasks.filter(task => task.status === status)} onAdd={() => openCreateTask(status)} onEdit={openEditTask} onDelete={task => void handleDeleteTask(task)} onStatusChange={(task, nextStatus) => void handleStatusChange(task, nextStatus)} deletingTaskId={deletingTaskId} highlightedTaskId={highlightedTaskId} />)}</div>{tasks.length === 0 && <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center"><p className="text-sm text-slate-500">No tasks in this project yet.</p><button onClick={() => openCreateTask()} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"><Plus size={16} /> Create task</button></div>}{taskFormOpen && <TaskFormModal task={editingTask} projects={projects.map(item => ({ id: item.id, name: item.name }))} defaultStatus={defaultStatus} isSubmitting={isSubmitting} error={taskError} onSubmit={input => void handleTaskSubmit(input)} onClose={() => { if (!isSubmitting) setTaskFormOpen(false) }} />}</div>
}
