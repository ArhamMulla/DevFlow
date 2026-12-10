# AGENTS.md — DevFlow

## Project overview
DevFlow is a personal project and task management application for developers.

The goal is to deliver a polished, responsive, functional MVP within a short development window.

## Technology stack
- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui where useful
- Lucide icons
- Supabase PostgreSQL
- Supabase Auth
- Vercel deployment
- Vitest for focused tests

Use npm unless the existing repository already uses another package manager.

## Core features
1. Email/password signup, login and logout.
2. Dashboard with project and task statistics.
3. Project create, read, update and delete.
4. Task create, read, update and delete.
5. Kanban board with To Do, In Progress and Done columns.
6. Task priorities: Low, Medium and High.
7. Optional task due dates.
8. User-specific persistent data stored in Supabase.

## Database
The Supabase schema is maintained in `supabase/schema.sql`.

Tables:
- `projects`
- `tasks`

Use UUID identifiers and the existing column names and status values from the SQL schema.

Task status values:
- `todo`
- `in_progress`
- `done`

Priority values:
- `low`
- `medium`
- `high`

Both tables use `user_id` ownership and Row Level Security.

## Security rules
- Never expose a Supabase service-role key in frontend code.
- Use only the Supabase publishable/anon key in the browser.
- Never disable Row Level Security to make a feature work.
- Never trust client-side ownership checks alone.
- Do not commit `.env` files or secrets.
- Keep `.env.example` limited to placeholder values.

## UI guidelines
- Light theme.
- Clean professional SaaS appearance.
- White or light-neutral backgrounds.
- Restrained indigo or blue accent color.
- Consistent spacing and typography.
- Responsive sidebar and content layout.
- Clear loading, empty, success and error states.
- Accessible form labels and keyboard-friendly controls.

## Development rules
- Inspect existing files before editing.
- Reuse working code and existing dependencies.
- Do not rewrite unrelated files.
- Avoid unnecessary packages and abstractions.
- Prefer simple, readable TypeScript.
- Keep components reasonably small.
- Validate form inputs.
- Handle Supabase errors visibly.
- Do not add features outside the agreed MVP without approval.
- Do not add drag-and-drop complexity; simple task status controls are sufficient.

## Testing
Prioritize testing:
- Authentication flow.
- Project CRUD.
- Task CRUD.
- Task status and priority updates.
- User data isolation.
- Dashboard calculations.

Run the available build and test commands before declaring a task complete.

## Deployment
- Frontend deployment target: Vercel.
- Database and authentication: Supabase.
- Configure production environment variables in Vercel.
- Never include credentials in source control.

## Codex working protocol
1. Inspect before changing files.
2. State the intended files and changes.
3. Implement only the requested task.
4. Run relevant checks.
5. Summarize files changed, checks run and remaining issues.
6. Do not commit or push unless explicitly requested.