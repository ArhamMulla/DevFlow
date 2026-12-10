import type { Database } from './supabase'
import { supabase } from './supabase'

export type Project = Database['public']['Tables']['projects']['Row']
type ProjectInput = Pick<Database['public']['Tables']['projects']['Insert'], 'name' | 'description' | 'github_repo_url'>
type ProjectUpdate = Pick<Database['public']['Tables']['projects']['Update'], 'name' | 'description' | 'github_repo_url'>

const projectColumns = 'id,user_id,name,description,github_repo_url,created_at'

export async function fetchProjects(userId: string) {
  const { data, error } = await supabase
    .from('projects')
    .select(projectColumns)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as Project[]
}

export async function createProject(userId: string, input: ProjectInput) {
  const { data, error } = await supabase
    .from('projects')
    .insert({ ...input, user_id: userId })
    .select(projectColumns)
    .single()

  if (error) throw error
  return data as Project
}

export async function updateProject(userId: string, projectId: string, input: ProjectUpdate) {
  const { data, error } = await supabase
    .from('projects')
    .update(input)
    .eq('id', projectId)
    .eq('user_id', userId)
    .select(projectColumns)
    .single()

  if (error) throw error
  return data as Project
}

export async function deleteProject(userId: string, projectId: string) {
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', projectId)
    .eq('user_id', userId)

  if (error) throw error
}
