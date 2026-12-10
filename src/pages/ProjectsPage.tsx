import { useCallback, useEffect, useRef, useState } from 'react'
import { Filter, Plus, SlidersHorizontal, X } from 'lucide-react'
import { ProjectCard } from '../components/ProjectCard'
import { useAuth } from '../context/AuthContext'
import { createProject, deleteProject, fetchProjects, updateProject, type Project as DatabaseProject } from '../lib/projects'
import { fetchTasks } from '../lib/tasks'
import { normalizeGitHubRepoUrl } from '../lib/github'
import type { Project as CardProject } from '../data/sampleData'

const cardColors = ['bg-indigo-500', 'bg-amber-400', 'bg-emerald-500', 'bg-sky-500', 'bg-rose-500']
const RECENT_PROJECT_DAYS = 30

type ProjectFilter = 'all' | 'with_tasks' | 'without_tasks' | 'recently_created'

const projectFilterOptions: { value: ProjectFilter; label: string }[] = [
  { value: 'all', label: 'All Projects' },
  { value: 'with_tasks', label: 'Projects with tasks' },
  { value: 'without_tasks', label: 'Projects without tasks' },
  { value: 'recently_created', label: 'Recently Created' },
]

function isRecentlyCreated(createdAt: string) {
  const createdTime = new Date(createdAt).getTime()
  const recentCutoff = Date.now() - RECENT_PROJECT_DAYS * 24 * 60 * 60 * 1000
  return Number.isFinite(createdTime) && createdTime >= recentCutoff
}

function toCardProject(project: DatabaseProject, taskCount: number, index: number): CardProject {
  const initials = project.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase() || 'P'
  return { id: project.id, name: project.name, description: project.description ?? 'No description provided.', color: cardColors[index % cardColors.length], progress: 0, taskCount, dueDate: `Created ${new Date(project.created_at).toLocaleDateString()}`, initials }
}

function ProjectForm({ name, description, githubRepoUrl, isEditing, isSubmitting, error, onNameChange, onDescriptionChange, onGithubRepoUrlChange, onSubmit, onClose }: { name: string; description: string; githubRepoUrl: string; isEditing: boolean; isSubmitting: boolean; error: string; onNameChange: (value: string) => void; onDescriptionChange: (value: string) => void; onGithubRepoUrlChange: (value: string) => void; onSubmit: (event: React.FormEvent<HTMLFormElement>) => void; onClose: () => void }) {
  return <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/30"><div className="flex min-h-full items-center justify-center p-4 sm:p-6"><div className="my-auto max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl"><div className="flex items-start justify-between"><div><h3 className="text-lg font-semibold text-slate-950">{isEditing ? 'Edit project' : 'Create a project'}</h3><p className="mt-1 text-sm text-slate-500">{isEditing ? 'Update the details for this project.' : 'Add a project to start organizing your work.'}</p></div><button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Close project form"><X size={18} /></button></div>{error && <p role="alert" className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}<form onSubmit={onSubmit} className="mt-6 space-y-4"><label className="block text-sm font-medium text-slate-700">Project name<input value={name} onChange={event => onNameChange(event.target.value)} required autoFocus placeholder="e.g. Website redesign" className="mt-2 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none ring-indigo-500 focus:ring-2" /></label><label className="block text-sm font-medium text-slate-700">Description<textarea value={description} onChange={event => onDescriptionChange(event.target.value)} required rows={4} placeholder="What is this project about?" className="mt-2 w-full resize-none rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none ring-indigo-500 focus:ring-2" /></label><label className="block text-sm font-medium text-slate-700">GitHub repository URL<span className="ml-1 font-normal text-slate-400">(optional)</span><input value={githubRepoUrl} onChange={event => onGithubRepoUrlChange(event.target.value)} type="url" placeholder="https://github.com/owner/repository" className="mt-2 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none ring-indigo-500 focus:ring-2" /></label><div className="flex justify-end gap-3 pt-2"><button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button><button disabled={isSubmitting} className="rounded-lg bg-indigo-600 px-3.5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? 'Saving...' : isEditing ? 'Save changes' : 'Create project'}</button></div></form></div></div></div>
}

