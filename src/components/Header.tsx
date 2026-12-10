import { Search, Plus, FolderKanban, CheckSquare } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Project } from '../lib/projects'
import type { Task } from '../lib/tasks'

type HeaderProps = { title: string; projects: Project[]; tasks: Task[]; onNavigate: (view: string, projectId?: string, taskId?: string) => void; onCreate: () => void }

export function Header({ title, projects, tasks, onNavigate, onCreate }: HeaderProps) {
  const [query, setQuery] = useState('')
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const searchResults = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return []
    const projectResults = projects.filter(project => project.name.toLowerCase().includes(normalizedQuery)).map(project => ({ type: 'project' as const, id: project.id, title: project.name, subtitle: 'Project' }))
    const taskResults = tasks.filter(task => task.title.toLowerCase().includes(normalizedQuery)).map(task => ({ type: 'task' as const, id: task.id, projectId: task.project_id, title: task.title, subtitle: projects.find(project => project.id === task.project_id)?.name ?? 'Task' }))
    return [...projectResults, ...taskResults].slice(0, 8)
  }, [projects, query, tasks])

  const openResult = (result: (typeof searchResults)[number]) => {
    onNavigate('project-details', result.type === 'project' ? result.id : result.projectId, result.type === 'task' ? result.id : undefined)
    setQuery('')
    setIsSearchOpen(false)
  }

  return <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 lg:px-8"><div><p className="text-sm text-slate-500">Workspace / Overview</p><h1 className="mt-1 text-xl font-semibold text-slate-950">{title}</h1></div><div className="flex w-full items-center gap-3 sm:w-auto"><div className="relative order-3 w-full sm:order-none sm:w-64"><label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-400"><Search size={16} /><input value={query} onChange={event => { setQuery(event.target.value); setIsSearchOpen(true) }} onFocus={() => setIsSearchOpen(true)} aria-label="Search projects and tasks" className="w-full bg-transparent outline-none placeholder:text-slate-400" placeholder="Search projects and tasks..." /></label>{isSearchOpen && query.trim() && <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-80 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1.5 shadow-lg">{searchResults.length === 0 ? <p className="px-3 py-4 text-center text-sm text-slate-500">No projects or tasks found.</p> : searchResults.map(result => <button key={`${result.type}-${result.id}`} onClick={() => openResult(result)} className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left hover:bg-slate-50"><span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-50 text-indigo-600">{result.type === 'project' ? <FolderKanban size={15} /> : <CheckSquare size={15} />}</span><span className="min-w-0"><span className="block truncate text-sm font-medium text-slate-800">{result.title}</span><span className="block truncate text-xs text-slate-400">{result.subtitle}</span></span></button>)}</div>}</div><button onClick={onCreate} className="order-2 flex shrink-0 items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 sm:order-none"><Plus size={16} /> <span className="hidden sm:inline">New project</span></button></div></header>
}
