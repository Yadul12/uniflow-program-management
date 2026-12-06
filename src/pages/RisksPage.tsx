import * as React from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpDown,
  CheckCircle2,
  Clock,
  History,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { useUniFlow } from '@/store/UniFlowContext'
import { PROGRAM_MANAGERS } from '@/data/seedData'
import type {
  EscalationStatus,
  IssuePriority,
  IssueStatus,
  RiskIssue,
} from '@/types/uniflow'
import { addDays, cn, daysUntil, formatDate, formatDateTime, toISODate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input, Label, NativeSelect, Textarea } from '@/components/ui/input'
import { EmptyState, PageHeader } from '@/components/ui/feedback'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ConfirmDialog } from '@/components/ui/alert-dialog'
import { useToast } from '@/components/ui/toast'
import {
  EscalationBadge,
  IssueStatusBadge,
  PriorityBadge,
} from '@/components/shared/StatusBadge'

const PRIORITY_RANK: Record<IssuePriority, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
}

type SortKey = 'code' | 'priority' | 'status' | 'resolutionDeadline'

export function RisksPage() {
  const { data, addIssue, updateIssue, resolveIssue, deleteIssue } = useUniFlow()
  const { toast } = useToast()

  const [search, setSearch] = React.useState('')
  const [priorityFilter, setPriorityFilter] = React.useState('all')
  const [statusFilter, setStatusFilter] = React.useState('all')
  const [programFilter, setProgramFilter] = React.useState('all')
  const [sortKey, setSortKey] = React.useState<SortKey>('priority')
  const [sortAsc, setSortAsc] = React.useState(true)

  // Log / Edit modal
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<RiskIssue | null>(null)
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  // Resolve modal
  const [resolving, setResolving] = React.useState<RiskIssue | null>(null)
  const [resolutionNote, setResolutionNote] = React.useState('')

  // History inspection modal
  const [inspectingId, setInspectingId] = React.useState<string | null>(null)
  const [progressNote, setProgressNote] = React.useState('')

  const [deleting, setDeleting] = React.useState<RiskIssue | null>(null)

  const defaultForm = React.useCallback(
    (): Omit<RiskIssue, 'id' | 'code' | 'createdAt' | 'resolutionHistory'> => ({
      title: '',
      description: '',
      category: 'Examination Delay',
      priority: 'High',
      status: 'Open',
      escalationStatus: 'None',
      owner: PROGRAM_MANAGERS[0],
      programId: data.programs[0]?.id ?? '',
      cohortId: '',
      resolutionDeadline: toISODate(addDays(new Date(), 4)),
    }),
    [data.programs]
  )

  const [form, setForm] = React.useState(defaultForm)

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return data.issues
      .filter((i) => {
        if (priorityFilter !== 'all' && i.priority !== priorityFilter) return false
        if (statusFilter === 'active' && i.status === 'Resolved') return false
        if (statusFilter !== 'all' && statusFilter !== 'active' && i.status !== statusFilter) return false
        if (programFilter !== 'all' && i.programId !== programFilter) return false
        if (!q) return true
        return (
          i.code.toLowerCase().includes(q) ||
          i.title.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q) ||
          i.owner.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => {
        const dir = sortAsc ? 1 : -1
        if (sortKey === 'priority') return (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) * dir
        if (sortKey === 'resolutionDeadline')
          return a.resolutionDeadline.localeCompare(b.resolutionDeadline) * dir
        if (sortKey === 'status') return a.status.localeCompare(b.status) * dir
        return a.code.localeCompare(b.code) * dir
      })
  }, [data.issues, search, priorityFilter, statusFilter, programFilter, sortKey, sortAsc])

  const kpis = React.useMemo(() => {
    const open = data.issues.filter((i) => i.status !== 'Resolved')
    const critical = open.filter(
      (i) => i.priority === 'Critical' || i.escalationStatus === 'Executive Escalation' || i.escalationStatus === 'Escalated to Dean'
    )
    const dueSoon = open.filter((i) => daysUntil(i.resolutionDeadline) <= 3)
    const resolved = data.issues.filter((i) => i.status === 'Resolved')
    return { open: open.length, critical: critical.length, dueSoon: dueSoon.length, resolved: resolved.length }
  }, [data.issues])

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((p) => !p)
    else {
      setSortKey(key)
      setSortAsc(true)
    }
  }

  const openCreate = () => {
    setEditing(null)
    setForm(defaultForm())
    setErrors({})
    setDialogOpen(true)
  }

  const openEdit = (i: RiskIssue) => {
    setEditing(i)
    setForm({
      title: i.title,
      description: i.description,
      category: i.category,
      priority: i.priority,
      status: i.status,
      escalationStatus: i.escalationStatus,
      owner: i.owner,
      programId: i.programId,
      cohortId: i.cohortId ?? '',
      resolutionDeadline: i.resolutionDeadline,
    })
    setErrors({})
    setDialogOpen(true)
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    const next: Record<string, string> = {}
    if (!form.title.trim()) next.title = 'Issue title is required.'
    if (!form.description.trim()) next.description = 'Describe operational impact and context.'
    if (!form.programId) next.programId = 'Select the affected program.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    const payload = {
      ...form,
      cohortId: form.cohortId || undefined,
    }
    if (editing) {
      updateIssue(
        editing.id,
        payload,
        `Updated issue parameters (Priority: ${payload.priority}, Status: ${payload.status}, Escalation: ${payload.escalationStatus}).`,
        'Updated Issue'
      )
      toast('Issue updated', { description: `${editing.code} saved and Health Engine recalculated.` })
    } else {
      const created = addIssue(payload)
      toast('Operational issue logged', {
        description: `${created.code} assigned to ${created.owner}. Program Health updated live.`,
      })
    }
    setDialogOpen(false)
  }

  const handleResolveSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!resolving) return
    const note = resolutionNote.trim() || 'Root cause resolved and verified with delivery stakeholders.'
    resolveIssue(resolving.id, note)
    toast('Issue resolved', {
      description: `${resolving.code} marked Resolved. Program Health Engine recalculated live.`,
    })
    setResolving(null)
    setResolutionNote('')
  }

  const inspecting = inspectingId ? data.issues.find((i) => i.id === inspectingId) ?? null : null
  const cohortsForProgram = data.cohorts.filter((c) => c.programId === form.programId)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Risks & Operational Issues"
        description="Log delivery risks, manage dean/executive escalations, track SLA resolution deadlines, and maintain full audit histories."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" />
            Log Issue
          </Button>
        }
      />

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Active Open Issues</div>
            <div className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">{kpis.open}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Critical / Escalated</div>
            <div className="mt-1 text-xl font-semibold text-red-600 tabular-nums">{kpis.critical}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">SLA Due ≤ 3 Days</div>
            <div className="mt-1 text-xl font-semibold text-amber-600 tabular-nums">{kpis.dueSoon}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Resolved Issues</div>
            <div className="mt-1 text-xl font-semibold text-emerald-700 tabular-nums">{kpis.resolved}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-slate-200 bg-white p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by code (ISS-001), title, category, or owner..."
            className="h-9 pl-8 text-xs"
          />
        </div>
        <NativeSelect value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 w-36 text-xs">
          <option value="all">All Statuses</option>
          <option value="active">Open / Active</option>
          <option value="Open">Open</option>
          <option value="In Progress">In Progress</option>
          <option value="Mitigated">Mitigated</option>
          <option value="Resolved">Resolved</option>
        </NativeSelect>
        <NativeSelect value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="h-9 w-36 text-xs">
          <option value="all">All Priorities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </NativeSelect>
        <NativeSelect value={programFilter} onChange={(e) => setProgramFilter(e.target.value)} className="h-9 w-48 text-xs">
          <option value="all">All Programs</option>
          {data.programs.map((p) => (
            <option key={p.id} value={p.id}>{p.code} · {p.name}</option>
          ))}
        </NativeSelect>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShieldAlert className="h-5 w-5" />}
          title="No issues found"
          description="Try clearing filters or log a new operational risk."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">
                    <button type="button" onClick={() => toggleSort('code')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Issue <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5">Affected Program</th>
                  <th className="px-4 py-2.5">
                    <button type="button" onClick={() => toggleSort('priority')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Priority <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5">
                    <button type="button" onClick={() => toggleSort('status')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Status <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5">Escalation</th>
                  <th className="px-4 py-2.5">Owner</th>
                  <th className="px-4 py-2.5">
                    <button type="button" onClick={() => toggleSort('resolutionDeadline')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Deadline <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((iss) => {
                  const prog = data.programs.find((p) => p.id === iss.programId)
                  const coh = data.cohorts.find((c) => c.id === iss.cohortId)
                  const days = daysUntil(iss.resolutionDeadline)
                  const isOverdue = iss.status !== 'Resolved' && days < 0
                  return (
                    <tr key={iss.id} className="hover:bg-slate-50/70">
                      <td className="max-w-sm px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setInspectingId(iss.id)}
                          className="text-left group"
                        >
                          <div className="font-semibold text-slate-900 group-hover:text-blue-600">
                            <span className="mr-1.5 font-mono text-[11px] text-slate-500">{iss.code}</span>
                            {iss.title}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {iss.category} · {iss.resolutionHistory.length} history log{iss.resolutionHistory.length === 1 ? '' : 's'}
                          </div>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        {prog ? (
                          <Link to={`/programs/${prog.id}`} className="font-medium text-blue-600 hover:underline">
                            {prog.code}
                          </Link>
                        ) : (
                          '—'
                        )}
                        {coh && <div className="text-[11px] text-slate-500">{coh.code}</div>}
                      </td>
                      <td className="px-4 py-3"><PriorityBadge priority={iss.priority} /></td>
                      <td className="px-4 py-3"><IssueStatusBadge status={iss.status} /></td>
                      <td className="px-4 py-3"><EscalationBadge status={iss.escalationStatus} /></td>
                      <td className="px-4 py-3 text-slate-700">{iss.owner}</td>
                      <td className={cn('px-4 py-3 tabular-nums', isOverdue ? 'font-semibold text-red-600' : 'text-slate-600')}>
                        <div>{formatDate(iss.resolutionDeadline)}</div>
                        {iss.status !== 'Resolved' && days <= 3 && (
                          <div className="text-[10px] font-medium text-red-600">
                            {days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'Due today' : `Due in ${days}d`}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-0.5">
                          {iss.status !== 'Resolved' && (
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Resolve issue"
                              onClick={() => {
                                setResolving(iss)
                                setResolutionNote('')
                              }}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Resolution history"
                            onClick={() => setInspectingId(iss.id)}
                          >
                            <History className="h-3.5 w-3.5 text-slate-500" />
                          </Button>
                          <Button variant="ghost" size="icon" title="Edit issue" onClick={() => openEdit(iss)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Delete issue"
                            className="text-slate-400 hover:text-red-600"
                            onClick={() => setDeleting(iss)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Log / Edit Issue Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit Issue · ${editing.code}` : 'Log Operational Risk / Issue'}</DialogTitle>
            <DialogDescription>
              Critical and escalated issues automatically factor into the Program Health Engine.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="iss-title">Issue Summary *</Label>
                <Input
                  id="iss-title"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g., Partner university delayed capstone grading submission"
                />
                {errors.title && <p className="text-[11px] text-red-600">{errors.title}</p>}
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="iss-desc">Detailed Description & Operational Impact *</Label>
                <Textarea
                  id="iss-desc"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Affected learner count, root cause, and mitigation plan..."
                />
                {errors.description && <p className="text-[11px] text-red-600">{errors.description}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="iss-cat">Category</Label>
                <NativeSelect
                  id="iss-cat"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as RiskIssue['category'] }))}
                >
                  <option value="Examination Delay">Examination Delay</option>
                  <option value="Attendance Drop">Attendance Drop</option>
                  <option value="Faculty Absence">Faculty Absence</option>
                  <option value="Certification Risk">Certification Risk</option>
                  <option value="LMS / Tech">LMS / Tech</option>
                  <option value="University Escalation">University Escalation</option>
                  <option value="Curriculum">Curriculum</option>
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="iss-priority">Priority</Label>
                <NativeSelect
                  id="iss-priority"
                  value={form.priority}
                  onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as IssuePriority }))}
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="iss-program">Affected Program *</Label>
                <NativeSelect
                  id="iss-program"
                  value={form.programId}
                  onChange={(e) => setForm((f) => ({ ...f, programId: e.target.value, cohortId: '' }))}
                >
                  {data.programs.map((p) => (
                    <option key={p.id} value={p.id}>{p.code} · {p.name}</option>
                  ))}
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="iss-cohort">Affected Cohort (Optional)</Label>
                <NativeSelect
                  id="iss-cohort"
                  value={form.cohortId ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, cohortId: e.target.value }))}
                >
                  <option value="">All Program Cohorts</option>
                  {cohortsForProgram.map((c) => (
                    <option key={c.id} value={c.id}>{c.code} · {c.name}</option>
                  ))}
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="iss-owner">Assigned Owner</Label>
                <NativeSelect
                  id="iss-owner"
                  value={form.owner}
                  onChange={(e) => setForm((f) => ({ ...f, owner: e.target.value }))}
                >
                  {PROGRAM_MANAGERS.map((pm) => (
                    <option key={pm} value={pm}>{pm}</option>
                  ))}
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="iss-deadline">Resolution Deadline</Label>
                <Input
                  id="iss-deadline"
                  type="date"
                  value={form.resolutionDeadline}
                  onChange={(e) => setForm((f) => ({ ...f, resolutionDeadline: e.target.value }))}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="iss-status">Status</Label>
                <NativeSelect
                  id="iss-status"
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as IssueStatus }))}
                >
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Mitigated">Mitigated</option>
                  <option value="Resolved">Resolved</option>
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="iss-esc">Escalation Status</Label>
                <NativeSelect
                  id="iss-esc"
                  value={form.escalationStatus}
                  onChange={(e) => setForm((f) => ({ ...f, escalationStatus: e.target.value as EscalationStatus }))}
                >
                  <option value="None">None</option>
                  <option value="Watchlist">Watchlist</option>
                  <option value="Escalated to Dean">Escalated to Dean</option>
                  <option value="Executive Escalation">Executive Escalation</option>
                </NativeSelect>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit">{editing ? 'Save Changes' : 'Log Issue'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Resolve Issue Modal */}
      <Dialog open={Boolean(resolving)} onOpenChange={(o) => !o && setResolving(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Resolve Issue · {resolving?.code}</DialogTitle>
            <DialogDescription>
              Document the resolution outcome. This entry is appended permanently to the Resolution History and updates Program Health live.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResolveSubmit} className="space-y-3.5">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5 text-xs font-medium text-slate-800">
              {resolving?.title}
            </div>
            <div className="space-y-1">
              <Label htmlFor="res-note">Resolution Summary *</Label>
              <Textarea
                id="res-note"
                required
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder="Explain how the issue was mitigated, approved by university stakeholders, or closed..."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setResolving(null)}>Cancel</Button>
              <Button type="submit">Mark Resolved</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Resolution History & Details Dialog */}
      <Dialog open={Boolean(inspecting)} onOpenChange={(o) => !o && setInspectingId(null)}>
        <DialogContent className="max-w-xl">
          {inspecting && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-slate-500">{inspecting.code}</span>
                  <PriorityBadge priority={inspecting.priority} />
                  <IssueStatusBadge status={inspecting.status} />
                  <EscalationBadge status={inspecting.escalationStatus} />
                </div>
                <DialogTitle className="mt-1">{inspecting.title}</DialogTitle>
                <DialogDescription>
                  Owner: {inspecting.owner} · Category: {inspecting.category} · SLA Deadline: {formatDate(inspecting.resolutionDeadline)}
                </DialogDescription>
              </DialogHeader>

              <p className="rounded-md border border-slate-200 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-700">
                {inspecting.description}
              </p>

              {/* Resolution History Timeline */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  Resolution History ({inspecting.resolutionHistory.length})
                </div>
                <div className="relative space-y-3 pl-5 before:absolute before:left-1.5 before:top-2 before:h-[calc(100%-16px)] before:w-px before:bg-slate-200">
                  {inspecting.resolutionHistory.map((h) => (
                    <div key={h.id} className="relative text-xs">
                      <span className="absolute -left-5 top-1 h-3 w-3 rounded-full border-2 border-white bg-blue-600 ring-1 ring-slate-200" />
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">{h.action}</span>
                        <span className="text-[10px] text-slate-400">{formatDateTime(h.timestamp)}</span>
                      </div>
                      <p className="mt-0.5 text-slate-600">{h.note}</p>
                      <p className="mt-0.5 text-[10px] text-slate-400">Logged by {h.actor}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add Progress Update */}
              {inspecting.status !== 'Resolved' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!progressNote.trim()) return
                    updateIssue(inspecting.id, { status: 'In Progress' }, progressNote.trim(), 'Progress Update')
                    setProgressNote('')
                    toast('Update appended', { description: `Added progress note to ${inspecting.code}.` })
                  }}
                  className="flex gap-2 border-t border-slate-100 pt-3"
                >
                  <Input
                    value={progressNote}
                    onChange={(e) => setProgressNote(e.target.value)}
                    placeholder="Add status update to resolution log..."
                    className="h-8 text-xs"
                  />
                  <Button type="submit" size="sm" variant="outline">
                    Add Note
                  </Button>
                </form>
              )}

              <DialogFooter>
                {inspecting.status !== 'Resolved' && (
                  <Button
                    size="sm"
                    onClick={() => {
                      const target = inspecting
                      setInspectingId(null)
                      setResolving(target)
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Resolve Issue
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => setInspectingId(null)}>
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.code}?`}
        description="This permanently deletes the operational risk record and its resolution history."
        confirmLabel="Delete Issue"
        onConfirm={() => {
          if (deleting) {
            deleteIssue(deleting.id)
            toast('Issue deleted', { description: `${deleting.code} removed.`, variant: 'info' })
            setDeleting(null)
          }
        }}
      />
    </div>
  )
}
