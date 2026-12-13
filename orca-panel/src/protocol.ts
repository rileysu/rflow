// The panel <-> worker contract, declared once: src/panel.tsx and src/worker.ts both read it.
export {}

declare module 'orca' {
  /** Where a ticket is in an rflow implement run, most advanced first. */
  type Stage = 'done' | 'dropped' | 'in-pr' | 'integrated' | 'building' | 'blocked' | 'claimed' | 'ready'

  interface PrView {
    number: number
    url: string
    state: 'OPEN' | 'MERGED' | 'CLOSED'
    checks: string | null
  }

  interface TicketView {
    number: number
    title: string
    stage: Stage
    detail: string
    url: string
    /** Every blocker, open or closed, so the graph keeps its edges after a blocker closes. */
    blockedBy: number[]
  }

  interface AgentView {
    name: string
    branch: string | null
    state: string
  }

  interface BoardView {
    spec: { number: number; title: string; state: string; url: string }
    implement: { branch: string; worktree: string | null; commits: number; uncommitted: number } | null
    tickets: TicketView[]
    agents: AgentView[]
    fetchedAt: number
    timings: { ghMs: number; gitMs: number }
    tools: { gh: string; git: string }
  }

  interface Target {
    path: string
    issue: number
  }

  interface ProjectView {
    id: string
    name: string
    path: string
  }

  interface PluginRequests {
    'board.projects': { output: { projects: ProjectView[] } }
    /** Stores the target, reads it once and keeps polling it. */
    'board.watch': { input: Target; output: { board: BoardView | null; error: string | null } }
    'board.current': { output: { target: Target | null; board: BoardView | null; error: string | null } }
  }
  interface PluginPanelEvents {
    'board.changed': { board: BoardView | null; error: string | null }
  }
}