export function ProjectsPage({ onOpenProject, onCreate }: { onOpenProject: (projectId: string) => void; onCreate: () => void }) {
  const { user } = useAuth()
  const [projects, setProjects] = useState<DatabaseProject[]>([])
  const [taskCounts, setTaskCounts] = useState<Record<string, number>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<DatabaseProject | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [githubRepoUrl, setGithubRepoUrl] = useState('')
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [activeFilter, setActiveFilter] = useState<ProjectFilter>('all')
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const filterMenuRef = useRef<HTMLDivElement>(null)

  const loadProjects = useCallback(async () => {
    if (!user) return
    setIsLoading(true)
    setError('')
    try {
      const [userProjects, userTasks] = await Promise.all([fetchProjects(user.id), fetchTasks(user.id)])
      const counts = userTasks.reduce<Record<string, number>>((result, task) => {
        const projectId = String(task.project_id)
        result[projectId] = (result[projectId] ?? 0) + 1
        return result
      }, {})
      setProjects(userProjects)
      setTaskCounts(counts)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load projects. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [user])

  useEffect(() => { void loadProjects() }, [loadProjects])

  useEffect(() => {
    if (!isFilterOpen) return
    const handlePointerDown = (event: PointerEvent) => {
      if (!filterMenuRef.current?.contains(event.target as Node)) setIsFilterOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsFilterOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isFilterOpen])

  const openCreateForm = () => {
    onCreate()
    setEditingProject(null)
    setName('')
    setDescription('')
    setGithubRepoUrl('')
    setFormError('')
    setIsFormOpen(true)
  }

  const openEditForm = (project: DatabaseProject) => {
    setEditingProject(project)
    setName(project.name)
    setDescription(project.description ?? '')
    setGithubRepoUrl(project.github_repo_url ?? '')
    setFormError('')
    setIsFormOpen(true)
  }

  const closeForm = () => { if (!isSubmitting) setIsFormOpen(false) }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmedName = name.trim()
    const trimmedDescription = description.trim()
    let normalizedGithubRepoUrl: string | null
    if (!trimmedName || !trimmedDescription) {
      setFormError('Project name and description are required.')
      return
    }
    try {
      normalizedGithubRepoUrl = normalizeGitHubRepoUrl(githubRepoUrl)
    } catch (validationError) {
      setFormError(validationError instanceof Error ? validationError.message : 'Enter a valid public GitHub repository URL.')
      return
    }
    if (!user) return
    setIsSubmitting(true)
    setFormError('')
    try {
      if (editingProject) await updateProject(user.id, editingProject.id, { name: trimmedName, description: trimmedDescription, github_repo_url: normalizedGithubRepoUrl })
      else await createProject(user.id, { name: trimmedName, description: trimmedDescription, github_repo_url: normalizedGithubRepoUrl })
      setIsFormOpen(false)
      await loadProjects()
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : 'Unable to save this project. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (project: DatabaseProject) => {
    if (!user || !window.confirm(`Delete “${project.name}”? This cannot be undone.`)) return
    setDeletingId(project.id)
    setError('')
    try {
      await deleteProject(user.id, project.id)
      await loadProjects()
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete this project. Please try again.')
    } finally {
      setDeletingId(null)
    }
  }

  const selectFilter = (filter: ProjectFilter) => {
    setActiveFilter(filter)
    setIsFilterOpen(false)
  }

  const visibleProjects = projects.filter(project => {
    const taskCount = taskCounts[String(project.id)] ?? 0
    if (activeFilter === 'with_tasks') return taskCount > 0
    if (activeFilter === 'without_tasks') return taskCount === 0
    if (activeFilter === 'recently_created') return isRecentlyCreated(project.created_at)
    return true
  })

  const activeFilterLabel = projectFilterOptions.find(option => option.value === activeFilter)?.label ?? 'All Projects'

  return <div className="space-y-7"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-slate-500">Workspace / Projects</p><h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Projects</h2><p className="mt-1 text-sm text-slate-500">Manage and track progress across your active work.</p></div><button onClick={openCreateForm} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"><Plus size={17} /> New project</button></div><div className="flex flex-wrap gap-2"><button onClick={() => selectFilter('all')} aria-pressed={activeFilter === 'all'} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${activeFilter === 'all' ? 'border-indigo-200 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700'}`}><SlidersHorizontal size={15} /> All Projects</button><div className="relative" ref={filterMenuRef}><button onClick={() => setIsFilterOpen(open => !open)} aria-expanded={isFilterOpen} aria-haspopup="menu" className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${activeFilter !== 'all' ? 'border-indigo-200 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700'}`}><Filter size={15} /> Filter{activeFilter !== 'all' && <span className="max-w-40 truncate">· {activeFilterLabel}</span>}</button>{isFilterOpen && <div role="menu" aria-label="Project filters" className="absolute left-0 top-full z-20 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"><p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Filter projects</p>{projectFilterOptions.map(option => <button key={option.value} role="menuitemradio" aria-checked={activeFilter === option.value} onClick={() => selectFilter(option.value)} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${activeFilter === option.value ? 'bg-indigo-50 font-medium text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}>{option.label}{activeFilter === option.value && <span aria-hidden="true">✓</span>}</button>)}</div>}</div></div>{error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}{isLoading ? <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">Loading projects...</div> : projects.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"><h3 className="font-semibold text-slate-900">No projects yet</h3><p className="mt-1 text-sm text-slate-500">Create your first project to get started.</p><button onClick={openCreateForm} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"><Plus size={17} /> Create project</button></div> : visibleProjects.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"><h3 className="font-semibold text-slate-900">No matching projects</h3><p className="mt-1 text-sm text-slate-500">No projects match “{activeFilterLabel}”.</p><button onClick={() => selectFilter('all')} className="mt-5 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">Show all projects</button></div> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visibleProjects.map(project => <div key={project.id} className={deletingId === project.id ? 'opacity-50' : ''}><ProjectCard project={toCardProject(project, taskCounts[String(project.id)] ?? 0, projects.indexOf(project))} onOpen={() => onOpenProject(project.id)} onEdit={() => openEditForm(project)} onDelete={() => void handleDelete(project)} /></div>)}</div>}{isFormOpen && <ProjectForm name={name} description={description} githubRepoUrl={githubRepoUrl} isEditing={Boolean(editingProject)} isSubmitting={isSubmitting} error={formError} onNameChange={setName} onDescriptionChange={setDescription} onGithubRepoUrlChange={setGithubRepoUrl} onSubmit={handleSubmit} onClose={closeForm} />}</div>
}
