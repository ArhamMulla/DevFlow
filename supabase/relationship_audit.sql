-- Read-only audit for the projects/tasks relationship.
-- Review the results before applying any repair or cleanup SQL.

-- Confirm the project_id foreign keys and their delete behavior.
select
  tc.constraint_name,
  tc.table_name,
  kcu.column_name,
  ccu.table_name as referenced_table,
  ccu.column_name as referenced_column,
  rc.delete_rule
from information_schema.table_constraints tc
join information_schema.key_column_usage kcu
  on tc.constraint_name = kcu.constraint_name
  and tc.constraint_schema = kcu.constraint_schema
join information_schema.constraint_column_usage ccu
  on ccu.constraint_name = tc.constraint_name
  and ccu.constraint_schema = tc.constraint_schema
left join information_schema.referential_constraints rc
  on rc.constraint_name = tc.constraint_name
  and rc.constraint_schema = tc.constraint_schema
where tc.constraint_schema = 'public'
  and tc.table_name = 'tasks'
  and tc.constraint_type = 'FOREIGN KEY';

-- Find tasks whose project is missing or owned by a different user.
select
  t.id as task_id,
  t.user_id as task_user_id,
  t.project_id,
  p.user_id as project_user_id
from public.tasks t
left join public.projects p on p.id = t.project_id
where p.id is null
   or p.user_id is distinct from t.user_id;

-- Count potentially orphaned or cross-owned tasks without deleting anything.
select count(*) as invalid_task_count
from public.tasks t
left join public.projects p on p.id = t.project_id
where p.id is null
   or p.user_id is distinct from t.user_id;

-- Check whether the composite ownership key exists on projects.
select
  con.conname as constraint_name,
  pg_get_constraintdef(con.oid) as definition
from pg_constraint con
join pg_class rel on rel.oid = con.conrelid
join pg_namespace nsp on nsp.oid = rel.relnamespace
where nsp.nspname = 'public'
  and rel.relname = 'projects'
  and con.contype in ('p', 'u');
