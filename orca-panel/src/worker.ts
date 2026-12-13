// Prototype: polls gh and git through child_process to build an rflow implement board.
import type { OrcaWorkerApi } from 'orca/worker'
import type { AgentView, BoardView, Stage, Target, TicketView } from 'orca'
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'

const POLL_MS = 15000
const TYPES = ['feat', 'fix', 'docs', 'refactor', 'chore']
const BIN_DIRS = ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin']

function resolveTool(name: string): string {
  for (const dir of BIN_DIRS) if (existsSync(`${dir}/${name}`)) return `${dir}/${name}`
  return name
}

const GH = resolveTool('gh')
const GIT = resolveTool('git')
const ENV = { ...process.env, PATH: `${BIN_DIRS.join(':')}:${process.env.PATH ?? ''}` }

function run(cmd: string, args: string[], cwd: string): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { cwd, env: ENV, maxBuffer: 8 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) reject(new Error(`${cmd} ${args[0]} failed: ${stderr || err.message}`))
      else resolve(stdout)
    })
  })
}

/** rflow open's branch slug, the title's first five words in kebab case. */
function slug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .split('-')
    .slice(0, 5)
    .join('-')
}

const QUERY = `query($owner:String!,$repo:String!,$n:Int!){repository(owner:$owner,name:$repo){issue(number:$n){
  number title state url
  subIssues(first:50){nodes{number title state stateReason url
    assignees(first:5){nodes{login}}
    blockedBy(first:20){nodes{number state}}
    closedByPullRequestsReferences(first:5,includeClosedPrs:true){nodes{number state url statusCheckRollup{state}}}}}}}}`

interface GhIssue {
  number: number
  title: string
  state: string
  stateReason?: string | null
  url: string
  assignees?: { nodes: { login: string }[] }
  blockedBy?: { nodes: { number: number; state: string }[] }
  closedByPullRequestsReferences?: {
    nodes: { number: number; state: 'OPEN' | 'MERGED' | 'CLOSED'; url: string; statusCheckRollup: { state: string } | null }[]
  }
  subIssues?: { nodes: GhIssue[] }
}

interface GitState {
  worktrees: Map<string, string>
  trailers: Map<number, string>
  base: string
}

