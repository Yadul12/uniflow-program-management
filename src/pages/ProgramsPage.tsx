import * as React from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpDown,
  BookOpen,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { useUniFlow } from '@/store/UniFlowContext'
import { PROGRAM_MANAGERS } from '@/data/seedData'
import type { DeliveryStatus, HealthClassification, Program } from '@/types/uniflow'
import { addDays, formatDate, toISODate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input, Label, NativeSelect, Textarea } from '@/components/ui/input'
import { EmptyState, PageHeader, Progress } from '@/components/ui/feedback'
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
import { DeliveryBadge, HealthBadge } from '@/components/shared/StatusBadge'

const CATEGORIES = [
  'Data & AI',
  'Cloud Engineering',
  'FinTech',
  'Cybersecurity',
  'Product Management',
  'Healthcare Analytics',
  'Executive Leadership',
]

type SortKey = 'name' | 'university' | 'enrollment' | 'completionProgress' | 'healthScore'

export function ProgramsPage() {
  const { data, healthByProgram, addProgram, updateProgram, deleteProgram } = useUniFlow()
  const { toast } = useToast()

  const [viewMode, setViewMode] = React.useState<'table' | 'grid'>('table')
  const [search, setSearch] = React.useState('')
  const [univFilter, setUnivFilter] = React.useState('all')
  const [categoryFilter, setCategoryFilter] = React.useState('all')
  const [healthFilter, setHealthFilter] = React.useState<'all' | HealthClassification>('all')
  const [sortKey, setSortKey] = React.useState<SortKey>('healthScore')
  const [sortAsc, setSortAsc] = React.useState(true)

  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Program | null>(null)
  const [deleting, setDeleting] = React.useState<Program | null>(null)
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  const defaultForm = React.useCallback((): Omit<Program, 'id'> => {
    const today = new Date()
    return {
      code: '',
      name: '',
      universityId: data.universities[0]?.id ?? '',
      category: CATEGORIES[0],
      programManager: PROGRAM_MANAGERS[0],
      startDate: toISODate(today),
      endDate: toISODate(addDays(today, 180)),
      certificationDeadline: toISODate(addDays(today, 170)),
      enrollmentTarget: 80,
      deliveryStatus: 'Enrolling',
      completionProgress: 0,
      description: '',
    }
  }, [data.universities])

  const [form, setForm] = React.useState<Omit<Program, 'id'>>(defaultForm)

  const enriched = React.useMemo(() => {
    return data.programs.map((p) => {
      const university = data.universities.find((u) => u.id === p.universityId)
      const health = healthByProgram[p.id]
      return {
        ...p,
        universityName: university?.name ?? 'Unknown',
        actualEnrollment: health?.metrics.learnerCount ?? 0,
        cohortsCount: health?.metrics.cohortCount ?? 0,
        healthStatus: health?.status ?? 'Healthy',
        healthScore: health?.score ?? 100,
        topReason: health?.reasons[0] ?? '',
      }
    })
  }, [data.programs, data.universities, healthByProgram])

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return enriched
      .filter((p) => {
        if (univFilter !== 'all' && p.universityId !== univFilter) return false
        if (categoryFilter !== 'all' && p.category !== categoryFilter) return false
        if (healthFilter !== 'all' && p.healthStatus !== healthFilter) return false
        if (!q) return true
        return (
          p.name.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.universityName.toLowerCase().includes(q) ||
          p.programManager.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => {
        const dir = sortAsc ? 1 : -1
        if (sortKey === 'enrollment') return (a.actualEnrollment - b.actualEnrollment) * dir
        if (sortKey === 'completionProgress') return (a.completionProgress - b.completionProgress) * dir
        if (sortKey === 'healthScore') return (a.healthScore - b.healthScore) * dir
        if (sortKey === 'university') return a.universityName.localeCompare(b.universityName) * dir
        return a.name.localeCompare(b.name) * dir
      })
  }, [enriched, search, univFilter, categoryFilter, healthFilter, sortKey, sortAsc])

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

  const openEdit = (p: Program) => {
    setEditing(p)
    setForm({
      code: p.code,
      name: p.name,
      universityId: p.universityId,
      category: p.category,
      programManager: p.programManager,
      startDate: p.startDate,
      endDate: p.endDate,
      certificationDeadline: p.certificationDeadline,
      enrollmentTarget: p.enrollmentTarget,
      deliveryStatus: p.deliveryStatus,
      completionProgress: p.completionProgress,
      description: p.description,
    })
    setErrors({})
    setDialogOpen(true)
  }

  const validate = () => {
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = 'Program name is required.'
    if (!form.code.trim()) next.code = 'Program code is required (e.g., NB-DS-26).'
    if (!form.universityId) next.universityId = 'Select a partner university.'
    if (form.enrollmentTarget <= 0) next.enrollmentTarget = 'Target must be greater than 0.'
    if (form.endDate < form.startDate) next.endDate = 'End date must be after start date.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    if (editing) {
      updateProgram(editing.id, form)
      toast('Program updated', { description: `${form.name} details updated.` })
    } else {
      addProgram(form)
      toast('Program created', { description: `${form.name} added to portfolio.` })
    }
    setDialogOpen(false)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Program Portfolio"
        description="Monitor academic delivery progress, enrolment targets, cohort distribution, and real-time program health."
        actions={
          <>
            <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`rounded px-2 py-1 text-xs ${
                  viewMode === 'table' ? 'bg-slate-100 font-medium text-slate-900' : 'text-slate-500'
                }`}
                aria-label="Table view"
              >
                <List className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`rounded px-2 py-1 text-xs ${
                  viewMode === 'grid' ? 'bg-slate-100 font-medium text-slate-900' : 'text-slate-500'
                }`}
                aria-label="Card grid view"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
            </div>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-3.5 w-3.5" />
              Create Program
            </Button>
          </>
        }
      />

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-slate-200 bg-white p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search programs, codes, managers..."
            className="h-9 pl-8 text-xs"
          />
        </div>
        <NativeSelect
          value={univFilter}
          onChange={(e) => setUnivFilter(e.target.value)}
          className="h-9 w-48 text-xs"
        >
          <option value="all">All Universities</option>
          {data.universities.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-9 w-44 text-xs"
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          value={healthFilter}
          onChange={(e) => setHealthFilter(e.target.value as 'all' | HealthClassification)}
          className="h-9 w-40 text-xs"
        >
          <option value="all">All Health States</option>
          <option value="Healthy">Healthy</option>
          <option value="Needs Attention">Needs Attention</option>
          <option value="Critical">Critical</option>
        </NativeSelect>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="No matching programs"
          description="Adjust your filters or create a new university-partnered program."
          action={
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-3.5 w-3.5" /> Create Program
            </Button>
          }
        />
      ) : viewMode === 'table' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">
                    <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Program <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5">
                    <button type="button" onClick={() => toggleSort('university')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      University <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5">Manager</th>
                  <th className="px-4 py-2.5">Dates</th>
                  <th className="px-4 py-2.5">
                    <button type="button" onClick={() => toggleSort('enrollment')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Enrolment <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5 text-center">Cohorts</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">
                    <button type="button" onClick={() => toggleSort('completionProgress')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Progress <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5">
                    <button type="button" onClick={() => toggleSort('healthScore')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Health <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => {
                  const fillPct = Math.min(100, Math.round((p.actualEnrollment / p.enrollmentTarget) * 100))
                  return (
                    <tr key={p.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <Link to={`/programs/${p.id}`} className="group block">
                          <div className="font-semibold text-slate-900 group-hover:text-blue-600">{p.name}</div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {p.code} · {p.category}
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{p.universityName}</td>
                      <td className="px-4 py-3 text-slate-700">{p.programManager}</td>
                      <td className="px-4 py-3 text-[11px] text-slate-600 tabular-nums">
                        <div>{formatDate(p.startDate)}</div>
                        <div className="text-slate-400">→ {formatDate(p.endDate)}</div>
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        <div className="font-semibold text-slate-900">
                          {p.actualEnrollment} / {p.enrollmentTarget}
                        </div>
                        <div className="text-[10px] text-slate-500">{fillPct}% filled</div>
                      </td>
                      <td className="px-4 py-3 text-center font-semibold text-slate-800 tabular-nums">
                        {p.cohortsCount}
                      </td>
                      <td className="px-4 py-3">
                        <DeliveryBadge status={p.deliveryStatus} />
                      </td>
                      <td className="px-4 py-3 w-32">
                        <div className="flex items-center gap-2">
                          <Progress value={p.completionProgress} indicatorClassName="bg-blue-600" />
                          <span className="w-8 text-right text-[11px] font-medium text-slate-700 tabular-nums">
                            {p.completionProgress}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <HealthBadge status={p.healthStatus} score={p.healthScore} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button variant="ghost" size="icon" title="Edit program" onClick={() => openEdit(p)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Delete program"
                            className="text-slate-400 hover:text-red-600"
                            onClick={() => setDeleting(p)}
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
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => (
            <Card key={p.id} className="flex flex-col justify-between transition-colors hover:border-blue-300">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-medium text-slate-400">{p.code} · {p.category}</span>
                    <Link to={`/programs/${p.id}`} className="mt-0.5 block text-sm font-semibold text-slate-900 hover:text-blue-600">
                      {p.name}
                    </Link>
                    <p className="text-xs text-slate-500">{p.universityName}</p>
                  </div>
                  <HealthBadge status={p.healthStatus} score={p.healthScore} />
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-md border border-slate-100 bg-slate-50/70 p-2.5 text-center">
                  <div>
                    <div className="text-[10px] text-slate-500">Learners</div>
                    <div className="text-xs font-semibold text-slate-900 tabular-nums">
                      {p.actualEnrollment}/{p.enrollmentTarget}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Cohorts</div>
                    <div className="text-xs font-semibold text-slate-900 tabular-nums">{p.cohortsCount}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Progress</div>
                    <div className="text-xs font-semibold text-slate-900 tabular-nums">{p.completionProgress}%</div>
                  </div>
                </div>

                <p className="line-clamp-2 text-[11px] text-slate-600">{p.topReason}</p>

                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
                  <DeliveryBadge status={p.deliveryStatus} />
                  <Link
                    to={`/programs/${p.id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                  >
                    Open Overview <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Program Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Program' : 'Create University Program'}</DialogTitle>
            <DialogDescription>
              Configure academic delivery dates, enrolment targets, and assigned Program Manager.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="prog-name">Program Name *</Label>
                <Input
                  id="prog-name"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g., Executive Certificate in Generative AI Systems"
                />
                {errors.name && <p className="text-[11px] text-red-600">{errors.name}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="prog-code">Program Code *</Label>
                <Input
                  id="prog-code"
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                  placeholder="NB-GENAI-26"
                />
                {errors.code && <p className="text-[11px] text-red-600">{errors.code}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="prog-univ">Partner University *</Label>
                <NativeSelect
                  id="prog-univ"
                  value={form.universityId}
                  onChange={(e) => setForm((f) => ({ ...f, universityId: e.target.value }))}
                >
                  {data.universities.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </NativeSelect>
                {errors.universityId && <p className="text-[11px] text-red-600">{errors.universityId}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="prog-cat">Category</Label>
                <NativeSelect
                  id="prog-cat"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="prog-pm">Program Manager</Label>
                <NativeSelect
                  id="prog-pm"
                  value={form.programManager}
                  onChange={(e) => setForm((f) => ({ ...f, programManager: e.target.value }))}
                >
                  {PROGRAM_MANAGERS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="prog-start">Start Date</Label>
                <Input
                  id="prog-start"
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="prog-end">End Date</Label>
                <Input
                  id="prog-end"
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                />
                {errors.endDate && <p className="text-[11px] text-red-600">{errors.endDate}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="prog-cert">Certification Deadline</Label>
                <Input
                  id="prog-cert"
                  type="date"
                  value={form.certificationDeadline}
                  onChange={(e) => setForm((f) => ({ ...f, certificationDeadline: e.target.value }))}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="prog-target">Enrolment Target *</Label>
                <Input
                  id="prog-target"
                  type="number"
                  min={1}
                  value={form.enrollmentTarget}
                  onChange={(e) => setForm((f) => ({ ...f, enrollmentTarget: Number(e.target.value) }))}
                />
                {errors.enrollmentTarget && <p className="text-[11px] text-red-600">{errors.enrollmentTarget}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="prog-status">Delivery Status</Label>
                <NativeSelect
                  id="prog-status"
                  value={form.deliveryStatus}
                  onChange={(e) => setForm((f) => ({ ...f, deliveryStatus: e.target.value as DeliveryStatus }))}
                >
                  <option value="Active">Active</option>
                  <option value="Enrolling">Enrolling</option>
                  <option value="At Risk">At Risk</option>
                  <option value="Completed">Completed</option>
                  <option value="On Hold">On Hold</option>
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="prog-progress">Completion Progress (%)</Label>
                <Input
                  id="prog-progress"
                  type="number"
                  min={0}
                  max={100}
                  value={form.completionProgress}
                  onChange={(e) => setForm((f) => ({ ...f, completionProgress: Number(e.target.value) }))}
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="prog-desc">Program Overview</Label>
                <Textarea
                  id="prog-desc"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Curriculum scope, delivery cadence, and university credential details..."
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editing ? 'Save Changes' : 'Create Program'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description="This removes the program along with its cohorts, learners, and scheduled calendar events."
        confirmLabel="Delete Program"
        onConfirm={() => {
          if (deleting) {
            deleteProgram(deleting.id)
            toast('Program deleted', { description: `${deleting.name} removed from portfolio.`, variant: 'info' })
            setDeleting(null)
          }
        }}
      />
    </div>
  )
}
