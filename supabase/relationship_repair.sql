-- REVIEW ONLY: do not run automatically.
-- Run relationship_audit.sql and orphaned_tasks_cleanup.sql first.
-- The statements below enforce project ownership and cascading deletes.

-- A composite foreign key needs a matching unique constraint on the parent table.
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'projects_id_user_id_key'
      and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint projects_id_user_id_key unique (id, user_id);
  end if;
end $$;

-- Replace these names with the actual constraint names reported by the audit
-- if the existing database uses different names.
alter table public.tasks
  drop constraint if exists tasks_project_id_fkey;

alter table public.tasks
  drop constraint if exists tasks_project_user_id_fkey;

alter table public.tasks
  alter column project_id set not null;

alter table public.tasks
  add constraint tasks_project_user_id_fkey
  foreign key (project_id, user_id)
  references public.projects (id, user_id)
  on delete cascade;

-- Validate the new relationship after any reviewed cleanup has completed.
alter table public.tasks
  validate constraint tasks_project_user_id_fkey;