async function readGit(path: string): Promise<GitState> {
  const porcelain = await run(GIT, ['worktree', 'list', '--porcelain'], path)
  const worktrees = new Map<string, string>()
  let current = ''
  for (const line of porcelain.split('\n')) {
    if (line.startsWith('worktree ')) current = line.slice(9)
    if (line.startsWith('branch refs/heads/')) worktrees.set(line.slice(18), current)
  }
  const head = await run(GIT, ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'], path).catch(() => 'origin/main')
  const base = head.trim().replace(/^origin\//, '')
  // Every local branch commit carrying a Ticket trailer, and the branch it was reached from.
  const log = await run(
    GIT,
    ['log', '--branches', '--not', `origin/${base}`, '--source', '--format=%S%x09%(trailers:key=Ticket,valueonly,separator=%x2C)'],
    path
  )
  const trailers = new Map<number, string>()
  for (const line of log.split('\n')) {
    const [ref, values] = line.split('\t')
    if (!values) continue
    for (const m of values.matchAll(/#(\d+)/g)) trailers.set(Number(m[1]), ref.replace(/^refs\/heads\//, ''))
  }
  return { worktrees, trailers, base }
}

async function counts(path: string, base: string, branch: string, worktree: string | null) {
  const commits = Number((await run(GIT, ['rev-list', '--count', `${base}..${branch}`], path).catch(() => '0')).trim())
  const uncommitted = worktree
    ? (await run(GIT, ['status', '--porcelain'], worktree).catch(() => '')).split('\n').filter(Boolean).length
    : 0
  return { commits, uncommitted }
}

function findBranch(title: string, git: GitState): string | null {
  const name = slug(title)
  for (const type of TYPES) if (git.worktrees.has(`${type}/${name}`)) return `${type}/${name}`
  return null
}

async function ticketView(issue: GhIssue, git: GitState, path: string): Promise<TicketView> {
  const view = (stage: Stage, detail: string): TicketView => ({
    number: issue.number,
    title: issue.title,
    stage,
    detail,
    url: issue.url,
    blockedBy: (issue.blockedBy?.nodes ?? []).map((b) => b.number)
  })
  const prs = issue.closedByPullRequestsReferences?.nodes ?? []
  const openPr = prs.find((p) => p.state === 'OPEN')
  const blockers = (issue.blockedBy?.nodes ?? []).filter((b) => b.state === 'OPEN').map((b) => `#${b.number}`)
  const assignees = (issue.assignees?.nodes ?? []).map((a) => a.login)

  if (issue.state === 'CLOSED') {
    const merged = prs.find((p) => p.state === 'MERGED')
    return issue.stateReason === 'NOT_PLANNED'
      ? view('dropped', 'closed not planned')
      : view('done', merged ? `merged in #${merged.number}` : 'closed')
  }
  if (openPr) return view('in-pr', `PR #${openPr.number}, checks ${openPr.statusCheckRollup?.state.toLowerCase() ?? 'none'}`)
  const into = git.trailers.get(issue.number)
  if (into) return view('integrated', `on ${into}`)
  const branch = findBranch(issue.title, git)
  if (branch) {
    const c = await counts(path, git.base, branch, git.worktrees.get(branch) ?? null)
    return view('building', `${branch}, ${c.commits} commits, ${c.uncommitted} uncommitted`)
  }
  if (blockers.length) return view('blocked', `by ${blockers.join(', ')}`)
  if (assignees.length) return view('claimed', `by ${assignees.join(', ')}`)
  return view('ready', 'not started')
}

async function agents(orca: OrcaWorkerApi, path: string): Promise<AgentView[]> {
  const { workspaces } = await orca.host.call('workspace.list', { includeStatus: true })
  const projects = await orca.host.call('project.list', {})
  const project = projects.projects.find((p) => p.path === path)
  return workspaces
    .filter((w) => (project ? w.projectId === project.id : w.path.startsWith(path)))
    .filter((w) => w.status && w.status.state !== 'inactive')
    .map((w) => ({
      name: w.name,
      branch: w.branch,
      state: `${w.status?.state ?? 'none'}, ${w.status?.terminalCount ?? 0} terminals`
    }))
}

async function readBoard(orca: OrcaWorkerApi, target: Target): Promise<BoardView> {
  const t0 = Date.now()
  const remote = JSON.parse(await run(GH, ['repo', 'view', '--json', 'owner,name'], target.path))
  const raw = await run(
    GH,
    ['api', 'graphql', '-f', `query=${QUERY}`, '-f', `owner=${remote.owner.login}`, '-f', `repo=${remote.name}`, '-F', `n=${target.issue}`],
    target.path
  )
  const spec: GhIssue = JSON.parse(raw).data.repository.issue
  const t1 = Date.now()
  const git = await readGit(target.path)
  const children = spec.subIssues?.nodes ?? []
  const tickets = await Promise.all((children.length ? children : [spec]).map((i) => ticketView(i, git, target.path)))
  const implBranch = findBranch(spec.title, git)
  const implement = implBranch
    ? {
        branch: implBranch,
        worktree: git.worktrees.get(implBranch) ?? null,
        ...(await counts(target.path, git.base, implBranch, git.worktrees.get(implBranch) ?? null))
      }
    : null
  const t2 = Date.now()
  return {
    spec: { number: spec.number, title: spec.title, state: spec.state, url: spec.url },
    implement,
    tickets,
    agents: await agents(orca, target.path).catch(() => []),
    fetchedAt: Date.now(),
    timings: { ghMs: t1 - t0, gitMs: t2 - t1 },
    tools: { gh: GH, git: GIT }
  }
}

export default function activate(orca: OrcaWorkerApi): void {
  let board: BoardView | null = null
  let error: string | null = null
  let timer: ReturnType<typeof setInterval> | null = null

  async function refresh(target: Target): Promise<void> {
    try {
      board = await readBoard(orca, target)
      error = null
    } catch (e) {
      error = e instanceof Error ? e.message : String(e)
    }
    orca.panels.post('board.changed', { board, error })
  }

  async function watch(target: Target): Promise<void> {
    await orca.storage.set('target', { path: target.path, issue: target.issue })
    if (timer) clearInterval(timer)
    await refresh(target)
    timer = setInterval(() => void refresh(target), POLL_MS)
  }

  orca.panels.handle('board.projects', async () => {
    const { projects } = await orca.host.call('project.list', {})
    return {
      projects: projects.filter((p) => p.kind === 'git' && !p.hidden).map((p) => ({ id: p.id, name: p.name, path: p.path }))
    }
  })

  orca.panels.handle('board.watch', async (target) => {
    await watch(target)
    return { board, error }
  })

  orca.panels.handle('board.current', async () => {
    const target = (await orca.storage.get('target')) as Target | null
    if (target && !timer) await watch(target)
    return { target, board, error }
  })
}
