// Prototype panel: picks a repo and a spec issue, then draws what the worker reports.
import {
  atom,
  Badge,
  Box,
  Button,
  Callout,
  EmptyState,
  Heading,
  Input,
  KeyValue,
  plugin,
  read,
  RelativeTime,
  Row,
  Select,
  set,
  Spinner,
  Stack,
  Text,
  type BoardView,
  type PanelContext,
  type ProjectView,
  type Stage,
  type Tone
} from 'orca'

const projects = atom<ProjectView[]>([])
const path = atom('path', '', { persist: 'plugin' })
const issue = atom('issue', '', { persist: 'plugin' })
const board = atom<BoardView | null>(null)
const error = atom<string | null>(null)
const loading = atom(false)

const TONE: Record<Stage, Tone> = {
  done: 'success',
  dropped: 'neutral',
  'in-pr': 'accent',
  integrated: 'success',
  building: 'warning',
  blocked: 'danger',
  claimed: 'accent',
  ready: 'neutral'
}

async function watch(): Promise<void> {
  const n = Number(read(issue))
  if (!read(path) || !Number.isInteger(n) || n <= 0) return
  set(loading, true)
  const answer = await plugin.request('board.watch', { path: read(path), issue: n }, { timeoutMs: 60000 })
  set(board, answer.board)
  set(error, answer.error)
  set(loading, false)
}

export function setup(ctx: PanelContext): void {
  ctx.subscriptions.push(
    plugin.on('board.changed', (p) => {
      set(board, p.board)
      set(error, p.error)
    })
  )
  void plugin.request('board.projects').then((a) => {
    set(projects, a.projects)
    if (!read(path) && a.projects[0]) set(path, a.projects[0].path)
  })
  void plugin.request('board.current', undefined, { timeoutMs: 60000 }).then((a) => {
    set(board, a.board)
    set(error, a.error)
  })
}

function Tickets({ b }: { b: BoardView }) {
  return (
    <Stack gap="xs">
      {b.tickets.map((t) => (
        <Box border radius="md" padding="sm" direction="column" gap="xs">
          <Row gap="xs" justify="between">
            <Text weight="medium" truncate>
              #{t.number} {t.title}
            </Text>
            <Badge tone={TONE[t.stage]}>{t.stage}</Badge>
          </Row>
          <Text muted size="xs">
            {t.detail}
          </Text>
        </Box>
      ))}
    </Stack>
  )
}

export default function Panel() {
  const b = read(board)
  const err = read(error)
  const done = b ? b.tickets.filter((t) => t.stage === 'done' || t.stage === 'dropped').length : 0
  return (
    <Stack gap="md">
      <Select
        label="Repository"
        value={read(path)}
        options={read(projects).map((p) => ({ value: p.path, label: p.name }))}
        onChange={(v) => set(path, v)}
      />
      <Row gap="xs" align="end">
        <Input label="Spec or ticket issue" value={read(issue)} placeholder="142" onChange={(v) => set(issue, v)} onSubmit={watch} />
        <Button onPress={watch} icon="refresh">
          Watch
        </Button>
      </Row>
      {read(loading) ? <Spinner label="Reading gh and git" /> : null}
      {err ? (
        <Callout tone="danger" title="Read failed">
          <Text size="xs">{err}</Text>
        </Callout>
      ) : null}
      {b ? (
        <Stack gap="sm">
          <Heading level={3}>
            #{b.spec.number} {b.spec.title}
          </Heading>
          <Row gap="xs">
            <Badge tone={b.spec.state === 'OPEN' ? 'accent' : 'success'}>{b.spec.state.toLowerCase()}</Badge>
            <Text muted size="xs">
              {done} of {b.tickets.length} tickets closed
            </Text>
          </Row>
          <KeyValue
            items={[
              { label: 'Implement branch', value: b.implement ? b.implement.branch : 'no worktree' },
              ...(b.implement
                ? [{ label: 'Commits / uncommitted', value: `${b.implement.commits} / ${b.implement.uncommitted}` }]
                : [])
            ]}
          />
          <Tickets b={b} />
          {b.agents.length ? (
            <Stack gap="xs">
              <Text weight="semibold" size="sm">
                Orca workspaces with agents
              </Text>
              {b.agents.map((a) => (
                <Row gap="xs" justify="between">
                  <Text size="xs" truncate>
                    {a.name} ({a.branch ?? 'no branch'})
                  </Text>
                  <Badge
                    tone={a.state.startsWith('permission') ? 'danger' : a.state.startsWith('working') ? 'warning' : 'neutral'}
                  >
                    {a.state.replace('permission', 'waiting')}
                  </Badge>
                </Row>
              ))}
            </Stack>
          ) : null}
          <Text muted size="xs">
            gh {b.timings.ghMs} ms, git {b.timings.gitMs} ms, read <RelativeTime at={b.fetchedAt} />
          </Text>
        </Stack>
      ) : err ? null : (
        <EmptyState title="No issue watched" description="Pick a repository and an issue number." icon="blocks" />
      )}
    </Stack>
  )
}
