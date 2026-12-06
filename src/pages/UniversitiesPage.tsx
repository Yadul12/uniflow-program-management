import * as React from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpDown,
  Building2,
  Calendar,
  ExternalLink,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { useUniFlow } from '@/store/UniFlowContext'
import type { PartnershipStatus, University } from '@/types/uniflow'
import { daysUntil, formatDate, toISODate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input, Label, NativeSelect, Textarea } from '@/components/ui/input'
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
import { HealthBadge, PartnershipBadge } from '@/components/shared/StatusBadge'

type SortKey = 'name' | 'partnershipStatus' | 'programs' | 'learners' | 'partnershipStartDate' | 'renewalDate'

const EMPTY_FORM: Omit<University, 'id'> = {
  name: '',
  partnershipStatus: 'Active',
  contactPerson: '',
  email: '',
  phone: '',
  location: '',
  tier: 'Strategic',
  partnershipStartDate: toISODate(new Date()),
  renewalDate: toISODate(new Date(Date.now() + 365 * 86400000)),
  notes: '',
}

export function UniversitiesPage() {
  const { data, healthByProgram, addUniversity, updateUniversity, deleteUniversity } = useUniFlow()
  const { toast } = useToast()

  const [search, setSearch] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState<string>('all')
  const [sortKey, setSortKey] = React.useState<SortKey>('name')
  const [sortAsc, setSortAsc] = React.useState(true)

  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<University | null>(null)
  const [form, setForm] = React.useState<Omit<University, 'id'>>(EMPTY_FORM)
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  const [inspecting, setInspecting] = React.useState<University | null>(null)
  const [deleting, setDeleting] = React.useState<University | null>(null)

  const enriched = React.useMemo(() => {
    return data.universities.map((u) => {
      const programs = data.programs.filter((p) => p.universityId === u.id)
      const progIds = new Set(programs.map((p) => p.id))
      const learnersCount = data.learners.filter((l) => progIds.has(l.programId)).length
      const cohortsCount = data.cohorts.filter((c) => progIds.has(c.programId)).length
      return { ...u, programsCount: programs.length, learnersCount, cohortsCount, programs }
    })
  }, [data.universities, data.programs, data.learners, data.cohorts])

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return enriched
      .filter((u) => {
        if (statusFilter !== 'all' && u.partnershipStatus !== statusFilter) return false
        if (!q) return true
        return (
          u.name.toLowerCase().includes(q) ||
          u.contactPerson.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.location.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => {
        const dir = sortAsc ? 1 : -1
        if (sortKey === 'programs') return (a.programsCount - b.programsCount) * dir
        if (sortKey === 'learners') return (a.learnersCount - b.learnersCount) * dir
        return String(a[sortKey]).localeCompare(String(b[sortKey])) * dir
      })
  }, [enriched, search, statusFilter, sortKey, sortAsc])

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((p) => !p)
    else {
      setSortKey(key)
      setSortAsc(true)
    }
  }

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setErrors({})
    setDialogOpen(true)
  }

  const openEdit = (u: University) => {
    setEditing(u)
    setForm({
      name: u.name,
      partnershipStatus: u.partnershipStatus,
      contactPerson: u.contactPerson,
      email: u.email,
      phone: u.phone,
      location: u.location,
      tier: u.tier,
      partnershipStartDate: u.partnershipStartDate,
      renewalDate: u.renewalDate,
      notes: u.notes ?? '',
    })
    setErrors({})
    setDialogOpen(true)
  }

  const validate = () => {
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = 'University name is required.'
    if (!form.contactPerson.trim()) next.contactPerson = 'Primary contact person is required.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid university email address.'
    if (!form.partnershipStartDate) next.partnershipStartDate = 'Start date is required.'
    if (!form.renewalDate) next.renewalDate = 'Renewal date is required.'
    if (form.partnershipStartDate && form.renewalDate && form.renewalDate < form.partnershipStartDate) {
      next.renewalDate = 'Renewal date must be after the partnership start date.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    if (editing) {
      updateUniversity(editing.id, form)
      toast('University updated', { description: `${form.name} partnership record saved.` })
    } else {
      addUniversity(form)
      toast('University added', { description: `${form.name} onboarded to partner directory.` })
    }
    setDialogOpen(false)
  }

  const totalLearners = enriched.reduce((s, u) => s + u.learnersCount, 0)
  const renewingSoon = enriched.filter((u) => daysUntil(u.renewalDate) >= 0 && daysUntil(u.renewalDate) <= 60).length

  return (
    <div className="space-y-5">
      <PageHeader
        title="University Partnerships"
        description="Manage partner institutions, executive liaisons, renewal timelines, and academic portfolio footprint."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" />
            Add University
          </Button>
        }
      />

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Total Universities</div>
            <div className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">{data.universities.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Active Partnerships</div>
            <div className="mt-1 text-xl font-semibold text-emerald-700 tabular-nums">
              {data.universities.filter((u) => u.partnershipStatus === 'Active').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Renewals Due (≤ 60d)</div>
            <div className="mt-1 text-xl font-semibold text-amber-600 tabular-nums">{renewingSoon}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Partnered Learners</div>
            <div className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">{totalLearners.toLocaleString()}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by university name, contact, email, or city..."
            className="h-9 pl-8 text-xs"
          />
        </div>
        <NativeSelect
          aria-label="Filter partnership status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 w-44 text-xs"
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Renewal Due">Renewal Due</option>
          <option value="Onboarding">Onboarding</option>
          <option value="Paused">Paused</option>
        </NativeSelect>
      </div>

      {/* University Directory Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-5 w-5" />}
          title="No universities match your filters"
          description="Try clearing your search or onboard a new university partner."
          action={
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-3.5 w-3.5" /> Add University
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
                    <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      University <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5">
                    <button type="button" onClick={() => toggleSort('partnershipStatus')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Status <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5">Contact Person</th>
                  <th className="px-4 py-2.5">Email</th>
                  <th className="px-4 py-2.5 text-right">
                    <button type="button" onClick={() => toggleSort('programs')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Programs <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5 text-right">
                    <button type="button" onClick={() => toggleSort('learners')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Learners <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5">
                    <button type="button" onClick={() => toggleSort('partnershipStartDate')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Start Date <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5">
                    <button type="button" onClick={() => toggleSort('renewalDate')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Renewal Date <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((u) => {
                  const renewalDays = daysUntil(u.renewalDate)
                  return (
                    <tr key={u.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setInspecting(u)}
                          className="text-left group"
                        >
                          <div className="font-semibold text-slate-900 group-hover:text-blue-600">{u.name}</div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {u.location || 'Global'} · {u.tier} Tier
                          </div>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <PartnershipBadge status={u.partnershipStatus} />
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">{u.contactPerson}</td>
                      <td className="px-4 py-3 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums">
                        {u.programsCount}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums">
                        {u.learnersCount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums">{formatDate(u.partnershipStartDate)}</td>
                      <td className="px-4 py-3">
                        <div className="text-slate-700 tabular-nums">{formatDate(u.renewalDate)}</div>
                        {renewalDays >= 0 && renewalDays <= 60 && (
                          <div className="text-[10px] font-medium text-amber-600">Due in {renewalDays} days</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button variant="ghost" size="icon" title="Edit university" onClick={() => openEdit(u)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Delete university"
                            className="text-slate-400 hover:text-red-600"
                            onClick={() => setDeleting(u)}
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

      {/* Create / Edit University Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit University Partnership' : 'Add Partner University'}</DialogTitle>
            <DialogDescription>
              Maintain executive contact details, agreement tier, and partnership renewal dates.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="univ-name">University Name *</Label>
                <Input
                  id="univ-name"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g., Cambridge School of Engineering"
                />
                {errors.name && <p className="text-[11px] text-red-600">{errors.name}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="univ-status">Partnership Status</Label>
                <NativeSelect
                  id="univ-status"
                  value={form.partnershipStatus}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, partnershipStatus: e.target.value as PartnershipStatus }))
                  }
                >
                  <option value="Active">Active</option>
                  <option value="Onboarding">Onboarding</option>
                  <option value="Renewal Due">Renewal Due</option>
                  <option value="Paused">Paused</option>
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="univ-tier">Partnership Tier</Label>
                <NativeSelect
                  id="univ-tier"
                  value={form.tier}
                  onChange={(e) => setForm((f) => ({ ...f, tier: e.target.value as University['tier'] }))}
                >
                  <option value="Strategic">Strategic</option>
                  <option value="Premier">Premier</option>
                  <option value="Standard">Standard</option>
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="univ-contact">Contact Person *</Label>
                <Input
                  id="univ-contact"
                  value={form.contactPerson}
                  onChange={(e) => setForm((f) => ({ ...f, contactPerson: e.target.value }))}
                  placeholder="Dr. Eleanor Vance"
                />
                {errors.contactPerson && <p className="text-[11px] text-red-600">{errors.contactPerson}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="univ-email">Contact Email *</Label>
                <Input
                  id="univ-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="dean@university.edu"
                />
                {errors.email && <p className="text-[11px] text-red-600">{errors.email}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="univ-phone">Phone</Label>
                <Input
                  id="univ-phone"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+1 (617) 555-0194"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="univ-location">Location</Label>
                <Input
                  id="univ-location"
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  placeholder="Boston, MA"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="univ-start">Partnership Start Date *</Label>
                <Input
                  id="univ-start"
                  type="date"
                  value={form.partnershipStartDate}
                  onChange={(e) => setForm((f) => ({ ...f, partnershipStartDate: e.target.value }))}
                />
                {errors.partnershipStartDate && (
                  <p className="text-[11px] text-red-600">{errors.partnershipStartDate}</p>
                )}
              </div>

              <div className="space-y-1">
                <Label htmlFor="univ-renewal">Renewal Date *</Label>
                <Input
                  id="univ-renewal"
                  type="date"
                  value={form.renewalDate}
                  onChange={(e) => setForm((f) => ({ ...f, renewalDate: e.target.value }))}
                />
                {errors.renewalDate && <p className="text-[11px] text-red-600">{errors.renewalDate}</p>}
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="univ-notes">Governance Notes</Label>
                <Textarea
                  id="univ-notes"
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Academic senate review cadence, accreditation notes, renewal terms..."
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editing ? 'Save Changes' : 'Create University'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Inspect University Detail Modal */}
      <Dialog open={Boolean(inspecting)} onOpenChange={(o) => !o && setInspecting(null)}>
        <DialogContent className="max-w-2xl">
          {inspecting && (() => {
            const detail = enriched.find((u) => u.id === inspecting.id)
            if (!detail) return null
            return (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-2">
                    <DialogTitle>{detail.name}</DialogTitle>
                    <PartnershipBadge status={detail.partnershipStatus} />
                  </div>
                  <DialogDescription>
                    {detail.tier} Tier Partner · {detail.programsCount} Programs · {detail.learnersCount} Enrolled Learners
                  </DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-1 gap-3 rounded-md border border-slate-200 bg-slate-50/70 p-3.5 text-xs sm:grid-cols-2">
                  <div className="flex items-center gap-2 text-slate-700">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    <span>{detail.contactPerson} ({detail.email})</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    <span>{detail.phone || 'Not provided'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    <span>{detail.location || 'Global'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      {formatDate(detail.partnershipStartDate)} → {formatDate(detail.renewalDate)}
                    </span>
                  </div>
                </div>
                {detail.notes && <p className="text-xs leading-relaxed text-slate-600">{detail.notes}</p>}

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-slate-900">
                      Active Programs ({detail.programs.length})
                    </h4>
                    <Badge variant="neutral">{detail.cohortsCount} cohorts</Badge>
                  </div>
                  {detail.programs.length === 0 ? (
                    <p className="text-xs text-slate-500">No programs currently linked to this university.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {detail.programs.map((p) => {
                        const h = healthByProgram[p.id]
                        return (
                          <Link
                            key={p.id}
                            to={`/programs/${p.id}`}
                            onClick={() => setInspecting(null)}
                            className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-xs hover:border-blue-300 hover:bg-slate-50"
                          >
                            <div>
                              <div className="font-medium text-slate-900">{p.name}</div>
                              <div className="text-[11px] text-slate-500">
                                {p.code} · PM: {p.programManager} · {h?.metrics.learnerCount ?? 0} learners
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {h && <HealthBadge status={h.status} score={h.score} />}
                              <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                            </div>
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </div>

                <DialogFooter>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const target = detail
                      setInspecting(null)
                      openEdit(target)
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit Partner
                  </Button>
                  <Button size="sm" onClick={() => setInspecting(null)}>
                    Close
                  </Button>
                </DialogFooter>
              </>
            )
          })()}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description="Removing this university will also delete its associated programs, cohorts, and scheduled events from the workspace. This cannot be undone."
        confirmLabel="Delete University"
        onConfirm={() => {
          if (deleting) {
            deleteUniversity(deleting.id)
            toast('University removed', { description: `${deleting.name} has been deleted.`, variant: 'info' })
            setDeleting(null)
          }
        }}
      />
    </div>
  )
}
