import { Plus } from 'lucide-react'
import type { Task, TaskStatus } from '../lib/tasks'
import { TaskCard } from './TaskCard'

const columns: Record<TaskStatus, { title: string; dot: string }> = { todo: { title: 'To Do', dot: 'bg-slate-400' }, in_progress: { title: 'In Progress', dot: 'bg-indigo-500' }, done: { title: 'Done', dot: 'bg-emerald-500' } }

type KanbanColumnProps = { status: TaskStatus; tasks: Task[]; onAdd: () => void; onEdit: (task: Task) => void; onDelete: (task: Task) => void; onStatusChange: (task: Task, status: TaskStatus) => void; deletingTaskId: string | null; highlightedTaskId?: string | null }

export function KanbanColumn({ status, tasks, onAdd, onEdit, onDelete, onStatusChange, deletingTaskId, highlightedTaskId }: KanbanColumnProps) {
  const column = columns[status]
  return <section className="min-w-[280px] flex-1"><div className="mb-3 flex items-center justify-between"><h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><span className={`h-2 w-2 rounded-full ${column.dot}`} />{column.title}<span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] text-slate-500">{tasks.length}</span></h3><button onClick={onAdd} aria-label={`Add task to ${column.title}`} className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"><Plus size={16} /></button></div><div className="min-h-[390px] space-y-3 rounded-xl bg-slate-100/80 p-2.5">{tasks.length === 0 ? <p className="px-2 py-8 text-center text-xs text-slate-400">No tasks here yet.</p> : tasks.map(task => <TaskCard key={task.id} task={task} onEdit={() => onEdit(task)} onDelete={() => onDelete(task)} onStatusChange={nextStatus => onStatusChange(task, nextStatus)} isDeleting={deletingTaskId === task.id} isHighlighted={highlightedTaskId === task.id} />)}</div></section>
}
