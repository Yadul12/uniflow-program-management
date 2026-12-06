import * as React from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpDown,
  GraduationCap,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  Trash2,
  UserPlus,
} from 'lucide-react'
import { useUniFlow } from '@/store/UniFlowContext'
import { computeCohortMetrics } from '@/lib/healthEngine'
import type { Cohort, CohortCertificationStatus, CohortStatus } from '@/types/uniflow'
import { addDays, cn, formatDate, toISODate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, Label, NativeSelect } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { EmptyState, PageHeader, Progress } from '@/components/ui/feedback'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/primitives'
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
import { CertStatusBadge, CohortStatusBadge } from '@/components/shared/StatusBadge'

type SortKey = 'code' | 'learners' | 'attendance' | 'assignments' | 'progress'

export function CohortsPage() {
  const {
    data,
    addCohort,
    updateCohort,
    deleteCohort,
    allocateLearnersToCohort,
    adjustCohortAttendance,
  } = useUniFlow()
  const { toast } = useToast()

  const [search, setSearch] = React.useState('')
  const [programFilter, setProgramFilter] = React.useState('all')
  const [statusFilter, setStatusFilter] = React.useState('all')
  const [sortKey, setSortKey] = React.useState<SortKey>('attendance')
  const [sortAsc, setSortAsc] = React.useState(true)

  // Faculty search
  const [facSearch, setFacSearch] = React.useState('')
  const [facUnivFilter, setFacUnivFilter] = React.useState('all')

  // Create / Edit Cohort Modal
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Cohort | null>(null)
  const [deleting, setDeleting] = React.useState<Cohort | null>(null)
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  const defaultForm = React.useCallback((): Omit<Cohort, 'id'> => {
    const today = new Date()
    return {
      code: '',
      name: '',
      programId: data.programs[0]?.id ?? '',
      leadFacultyId: data.faculty[0]?.id ?? '',
      supportFacultyIds: [],
      startDate: toISODate(today),
      endDate: toISODate(addDays(today, 150)),
      certificationDate: toISODate(addDays(today, 140)),
      capacity: 45,
      status: 'Active',
      progress: 0,
      certificationStatus: 'Not Started',
    }
  }, [data.programs, data.faculty])

  const [form, setForm] = React.useState<Omit<Cohort, 'id'>>(defaultForm)

  // Allocate Learners Modal
  const [allocCohort, setAllocCohort] = React.useState<Cohort | null>(null)
  const [allocSearch, setAllocSearch] = React.useState('')
  const [selectedLearnerIds, setSelectedLearnerIds] = React.useState<Set<string>>(new Set())

  // Update Attendance Modal
  const [attCohort, setAttCohort] = React.useState<Cohort | null>(null)
  const [targetAtt, setTargetAtt] = React.useState(82)
  const [targetAsg, setTargetAsg] = React.useState(82)

  const enrichedCohorts = React.useMemo(() => {
    return data.cohorts.map((c) => {
      const program = data.programs.find((p) => p.id === c.programId)
      const university = data.universities.find((u) => u.id === program?.universityId)
      const lead = data.faculty.find((f) => f.id === c.leadFacultyId)
      const metrics = computeCohortMetrics(c.id, data.learners)
      return {
        ...c,
        programName: program?.name ?? 'Unknown',
        programCode: program?.code ?? '',
        universityName: university?.name ?? '',
        leadFacultyName: lead?.name ?? 'Unassigned',
        metrics,
      }
    })
  }, [data.cohorts, data.programs, data.universities, data.faculty, data.learners])

  const filteredCohorts = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return enrichedCohorts
      .filter((c) => {
        if (programFilter !== 'all' && c.programId !== programFilter) return false
        if (statusFilter !== 'all' && c.status !== statusFilter) return false
        if (!q) return true
        return (
          c.code.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.programName.toLowerCase().includes(q) ||
          c.leadFacultyName.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => {
        const dir = sortAsc ? 1 : -1
        if (sortKey === 'learners') return (a.metrics.learnerCount - b.metrics.learnerCount) * dir
        if (sortKey === 'attendance') return (a.metrics.avgAttendance - b.metrics.avgAttendance) * dir
        if (sortKey === 'assignments')
          return (a.metrics.avgAssignmentCompletion - b.metrics.avgAssignmentCompletion) * dir
        if (sortKey === 'progress') return (a.progress - b.progress) * dir
        return a.code.localeCompare(b.code) * dir
      })
  }, [enrichedCohorts, search, programFilter, statusFilter, sortKey, sortAsc])

  const filteredFaculty = React.useMemo(() => {
    const q = facSearch.trim().toLowerCase()
    return data.faculty.filter((f) => {
      if (facUnivFilter !== 'all' && f.universityId !== facUnivFilter) return false
      if (!q) return true
      return (
        f.name.toLowerCase().includes(q) ||
        f.department.toLowerCase().includes(q) ||
        f.specialization.toLowerCase().includes(q) ||
        f.email.toLowerCase().includes(q)
      )
    })
  }, [data.faculty, facSearch, facUnivFilter])

  const candidateLearners = React.useMemo(() => {
    if (!allocCohort) return []
    const q = allocSearch.trim().toLowerCase()
    return data.learners
      .filter((l) => l.cohortId !== allocCohort.id)
      .filter((l) => !q || l.name.toLowerCase().includes(q) || l.studentCode.toLowerCase().includes(q))
      .slice(0, 60)
  }, [allocCohort, allocSearch, data.learners])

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

  const openEdit = (c: Cohort) => {
    setEditing(c)
    setForm({
      code: c.code,
      name: c.name,
      programId: c.programId,
      leadFacultyId: c.leadFacultyId,
      supportFacultyIds: c.supportFacultyIds,
      startDate: c.startDate,
      endDate: c.endDate,
      certificationDate: c.certificationDate,
      capacity: c.capacity,
      status: c.status,
      progress: c.progress,
      certificationStatus: c.certificationStatus,
    })
    setErrors({})
    setDialogOpen(true)
  }

  const openAttendanceModal = (c: Cohort) => {
    const m = computeCohortMetrics(c.id, data.learners)
    setAttCohort(c)
    setTargetAtt(m.avgAttendance || 82)
    setTargetAsg(m.avgAssignmentCompletion || 80)
  }

  const openAllocateModal = (c: Cohort) => {
    setAllocCohort(c)
    setAllocSearch('')
    setSelectedLearnerIds(new Set())
  }

  const validate = () => {
    const next: Record<string, string> = {}
    if (!form.code.trim()) next.code = 'Cohort code is required (e.g., AIML-2026-C).'
    if (!form.name.trim()) next.name = 'Cohort name is required.'
    if (!form.programId) next.programId = 'Select a parent program.'
    if (form.capacity < 1) next.capacity = 'Capacity must be at least 1.'
    if (form.endDate < form.startDate) next.endDate = 'End date must be after start date.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    if (editing) {
      updateCohort(editing.id, form)
      toast('Cohort updated', { description: `${form.code} settings saved.` })
    } else {
      addCohort(form)
      toast('Cohort created', { description: `${form.code} added and ready for learner allocation.` })
    }
    setDialogOpen(false)
  }

  const handleAllocateSubmit = () => {
    if (!allocCohort || selectedLearnerIds.size === 0) return
    allocateLearnersToCohort(Array.from(selectedLearnerIds), allocCohort.id)
    toast('Learners allocated', {
      description: `Allocated ${selectedLearnerIds.size} learner(s) to ${allocCohort.code}. Dashboard metrics updated.`,
    })
    setAllocCohort(null)
  }

  const handleAttendanceSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!attCohort) return
    adjustCohortAttendance(attCohort.id, targetAtt, targetAsg)
    toast('Cohort metrics updated', {
      description: `${attCohort.code} updated to ${targetAtt.toFixed(1)}% attendance. Program Health recalculated.`,
    })
    setAttCohort(null)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cohorts & Faculty Delivery"
        description="Manage active cohorts, learner seat allocations, lead faculty assignments, attendance tracking, and certification clearance."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" />
            Create Cohort
          </Button>
        }
      />

      <Tabs defaultValue="cohorts">
        <TabsList>
          <TabsTrigger value="cohorts">Active Cohorts ({data.cohorts.length})</TabsTrigger>
          <TabsTrigger value="faculty">Faculty Roster ({data.faculty.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="cohorts" className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-slate-200 bg-white p-3">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search cohort code, name, program, or lead faculty..."
                className="h-9 pl-8 text-xs"
              />
            </div>
            <NativeSelect
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              className="h-9 w-56 text-xs"
            >
              <option value="all">All Programs</option>
              {data.programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.name}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 w-36 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="Active">Active</option>
              <option value="At Risk">At Risk</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Completed">Completed</option>
            </NativeSelect>
          </div>

          {filteredCohorts.length === 0 ? (
            <EmptyState
              icon={<GraduationCap className="h-5 w-5" />}
              title="No cohorts found"
              description="Adjust your filters or create a new cohort for a program."
              action={
                <Button size="sm" onClick={openCreate}>
                  <Plus className="h-3.5 w-3.5" /> Create Cohort
                </Button>
              }
            />
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">
                        <button type="button" onClick={() => toggleSort('code')} className="inline-flex items-center gap-1 hover:text-slate-800">
                          Cohort <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-2.5">Lead Faculty</th>
                      <th className="px-4 py-2.5 text-right">
                        <button type="button" onClick={() => toggleSort('learners')} className="inline-flex items-center gap-1 hover:text-slate-800">
                          Learners <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-2.5">Academic Dates</th>
                      <th className="px-4 py-2.5 text-right">
                        <button type="button" onClick={() => toggleSort('attendance')} className="inline-flex items-center gap-1 hover:text-slate-800">
                          Attendance <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-2.5 text-right">
                        <button type="button" onClick={() => toggleSort('assignments')} className="inline-flex items-center gap-1 hover:text-slate-800">
                          Assignments <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-2.5">
                        <button type="button" onClick={() => toggleSort('progress')} className="inline-flex items-center gap-1 hover:text-slate-800">
                          Progress <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-2.5">Certification</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCohorts.map((c) => (
                      <tr key={c.id} className="transition-colors hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <Link to={`/cohorts/${c.id}`} className="font-semibold text-blue-600 hover:underline">
                            {c.code}
                          </Link>
                          <div className="text-[11px] font-medium text-slate-800">{c.name}</div>
                          <div className="text-[10px] text-slate-500">{c.programName}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{c.leadFacultyName}</td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                          {c.metrics.learnerCount} / {c.capacity}
                        </td>
                        <td className="px-4 py-3 text-[11px] tabular-nums text-slate-600">
                          <div>{formatDate(c.startDate)}</div>
                          <div className="text-slate-400">Cert: {formatDate(c.certificationDate)}</div>
                        </td>
                        <td
                          className={cn(
                            'px-4 py-3 text-right font-semibold tabular-nums',
                            c.metrics.avgAttendance < 72
                              ? 'text-red-600'
                              : c.metrics.avgAttendance < data.settings.attendanceTarget
                              ? 'text-amber-600'
                              : 'text-emerald-700'
                          )}
                        >
                          {c.metrics.avgAttendance}%
                        </td>
                        <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-700">
                          {c.metrics.avgAssignmentCompletion}%
                        </td>
                        <td className="px-4 py-3 w-28">
                          <div className="flex items-center gap-1.5">
                            <Progress value={c.progress} indicatorClassName="bg-blue-600" />
                            <span className="text-[11px] tabular-nums text-slate-600">{c.progress}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <CertStatusBadge status={c.certificationStatus} />
                        </td>
                        <td className="px-4 py-3">
                          <CohortStatusBadge status={c.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-0.5">
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Allocate learners"
                              onClick={() => openAllocateModal(c)}
                            >
                              <UserPlus className="h-3.5 w-3.5 text-blue-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Update attendance & assignments"
                              onClick={() => openAttendanceModal(c)}
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-600" />
                            </Button>
                            <Button variant="ghost" size="icon" title="Edit cohort" onClick={() => openEdit(c)}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Delete cohort"
                              className="text-slate-400 hover:text-red-600"
                              onClick={() => setDeleting(c)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </TabsContent>

        {/* Faculty Roster Tab (All 30 Faculty Members) */}
        <TabsContent value="faculty" className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-slate-200 bg-white p-3">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                value={facSearch}
                onChange={(e) => setFacSearch(e.target.value)}
                placeholder="Search faculty by name, department, or specialization..."
                className="h-9 pl-8 text-xs"
              />
            </div>
            <NativeSelect
              value={facUnivFilter}
              onChange={(e) => setFacUnivFilter(e.target.value)}
              className="h-9 w-52 text-xs"
            >
              <option value="all">All Partner Universities</option>
              {data.universities.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </NativeSelect>
          </div>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Faculty Member</th>
                    <th className="px-4 py-2.5">University</th>
                    <th className="px-4 py-2.5">Department & Specialization</th>
                    <th className="px-4 py-2.5">Assigned Cohorts</th>
                    <th className="px-4 py-2.5 text-right">Rating</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredFaculty.map((f) => {
                    const univ = data.universities.find((u) => u.id === f.universityId)
                    const assignedCohorts = data.cohorts.filter(
                      (c) => c.leadFacultyId === f.id || c.supportFacultyIds.includes(f.id)
                    )
                    return (
                      <tr key={f.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5">
                          <div className="font-semibold text-slate-900">{f.name}</div>
                          <div className="text-[11px] text-slate-500">{f.title} · {f.email}</div>
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">{univ?.name ?? '—'}</td>
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-slate-800">{f.department}</div>
                          <div className="text-[11px] text-slate-500">{f.specialization}</div>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-wrap gap-1">
                            {assignedCohorts.length === 0 ? (
                              <span className="text-slate-400">Available</span>
                            ) : (
                              assignedCohorts.map((c) => (
                                <Link key={c.id} to={`/cohorts/${c.id}`}>
                                  <Badge variant="outline" className="hover:border-blue-300">
                                    {c.code}
                                  </Badge>
                                </Link>
                              ))
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-slate-800">
                          <span className="inline-flex items-center gap-1">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            {f.rating}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge
                            variant={
                              f.status === 'Active' ? 'success' : f.status === 'Guest' ? 'default' : 'warning'
                            }
                            dot
                          >
                            {f.status}
                          </Badge>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create / Edit Cohort Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit Cohort ${editing.code}` : 'Create New Cohort'}</DialogTitle>
            <DialogDescription>
              Assign parent program, lead faculty instructor, academic timeline, and capacity.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="coh-code">Cohort Code *</Label>
                <Input
                  id="coh-code"
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                  placeholder="AIML-2026-C"
                />
                {errors.code && <p className="text-[11px] text-red-600">{errors.code}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="coh-program">Program *</Label>
                <NativeSelect
                  id="coh-program"
                  value={form.programId}
                  onChange={(e) => setForm((f) => ({ ...f, programId: e.target.value }))}
                >
                  {data.programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} · {p.name}
                    </option>
                  ))}
                </NativeSelect>
                {errors.programId && <p className="text-[11px] text-red-600">{errors.programId}</p>}
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="coh-name">Cohort Name *</Label>
                <Input
                  id="coh-name"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Applied AI — Winter Executive Cohort C"
                />
                {errors.name && <p className="text-[11px] text-red-600">{errors.name}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="coh-faculty">Lead Faculty</Label>
                <NativeSelect
                  id="coh-faculty"
                  value={form.leadFacultyId}
                  onChange={(e) => setForm((f) => ({ ...f, leadFacultyId: e.target.value }))}
                >
                  {data.faculty.map((fac) => (
                    <option key={fac.id} value={fac.id}>
                      {fac.name} ({fac.department})
                    </option>
                  ))}
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="coh-cap">Seat Capacity</Label>
                <Input
                  id="coh-cap"
                  type="number"
                  min={1}
                  value={form.capacity}
                  onChange={(e) => setForm((f) => ({ ...f, capacity: Number(e.target.value) }))}
                />
                {errors.capacity && <p className="text-[11px] text-red-600">{errors.capacity}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="coh-start">Start Date</Label>
                <Input
                  id="coh-start"
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="coh-end">End Date</Label>
                <Input
                  id="coh-end"
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                />
                {errors.endDate && <p className="text-[11px] text-red-600">{errors.endDate}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="coh-cert-date">Certification Date</Label>
                <Input
                  id="coh-cert-date"
                  type="date"
                  value={form.certificationDate}
                  onChange={(e) => setForm((f) => ({ ...f, certificationDate: e.target.value }))}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="coh-progress">Progress (%)</Label>
                <Input
                  id="coh-progress"
                  type="number"
                  min={0}
                  max={100}
                  value={form.progress}
                  onChange={(e) => setForm((f) => ({ ...f, progress: Number(e.target.value) }))}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="coh-status">Cohort Status</Label>
                <NativeSelect
                  id="coh-status"
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as CohortStatus }))}
                >
                  <option value="Active">Active</option>
                  <option value="Upcoming">Upcoming</option>
                  <option value="At Risk">At Risk</option>
                  <option value="Completed">Completed</option>
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="coh-cert-status">Certification Status</Label>
                <NativeSelect
                  id="coh-cert-status"
                  value={form.certificationStatus}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, certificationStatus: e.target.value as CohortCertificationStatus }))
                  }
                >
                  <option value="Not Started">Not Started</option>
                  <option value="In Review">In Review</option>
                  <option value="On Track">On Track</option>
                  <option value="At Risk">At Risk</option>
                  <option value="Completed">Completed</option>
                </NativeSelect>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editing ? 'Save Cohort' : 'Create Cohort'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Allocate Learners to Cohort Dialog */}
      <Dialog open={Boolean(allocCohort)} onOpenChange={(o) => !o && setAllocCohort(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Allocate Learners to {allocCohort?.code}</DialogTitle>
            <DialogDescription>
              Select learners to transfer or allocate into {allocCohort?.name}. Program enrolment counts update automatically.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                value={allocSearch}
                onChange={(e) => setAllocSearch(e.target.value)}
                placeholder="Filter learners by name or student code..."
                className="h-9 pl-8 text-xs"
              />
            </div>
            <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-md border border-slate-200">
              {candidateLearners.map((l) => {
                const checked = selectedLearnerIds.has(l.id)
                const curCohort = data.cohorts.find((c) => c.id === l.cohortId)
                return (
                  <label
                    key={l.id}
                    className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setSelectedLearnerIds((prev) => {
                            const next = new Set(prev)
                            if (e.target.checked) next.add(l.id)
                            else next.delete(l.id)
                            return next
                          })
                        }}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                      />
                      <div>
                        <div className="font-medium text-slate-900">{l.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {l.studentCode} · Current: {curCohort?.code ?? 'Unassigned'}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-500 tabular-nums">Att {l.attendanceRate}%</span>
                  </label>
                )
              })}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAllocCohort(null)}>
              Cancel
            </Button>
            <Button disabled={selectedLearnerIds.size === 0} onClick={handleAllocateSubmit}>
              Allocate {selectedLearnerIds.size || ''} Learner{selectedLearnerIds.size === 1 ? '' : 's'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Update Cohort Attendance & Assignments Dialog */}
      <Dialog open={Boolean(attCohort)} onOpenChange={(o) => !o && setAttCohort(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Update Attendance — {attCohort?.code}</DialogTitle>
            <DialogDescription>
              Record updated cohort attendance and assignment completion. Dashboard KPIs and the Program Health Engine recalculate live.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAttendanceSubmit} className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="att-range">Average Attendance (%)</Label>
                <span className="text-sm font-semibold text-blue-700 tabular-nums">{targetAtt.toFixed(1)}%</span>
              </div>
              <input
                id="att-range"
                type="range"
                min={45}
                max={99}
                step={0.5}
                value={targetAtt}
                onChange={(e) => setTargetAtt(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>45% (Critical)</span>
                <span>Target: {data.settings.attendanceTarget}%</span>
                <span>99%</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="asg-range">Assignment Completion (%)</Label>
                <span className="text-sm font-semibold text-teal-700 tabular-nums">{targetAsg.toFixed(1)}%</span>
              </div>
              <input
                id="asg-range"
                type="range"
                min={45}
                max={99}
                step={0.5}
                value={targetAsg}
                onChange={(e) => setTargetAsg(Number(e.target.value))}
                className="w-full accent-teal-600"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAttCohort(null)}>
                Cancel
              </Button>
              <Button type="submit">Apply Attendance Update</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete Cohort ${deleting?.code}?`}
        description="Deleting this cohort will remove its learner allocations and linked sessions."
        confirmLabel="Delete Cohort"
        onConfirm={() => {
          if (deleting) {
            deleteCohort(deleting.id)
            toast('Cohort deleted', { description: `${deleting.code} removed.`, variant: 'info' })
            setDeleting(null)
          }
        }}
      />
    </div>
  )
}
