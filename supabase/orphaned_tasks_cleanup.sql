-- REVIEW ONLY: do not run until relationship_audit.sql has been reviewed.
-- This deletes only tasks that have no project or whose project belongs to a
-- different user. It does not delete valid tasks.

begin;

select
  t.id as task_id,
  t.user_id as task_user_id,
  t.project_id,
  p.user_id as project_user_id
from public.tasks t
left join public.projects p on p.id = t.project_id
where p.id is null
   or p.user_id is distinct from t.user_id;

-- Uncomment only after reviewing the SELECT results above.
-- delete from public.tasks t
-- where not exists (
--   select 1
--   from public.projects p
--   where p.id = t.project_id
--     and p.user_id = t.user_id
-- );

rollback;
