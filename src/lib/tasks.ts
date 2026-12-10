import type { Database } from './supabase'
import { supabase } from './supabase'

export type Task = Database['public']['Tables']['tasks']['Row']
export type TaskStatus = Task['status']
export type TaskPriority = Task['priority']
export type TaskInput = Pick<Database['public']['Tables']['tasks']['Insert'], 'title' | 'description' | 'project_id' | 'status' | 'priority' | 'due_date'>
export type TaskUpdate = Pick<Database['public']['Tables']['tasks']['Update'], 'title' | 'description' | 'project_id' | 'status' | 'priority' | 'due_date'>

const taskColumns = 'id,user_id,project_id,title,description,status,priority,due_date,created_at'

export async function fetchTasks(userId: string, projectId?: string) {
  const normalizedProjectId = projectId ? String(projectId) : undefined
  const { data: ownedProjects, error: projectsError } = await supabase.from('projects').select('id').eq('user_id', userId)
  if (projectsError) throw projectsError

  const ownedProjectIds = ownedProjects.map(project => String(project.id))
  if (normalizedProjectId && !ownedProjectIds.includes(normalizedProjectId)) return []
  if (!normalizedProjectId && ownedProjectIds.length === 0) return []

  let query = supabase.from('tasks').select(taskColumns).eq('user_id', userId).in('project_id', normalizedProjectId ? [normalizedProjectId] : ownedProjectIds).order('created_at', { ascending: false })
  const { data, error } = await query
  if (error) throw error
  const tasks = data as Task[]
  return normalizedProjectId ? tasks.filter(task => String(task.project_id) === normalizedProjectId) : tasks
}

export async function createTask(userId: string, input: TaskInput) {
  const { data: project, error: projectError } = await supabase
    .from('projects')
    .select('id')
    .eq('id', input.project_id)
    .eq('user_id', userId)
    .maybeSingle()

  if (projectError) throw projectError
  if (!project) throw new Error('The selected project is not available for this user.')

  const { data, error } = await supabase.from('tasks').insert({ ...input, user_id: userId }).select(taskColumns).single()
  if (error) throw error
  return data as Task
}

export async function updateTask(userId: string, taskId: string, input: TaskUpdate) {
  if (input.project_id) {
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('id')
      .eq('id', input.project_id)
      .eq('user_id', userId)
      .maybeSingle()
    if (projectError) throw projectError
    if (!project) throw new Error('The selected project is not available for this user.')
  }

  const { data, error } = await supabase
    .from('tasks')
    .update(input)
    .eq('id', taskId)
    .eq('user_id', userId)
    .select(taskColumns)
    .single()
  if (error) throw error
  return data as Task
}

export async function deleteTask(userId: string, taskId: string) {
  const { error } = await supabase.from('tasks').delete().eq('id', taskId).eq('user_id', userId)
  if (error) throw error
}

export async function updateTaskStatus(userId: string, taskId: string, status: TaskStatus) {
  return updateTask(userId, taskId, { status })
}
