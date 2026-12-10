export type GitHubRepository = {
  name: string
  full_name: string
  description: string | null
  visibility: string
  stargazers_count: number
  forks_count: number
  open_issues_count: number
  default_branch: string
  language: string | null
  html_url: string
}

type GitHubCommitResponse = {
  sha: string
  html_url: string
  commit: {
    message: string
    author: { name: string; date: string } | null
  }
  author: { login: string } | null
}

export type GitHubCommit = {
  sha: string
  html_url: string
  message: string
  author: string
  date: string
}

export type GitHubRepositoryData = { repository: GitHubRepository; commits: GitHubCommit[] }

const repositoryCache = new Map<string, Promise<GitHubRepositoryData>>()

export function normalizeGitHubRepoUrl(value: string) {
  const trimmedValue = value.trim()
  if (!trimmedValue) return null

  let url: URL
  try {
    url = new URL(trimmedValue)
  } catch {
    throw new Error('Enter a valid public GitHub repository URL.')
  }

  const pathParts = url.pathname.split('/').filter(Boolean)
  if (url.protocol !== 'https:' || url.hostname.toLowerCase() !== 'github.com' || pathParts.length !== 2 || pathParts.some(part => part === '.' || part === '..')) {
    throw new Error('Use a URL like https://github.com/owner/repository.')
  }

  const [owner, repository] = pathParts
  const cleanRepository = repository.replace(/\.git$/, '')
  if (!owner || !cleanRepository) throw new Error('Use a URL like https://github.com/owner/repository.')
  return `https://github.com/${owner}/${cleanRepository}`
}

function parseRepositoryUrl(value: string) {
  const normalizedUrl = normalizeGitHubRepoUrl(value)
  if (!normalizedUrl) throw new Error('A GitHub repository URL is required.')
  const parts = new URL(normalizedUrl).pathname.split('/').filter(Boolean)
  return { normalizedUrl, owner: parts[0], repository: parts[1] }
}

async function fetchGitHubJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } })
  if (!response.ok) {
    if (response.status === 404) throw new Error('GitHub repository not found or unavailable.')
    if (response.status === 403 || response.status === 429) throw new Error('GitHub API rate limit reached. Please try again later.')
    throw new Error(`GitHub request failed (${response.status}).`)
  }
  return response.json() as Promise<T>
}

export function fetchGitHubRepository(value: string) {
  const { normalizedUrl, owner, repository } = parseRepositoryUrl(value)
  const cachedRequest = repositoryCache.get(normalizedUrl)
  if (cachedRequest) return cachedRequest

  const request = Promise.all([
    fetchGitHubJson<GitHubRepository>(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}`),
    fetchGitHubJson<GitHubCommitResponse[]>(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}/commits?per_page=5`),
  ]).then(([repositoryData, commitData]) => ({
    repository: repositoryData,
    commits: commitData.map(commit => ({ sha: commit.sha, html_url: commit.html_url, message: commit.commit.message.split('\n')[0], author: commit.author?.login ?? commit.commit.author?.name ?? 'Unknown author', date: commit.commit.author?.date ?? '' })),
  }))

  repositoryCache.set(normalizedUrl, request)
  return request
}
