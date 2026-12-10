import { useEffect, useState } from 'react'
import { CalendarDays, CircleDot, Code2, ExternalLink, GitBranch, GitCommit, GitFork, Star } from 'lucide-react'
import { fetchGitHubRepository, type GitHubRepositoryData } from '../lib/github'

function formatDate(value: string) {
  return value ? new Date(value).toLocaleDateString() : 'Unknown date'
}

export function GitHubRepositorySection({ repoUrl }: { repoUrl: string | null }) {
  const [data, setData] = useState<GitHubRepositoryData | null>(null)
  const [isLoading, setIsLoading] = useState(Boolean(repoUrl))
  const [error, setError] = useState('')

  useEffect(() => {
    let isActive = true
    setData(null)
    setError('')
    setIsLoading(Boolean(repoUrl))
    if (!repoUrl) return () => { isActive = false }

    void Promise.resolve().then(() => fetchGitHubRepository(repoUrl)).then(result => {
      if (isActive) setData(result)
    }).catch(fetchError => {
      if (isActive) setError(fetchError instanceof Error ? fetchError.message : 'Unable to load GitHub repository information.')
    }).finally(() => {
      if (isActive) setIsLoading(false)
    })

    return () => { isActive = false }
  }, [repoUrl])

  return <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><GitBranch size={18} className="text-slate-700" /><h2 className="font-semibold text-slate-900">GitHub Repository</h2></div><p className="mt-1 text-sm text-slate-500">Public repository information and recent activity.</p></div>{data && <a href={data.repository.html_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700">Open on GitHub <ExternalLink size={14} /></a>}</div>{!repoUrl ? <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center"><GitBranch size={24} className="mx-auto text-slate-400" /><p className="mt-3 text-sm font-medium text-slate-700">Connect Repository</p><p className="mt-1 text-xs text-slate-500">Add a public GitHub URL from the project edit form.</p></div> : isLoading ? <div className="mt-5 space-y-3"><div className="h-5 w-48 animate-pulse rounded bg-slate-100" /><div className="h-4 w-full animate-pulse rounded bg-slate-100" /><div className="h-20 animate-pulse rounded-lg bg-slate-100" /></div> : error ? <div role="alert" className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : data && <div className="mt-5 space-y-6"><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-semibold text-slate-950">{data.repository.full_name}</h3><span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-600">{data.repository.visibility}</span></div><p className="mt-2 text-sm text-slate-500">{data.repository.description || 'No repository description provided.'}</p></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><div className="rounded-lg bg-slate-50 p-3"><p className="flex items-center gap-1.5 text-xs text-slate-500"><Star size={13} />Stars</p><p className="mt-1 font-semibold text-slate-900">{data.repository.stargazers_count.toLocaleString()}</p></div><div className="rounded-lg bg-slate-50 p-3"><p className="flex items-center gap-1.5 text-xs text-slate-500"><GitFork size={13} />Forks</p><p className="mt-1 font-semibold text-slate-900">{data.repository.forks_count.toLocaleString()}</p></div><div className="rounded-lg bg-slate-50 p-3"><p className="flex items-center gap-1.5 text-xs text-slate-500"><CircleDot size={13} />Open issues</p><p className="mt-1 font-semibold text-slate-900">{data.repository.open_issues_count.toLocaleString()}</p></div><div className="rounded-lg bg-slate-50 p-3"><p className="flex items-center gap-1.5 text-xs text-slate-500"><GitBranch size={13} />Default branch</p><p className="mt-1 truncate font-semibold text-slate-900">{data.repository.default_branch}</p></div></div><div className="flex flex-wrap gap-4 text-xs text-slate-500"><span className="flex items-center gap-1.5"><Code2 size={14} />{data.repository.language || 'Language unavailable'}</span><a href={data.repository.html_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-indigo-600 hover:text-indigo-700"><ExternalLink size={14} />{data.repository.html_url}</a></div><div><h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900"><GitCommit size={16} />Recent commits</h3>{data.commits.length === 0 ? <p className="mt-3 text-sm text-slate-500">No recent commits found.</p> : <div className="mt-3 divide-y divide-slate-100">{data.commits.map(commit => <a key={commit.sha} href={commit.html_url} target="_blank" rel="noreferrer" className="block py-3 first:pt-0 hover:bg-slate-50"><p className="truncate text-sm font-medium text-slate-800">{commit.message}</p><p className="mt-1 flex items-center gap-2 text-xs text-slate-400"><span>{commit.author}</span><span>•</span><CalendarDays size={12} />{formatDate(commit.date)}</p></a>)}</div>}</div></div>}</section>
}
