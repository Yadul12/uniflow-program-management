import * as React from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react'
import { useUniFlow } from '@/store/UniFlowContext'
import type { Learner, LearnerCertStatus, LearnerStatus } from '@/types/uniflow'
import { cn, formatDate, toISODate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input, Label, NativeSelect } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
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
import { CertStatusBadge } from '@/components/shared/StatusBadge'

const PAGE_SIZE = 25
type SortKey = 'name' | 'attendanceRate' | 'assignmentCompletion' | 'engagementScore' | 'enrolledAt'

export function LearnersPage() {
  const { data, addLearner, updateLearner, deleteLearner } = useUniFlow()
  const { toast } = useToast()

  const [search, setSearch] = React.useState('')
  const [programFilter, setProgramFilter] = React.useState('all')
  const [cohortFilter, setCohortFilter] = React.useState('all')
  const [certFilter, setCertFilter] = React.useState('all')
  const [statusFilter, setStatusFilter] = React.useState('all')
  const [sortKey, setSortKey] = React.useState<SortKey>('name')
  const [sortAsc, setSortAsc] = React.useState(true)
  const [page, setPage] = React.useState(1)

  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Learner | null>(null)
  const [deleting, setDeleting] = React.useState<Learner | null>(null)
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  const defaultForm = React.useCallback((): Omit<Learner, 'id'> => {
    const firstCohort = data.cohorts[0]
    return {
      studentCode: `UF-${2026000 + data.learners.length + 1}`,
      name: '',
      email: '',
      programId: firstCohort?.programId ?? data.programs[0]?.id ?? '',
      cohortId: firstCohort?.id ?? '',
      enrolledAt: toISODate(new Date()),
      attendanceRate: 88,
      assignmentCompletion: 85,
      engagementScore: 84,
      certificationStatus: 'In Progress',
      status: 'Active',
    }
  }, [data.cohorts, data.programs, data.learners.length])

  const [form, setForm] = React.useState<Omit<Learner, 'id'>>(defaultForm)

  const programMap = React.useMemo(
    () => new Map(data.programs.map((p) => [p.id, p])),
    [data.programs]
  )
  const cohortMap = React.useMemo(
    () => new Map(data.cohorts.map((c) => [c.id, c])),
    [data.cohorts]
  )

  const availableCohorts = React.useMemo(
    () =>
      programFilter === 'all'
        ? data.cohorts
        : data.cohorts.filter((c) => c.programId === programFilter),
    [data.cohorts, programFilter]
  )

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return data.learners
      .filter((l) => {
        if (programFilter !== 'all' && l.programId !== programFilter) return false
        if (cohortFilter !== 'all' && l.cohortId !== cohortFilter) return false
        if (certFilter !== 'all' && l.certificationStatus !== certFilter) return false
        if (statusFilter !== 'all' && l.status !== statusFilter) return false
        if (!q) return true
        return (
          l.name.toLowerCase().includes(q) ||
          l.email.toLowerCase().includes(q) ||
          l.studentCode.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => {
        const dir = sortAsc ? 1 : -1
        if (sortKey === 'attendanceRate') return (a.attendanceRate - b.attendanceRate) * dir
        if (sortKey === 'assignmentCompletion') return (a.assignmentCompletion - b.assignmentCompletion) * dir
        if (sortKey === 'engagementScore') return (a.engagementScore - b.engagementScore) * dir
        if (sortKey === 'enrolledAt') return a.enrolledAt.localeCompare(b.enrolledAt) * dir
        return a.name.localeCompare(b.name) * dir
      })
  }, [data.learners, search, programFilter, cohortFilter, certFilter, statusFilter, sortKey, sortAsc])

  // Reset pagination when filters change
  React.useEffect(() => {
    setPage(1)
  }, [search, programFilter, cohortFilter, certFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const summary = React.useMemo(() => {
    const n = filtered.length
    if (n === 0) return { avgAtt: 0, avgAsg: 0, certified: 0, atRisk: 0 }
    return {
      avgAtt: Number((filtered.reduce((s, l) => s + l.attendanceRate, 0) / n).toFixed(1)),
      avgAsg: Number((filtered.reduce((s, l) => s + l.assignmentCompletion, 0) / n).toFixed(1)),
      certified: filtered.filter((l) => l.certificationStatus === 'Certified').length,
      atRisk: filtered.filter((l) => l.status === 'At Risk' || l.attendanceRate < 70).length,
    }
  }, [filtered])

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

  const openEdit = (l: Learner) => {
    setEditing(l)
    setForm({
      studentCode: l.studentCode,
      name: l.name,
      email: l.email,
      programId: l.programId,
      cohortId: l.cohortId,
      enrolledAt: l.enrolledAt,
      attendanceRate: l.attendanceRate,
      assignmentCompletion: l.assignmentCompletion,
      engagementScore: l.engagementScore,
      certificationStatus: l.certificationStatus,
      status: l.status,
    })
    setErrors({})
    setDialogOpen(true)
  }

  const validate = () => {
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = 'Learner full name is required.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Valid email required.'
    if (!form.cohortId) next.cohortId = 'Select a cohort allocation.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    const selectedCohort = cohortMap.get(form.cohortId)
    const payload = {
      ...form,
      programId: selectedCohort?.programId ?? form.programId,
    }
    if (editing) {
      updateLearner(editing.id, payload)
      toast('Learner updated', { description: `${payload.name} record and metrics saved.` })
    } else {
      addLearner(payload)
      toast('Learner enrolled', { description: `${payload.name} allocated to ${selectedCohort?.code ?? 'cohort'}.` })
    }
    setDialogOpen(false)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Learners Directory"
        description={`Track enrolment, cohort allocation, attendance, assignment completion, and certification readiness across ${data.learners.length.toLocaleString()} learners.`}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" />
            Enroll Learner
          </Button>
        }
      />

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Filtered Learners</div>
            <div className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">{filtered.length.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Avg Attendance</div>
            <div className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">{summary.avgAtt}%</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Certified Learners</div>
            <div className="mt-1 text-xl font-semibold text-emerald-700 tabular-nums">{summary.certified}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">At-Risk Learners</div>
            <div className="mt-1 text-xl font-semibold text-red-600 tabular-nums">{summary.atRisk}</div>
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
            placeholder="Search by learner name, email, or UF student ID..."
            className="h-9 pl-8 text-xs"
          />
        </div>
        <NativeSelect
          value={programFilter}
          onChange={(e) => {
            setProgramFilter(e.target.value)
            setCohortFilter('all')
          }}
          className="h-9 w-48 text-xs"
        >
          <option value="all">All Programs</option>
          {data.programs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.code} · {p.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          value={cohortFilter}
          onChange={(e) => setCohortFilter(e.target.value)}
          className="h-9 w-36 text-xs"
        >
          <option value="all">All Cohorts</option>
          {availableCohorts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          value={certFilter}
          onChange={(e) => setCertFilter(e.target.value)}
          className="h-9 w-36 text-xs"
        >
          <option value="all">All Cert Status</option>
          <option value="Certified">Certified</option>
          <option value="Eligible">Eligible</option>
          <option value="Pending Review">Pending Review</option>
          <option value="In Progress">In Progress</option>
          <option value="At Risk">At Risk</option>
        </NativeSelect>
        <NativeSelect
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 w-32 text-xs"
        >
          <option value="all">All Status</option>
          <option value="Active">Active</option>
          <option value="At Risk">At Risk</option>
          <option value="Completed">Completed</option>
          <option value="Deferred">Deferred</option>
        </NativeSelect>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No learners match your search"
          description="Try resetting filters or enroll a new learner."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">
                    <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Learner <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5">Program & Cohort</th>
                  <th className="px-4 py-2.5">
                    <button type="button" onClick={() => toggleSort('enrolledAt')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Enrolled <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5 text-right">
                    <button type="button" onClick={() => toggleSort('attendanceRate')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Attendance <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5 text-right">
                    <button type="button" onClick={() => toggleSort('assignmentCompletion')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Assignments <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5 text-right">
                    <button type="button" onClick={() => toggleSort('engagementScore')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Engagement <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5">Certification</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageItems.map((l) => {
                  const prog = programMap.get(l.programId)
                  const coh = cohortMap.get(l.cohortId)
                  return (
                    <tr key={l.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5">
                        <div className="font-semibold text-slate-900">{l.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {l.studentCode} · {l.email}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="text-slate-800">{prog?.code ?? '—'}</div>
                        {coh && (
                          <Link to={`/cohorts/${coh.id}`} className="text-[11px] font-medium text-blue-600 hover:underline">
                            {coh.code}
                          </Link>
                        )}
                      </td>
                      <td className="px-4 py-2.5 tabular-nums text-slate-600">{formatDate(l.enrolledAt)}</td>
                      <td
                        className={cn(
                          'px-4 py-2.5 text-right font-semibold tabular-nums',
                          l.attendanceRate < 70 ? 'text-red-600' : l.attendanceRate < 82 ? 'text-amber-600' : 'text-emerald-700'
                        )}
                      >
                        {l.attendanceRate}%
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{l.assignmentCompletion}%</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{l.engagementScore}</td>
                      <td className="px-4 py-2.5">
                        <CertStatusBadge status={l.certificationStatus} />
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge
                          variant={
                            l.status === 'At Risk'
                              ? 'danger'
                              : l.status === 'Completed'
                              ? 'success'
                              : l.status === 'Deferred'
                              ? 'neutral'
                              : 'default'
                          }
                          dot
                        >
                          {l.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-0.5">
                          <Button variant="ghost" size="icon" title="Edit learner" onClick={() => openEdit(l)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Delete learner"
                            className="text-slate-400 hover:text-red-600"
                            onClick={() => setDeleting(l)}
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

          {/* Pagination */}
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 text-xs text-slate-600">
            <span className="tabular-nums">
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of{' '}
              {filtered.length.toLocaleString()} learners
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </Button>
              <span className="px-2 font-medium tabular-nums">
                Page {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Add / Edit Learner Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit Learner · ${editing.studentCode}` : 'Enroll New Learner'}</DialogTitle>
            <DialogDescription>
              Assign cohort allocation and maintain attendance, assignments, and certification status.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="lrn-name">Full Name *</Label>
                <Input
                  id="lrn-name"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Jordan Rivera"
                />
                {errors.name && <p className="text-[11px] text-red-600">{errors.name}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="lrn-code">Student ID</Label>
                <Input
                  id="lrn-code"
                  value={form.studentCode}
                  onChange={(e) => setForm((f) => ({ ...f, studentCode: e.target.value }))}
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="lrn-email">Email *</Label>
                <Input
                  id="lrn-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="jordan.rivera@learners.uniflow.edu"
                />
                {errors.email && <p className="text-[11px] text-red-600">{errors.email}</p>}
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="lrn-cohort">Cohort Allocation *</Label>
                <NativeSelect
                  id="lrn-cohort"
                  value={form.cohortId}
                  onChange={(e) => setForm((f) => ({ ...f, cohortId: e.target.value }))}
                >
                  {data.cohorts.map((c) => {
                    const p = programMap.get(c.programId)
                    return (
                      <option key={c.id} value={c.id}>
                        {c.code} — {p?.name ?? ''}
                      </option>
                    )
                  })}
                </NativeSelect>
                {errors.cohortId && <p className="text-[11px] text-red-600">{errors.cohortId}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="lrn-att">Attendance (%)</Label>
                <Input
                  id="lrn-att"
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  value={form.attendanceRate}
                  onChange={(e) => setForm((f) => ({ ...f, attendanceRate: Number(e.target.value) }))}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="lrn-asg">Assignments (%)</Label>
                <Input
                  id="lrn-asg"
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  value={form.assignmentCompletion}
                  onChange={(e) => setForm((f) => ({ ...f, assignmentCompletion: Number(e.target.value) }))}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="lrn-cert">Certification Status</Label>
                <NativeSelect
                  id="lrn-cert"
                  value={form.certificationStatus}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, certificationStatus: e.target.value as LearnerCertStatus }))
                  }
                >
                  <option value="In Progress">In Progress</option>
                  <option value="Pending Review">Pending Review</option>
                  <option value="Eligible">Eligible</option>
                  <option value="Certified">Certified</option>
                  <option value="At Risk">At Risk</option>
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="lrn-status">Enrolment Status</Label>
                <NativeSelect
                  id="lrn-status"
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as LearnerStatus }))}
                >
                  <option value="Active">Active</option>
                  <option value="At Risk">At Risk</option>
                  <option value="Completed">Completed</option>
                  <option value="Deferred">Deferred</option>
                </NativeSelect>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editing ? 'Save Learner' : 'Enroll Learner'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Remove ${deleting?.name}?`}
        description="This removes the learner record from the cohort and updates program enrolment totals."
        confirmLabel="Remove Learner"
        onConfirm={() => {
          if (deleting) {
            deleteLearner(deleting.id)
            toast('Learner removed', { description: `${deleting.name} removed.`, variant: 'info' })
            setDeleting(null)
          }
        }}
      />
    </div>
  )
}
