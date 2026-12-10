import { Menu } from 'lucide-react'
import { Header } from './Header'
import { Sidebar } from './Sidebar'
import type { Project } from '../lib/projects'
import type { Task } from '../lib/tasks'

type AppShellProps = { active: string; title: string; userEmail?: string; projects: Project[]; tasks: Task[]; children: React.ReactNode; onNavigate: (view: string, projectId?: string, taskId?: string) => void; onCreate: () => void; onLogout: () => Promise<void>; sidebarOpen: boolean; onToggleSidebar: () => void }

export function AppShell({ active, title, userEmail, projects, tasks, children, onNavigate, onCreate, onLogout, sidebarOpen, onToggleSidebar }: AppShellProps) {
  return <div className="flex min-h-screen w-full overflow-x-hidden bg-slate-50 text-slate-900">
    <Sidebar active={active} onNavigate={onNavigate} userEmail={userEmail} onLogout={onLogout} open={sidebarOpen} onClose={onToggleSidebar} />
    <div className="flex min-w-0 w-full flex-1 flex-col lg:pl-64">
      <div className="lg:hidden"><button onClick={onToggleSidebar} className="fixed left-4 top-4 z-10 rounded-lg bg-white p-2 shadow-sm" aria-label="Open menu"><Menu size={18} /></button></div>
      <Header title={title} projects={projects} tasks={tasks} onNavigate={onNavigate} onCreate={onCreate} />
      <main className="w-full min-w-0 flex-1 p-5 lg:p-8">{children}</main>
    </div>
  </div>
}
