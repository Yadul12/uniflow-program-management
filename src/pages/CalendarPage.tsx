import * as React from 'react'
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react'
import { useUniFlow } from '@/store/UniFlowContext'
import { detectEventConflicts } from '@/lib/healthEngine'
import type { AcademicEvent, AcademicEventType, EventStatus } from '@/types/uniflow'
import { addDays, cn, formatDate, toISODate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input, Label, NativeSelect, Textarea } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/ui/feedback'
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
  EVENT_TYPE_COLORS,
  EventStatusBadge,
  EventTypeBadge,
} from '@/components/shared/StatusBadge'

type CalendarView = 'month' | 'week' | 'day'

const ALL_EVENT_TYPES: AcademicEventType[] = [
  'Lecture',
  'Assignment',
  'Examination',
  'Faculty Session',
  'University Meeting',
  'Certification Deadline',
]

function startOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = d.getDay() // 0 Sun .. 6 Sat
  const diff = day === 0 ? -6 : 1 - day // Monday start
  d.setDate(d.getDate() + diff)
  return d
}

export function CalendarPage() {
  const { data, eventConflicts, addEvent, updateEvent, deleteEvent } = useUniFlow()
  const { toast } = useToast()

  const [view, setView] = React.useState<CalendarView>('month')
  const [cursorDate, setCursorDate] = React.useState<Date>(() => new Date())
  const [programFilter, setProgramFilter] = React.useState('all')
  const [activeTypes, setActiveTypes] = React.useState<Set<AcademicEventType>>(
    () => new Set(ALL_EVENT_TYPES)
  )

  // Modal state
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<AcademicEvent | null>(null)
  const [deleting, setDeleting] = React.useState<AcademicEvent | null>(null)
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  const defaultForm = React.useCallback(
    (dateOverride?: string): Omit<AcademicEvent, 'id'> => ({
      title: '',
      type: 'Lecture',
      programId: data.programs[0]?.id ?? '',
      cohortId: data.cohorts[0]?.id ?? '',
      facultyId: data.faculty[0]?.id ?? '',
      date: dateOverride ?? toISODate(cursorDate),
      startTime: '10:00',
      endTime: '12:00',
      status: 'Scheduled',
      location: 'Virtual Auditorium 1',
      notes: '',
    }),
    [cursorDate, data.programs, data.cohorts, data.faculty]
  )

  const [form, setForm] = React.useState<Omit<AcademicEvent, 'id'>>(() => defaultForm())

  const conflictIds = React.useMemo(() => {
    const s = new Set<string>()
    for (const c of eventConflicts) {
      s.add(c.eventId)
      s.add(c.conflictingEventId)
    }
    return s
  }, [eventConflicts])

  const filteredEvents = React.useMemo(() => {
    return data.events
      .filter((e) => {
        if (programFilter !== 'all' && e.programId !== programFilter) return false
        if (!activeTypes.has(e.type)) return false
        return true
      })
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
  }, [data.events, programFilter, activeTypes])

  const eventsByDate = React.useMemo(() => {
    const map = new Map<string, AcademicEvent[]>()
    for (const e of filteredEvents) {
      const list = map.get(e.date) ?? []
      list.push(e)
      map.set(e.date, list)
    }
    return map
  }, [filteredEvents])

  // Real-time conflict check while filling form
  const draftConflicts = React.useMemo(() => {
    if (!dialogOpen || !form.date || !form.startTime || !form.endTime) return []
    const candidate: AcademicEvent = {
      ...form,
      id: editing?.id ?? '__draft__',
    }
    return detectEventConflicts(data.events, candidate)
  }, [dialogOpen, form, editing, data.events])

  const toggleType = (t: AcademicEventType) => {
    setActiveTypes((prev) => {
      const next = new Set(prev)
      if (next.has(t)) next.delete(t)
      else next.add(t)
      return next
    })
  }

  const navigateCursor = (delta: number) => {
    setCursorDate((prev) => {
      const d = new Date(prev)
      if (view === 'month') d.setMonth(d.getMonth() + delta)
      else if (view === 'week') d.setDate(d.getDate() + delta * 7)
      else d.setDate(d.getDate() + delta)
      return d
    })
  }

  const openCreate = (dateOverride?: string) => {
    setEditing(null)
    setForm(defaultForm(dateOverride))
    setErrors({})
    setDialogOpen(true)
  }

  const openEdit = (evt: AcademicEvent) => {
    setEditing(evt)
    setForm({
      title: evt.title,
      type: evt.type,
      programId: evt.programId,
      cohortId: evt.cohortId ?? '',
      facultyId: evt.facultyId ?? '',
      date: evt.date,
      startTime: evt.startTime,
      endTime: evt.endTime,
      status: evt.status,
      location: evt.location,
      notes: evt.notes ?? '',
    })
    setErrors({})
    setDialogOpen(true)
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!form.title.trim()) nextErrors.title = 'Event title is required.'
    if (!form.programId) nextErrors.programId = 'Select a program.'
    if (!form.date) nextErrors.date = 'Date is required.'
    if (form.endTime <= form.startTime) nextErrors.endTime = 'End time must be after start time.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const payload: Omit<AcademicEvent, 'id'> = {
      ...form,
      cohortId: form.cohortId || undefined,
      facultyId: form.facultyId || undefined,
    }

    if (editing) {
      updateEvent(editing.id, payload)
      toast('Event updated', {
        description: `${payload.title} rescheduled to ${formatDate(payload.date)} (${payload.startTime}–${payload.endTime}).`,
      })
    } else {
      addEvent(payload)
      toast('Academic event scheduled', {
        description: `${payload.title} added on ${formatDate(payload.date)}.`,
      })
    }
    setDialogOpen(false)
  }

  // Month grid dates (42 days starting Monday of first week)
  const monthDays = React.useMemo(() => {
    const firstOfMonth = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), 1)
    const gridStart = startOfWeek(firstOfMonth)
    return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))
  }, [cursorDate])

  // Week grid dates (7 days Monday–Sunday)
  const weekDays = React.useMemo(() => {
    const monday = startOfWeek(cursorDate)
    return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  }, [cursorDate])

  const todayISO = toISODate(new Date())
  const headerRangeLabel = React.useMemo(() => {
    if (view === 'month') {
      return cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    }
    if (view === 'week') {
      const start = weekDays[0]
      const end = weekDays[6]
      return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
    }
    return cursorDate.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  }, [view, cursorDate, weekDays])

  const cohortsForFormProgram = data.cohorts.filter((c) => c.programId === form.programId)

  return (
    <div className="space-y-4">
      <PageHeader
        title="Academic Calendar"
        description="Coordinate lectures, examinations, faculty sessions, university meetings, and certification deadlines with automated conflict detection."
        actions={
          <Button size="sm" onClick={() => openCreate()}>
            <Plus className="h-3.5 w-3.5" />
            Schedule Event
          </Button>
        }
      />

      {/* Conflict Alert Banner */}
      {eventConflicts.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-950">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <span className="font-semibold">
                {eventConflicts.length} Scheduling Conflict{eventConflicts.length > 1 ? 's' : ''} Detected:
              </span>{' '}
              {eventConflicts[0].reason}
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
            onClick={() => {
              const evt = data.events.find((e) => e.id === eventConflicts[0].conflictingEventId)
              if (evt) openEdit(evt)
            }}
          >
            Reschedule to Resolve
          </Button>
        </div>
      )}

      {/* Calendar Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-md border border-slate-200">
            <button
              type="button"
              onClick={() => navigateCursor(-1)}
              className="p-1.5 text-slate-600 hover:bg-slate-50"
              aria-label="Previous period"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursorDate(new Date())}
              className="border-x border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => navigateCursor(1)}
              className="p-1.5 text-slate-600 hover:bg-slate-50"
              aria-label="Next period"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <h2 className="text-sm font-semibold text-slate-900">{headerRangeLabel}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <NativeSelect
            aria-label="Filter calendar by program"
            value={programFilter}
            onChange={(e) => setProgramFilter(e.target.value)}
            className="h-8 w-52 text-xs"
          >
            <option value="all">All Programs ({data.programs.length})</option>
            {data.programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} · {p.name}
              </option>
            ))}
          </NativeSelect>

          <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs">
            {(
              [
                ['month', 'Month'],
                ['week', 'Week'],
                ['day', 'Day'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                className={cn(
                  'rounded px-2.5 py-1 transition-colors',
                  view === mode
                    ? 'bg-white font-semibold text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Event Type Filter Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {ALL_EVENT_TYPES.map((type) => {
          const active = activeTypes.has(type)
          return (
            <button
              key={type}
              type="button"
              onClick={() => toggleType(type)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
                active
                  ? EVENT_TYPE_COLORS[type].pill
                  : 'border-slate-200 bg-white text-slate-400 hover:text-slate-600'
              )}
            >
              <span className={cn('h-1.5 w-1.5 rounded-full', active ? EVENT_TYPE_COLORS[type].dot : 'bg-slate-300')} />
              {type}
            </button>
          )
        })}
      </div>

      {/* MONTH VIEW */}
      {view === 'month' && (
        <Card className="overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-200/80">
            {monthDays.map((day) => {
              const iso = toISODate(day)
              const inMonth = day.getMonth() === cursorDate.getMonth()
              const isToday = iso === todayISO
              const dayEvents = eventsByDate.get(iso) ?? []
              return (
                <div
                  key={iso}
                  className={cn(
                    'min-h-[112px] p-1.5 transition-colors',
                    inMonth ? 'bg-white' : 'bg-slate-50/70 text-slate-400'
                  )}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setCursorDate(day)
                        setView('day')
                      }}
                      className={cn(
                        'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium tabular-nums',
                        isToday
                          ? 'bg-blue-600 text-white font-semibold'
                          : inMonth
                          ? 'text-slate-700 hover:bg-slate-100'
                          : 'text-slate-400 hover:bg-slate-100'
                      )}
                    >
                      {day.getDate()}
                    </button>
                    <button
                      type="button"
                      onClick={() => openCreate(iso)}
                      title={`Add event on ${iso}`}
                      className="rounded p-0.5 text-slate-300 hover:bg-slate-100 hover:text-slate-600"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map((evt) => {
                      const hasConflict = conflictIds.has(evt.id)
                      return (
                        <button
                          key={evt.id}
                          type="button"
                          onClick={() => openEdit(evt)}
                          className={cn(
                            'flex w-full items-center gap-1 rounded border px-1.5 py-0.5 text-left text-[10px] font-medium leading-tight transition-colors',
                            EVENT_TYPE_COLORS[evt.type].pill,
                            (evt.status === 'Missed' || hasConflict) && 'ring-1 ring-red-400'
                          )}
                        >
                          <span className="shrink-0 tabular-nums opacity-75">{evt.startTime}</span>
                          <span className="truncate">{evt.title}</span>
                        </button>
                      )
                    })}
                    {dayEvents.length > 3 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCursorDate(day)
                          setView('day')
                        }}
                        className="w-full text-left text-[10px] font-medium text-blue-600 hover:underline px-1"
                      >
                        +{dayEvents.length - 3} more
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {/* WEEK VIEW */}
      {view === 'week' && (
        <Card className="overflow-hidden">
          <div className="grid grid-cols-1 divide-y divide-slate-200 md:grid-cols-7 md:divide-x md:divide-y-0">
            {weekDays.map((day) => {
              const iso = toISODate(day)
              const isToday = iso === todayISO
              const dayEvents = eventsByDate.get(iso) ?? []
              return (
                <div key={iso} className="min-h-[380px] flex flex-col">
                  <div
                    className={cn(
                      'flex items-center justify-between border-b border-slate-200 px-2.5 py-2',
                      isToday ? 'bg-blue-50/70' : 'bg-slate-50/80'
                    )}
                  >
                    <div>
                      <div className="text-[10px] font-semibold uppercase text-slate-500">
                        {day.toLocaleDateString('en-US', { weekday: 'short' })}
                      </div>
                      <div className={cn('text-sm font-semibold tabular-nums', isToday ? 'text-blue-700' : 'text-slate-900')}>
                        {day.getDate()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openCreate(iso)}
                      className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex-1 space-y-2 p-2">
                    {dayEvents.length === 0 ? (
                      <p className="py-6 text-center text-[11px] text-slate-400">No events</p>
                    ) : (
                      dayEvents.map((evt) => {
                        const hasConflict = conflictIds.has(evt.id)
                        const cohort = data.cohorts.find((c) => c.id === evt.cohortId)
                        return (
                          <button
                            key={evt.id}
                            type="button"
                            onClick={() => openEdit(evt)}
                            className={cn(
                              'w-full rounded-md border border-l-4 bg-white p-2 text-left text-xs shadow-2xs transition-colors hover:bg-slate-50',
                              EVENT_TYPE_COLORS[evt.type].border,
                              hasConflict ? 'border-red-300' : 'border-slate-200'
                            )}
                          >
                            <div className="flex items-center justify-between gap-1 text-[10px] text-slate-500 tabular-nums">
                              <span>
                                {evt.startTime}–{evt.endTime}
                              </span>
                              {hasConflict && <span className="font-semibold text-red-600">Conflict</span>}
                            </div>
                            <div className="mt-0.5 line-clamp-2 font-semibold text-slate-900">{evt.title}</div>
                            <div className="mt-1 flex flex-wrap items-center gap-1">
                              {cohort && <Badge variant="neutral">{cohort.code}</Badge>}
                              {evt.status !== 'Scheduled' && <EventStatusBadge status={evt.status} />}
                            </div>
                          </button>
                        )
                      })
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {/* DAY VIEW */}
      {view === 'day' && (
        <Card>
          <CardContent className="p-4">
            {(() => {
              const iso = toISODate(cursorDate)
              const dayEvents = eventsByDate.get(iso) ?? []
              if (dayEvents.length === 0) {
                return (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <CalendarIcon className="h-8 w-8 text-slate-300" />
                    <p className="mt-2 text-sm font-medium text-slate-700">No events scheduled on {formatDate(iso)}</p>
                    <Button size="sm" className="mt-3" onClick={() => openCreate(iso)}>
                      <Plus className="h-3.5 w-3.5" /> Schedule Event for This Day
                    </Button>
                  </div>
                )
              }
              return (
                <div className="space-y-3">
                  {dayEvents.map((evt) => {
                    const prog = data.programs.find((p) => p.id === evt.programId)
                    const cohort = data.cohorts.find((c) => c.id === evt.cohortId)
                    const fac = data.faculty.find((f) => f.id === evt.facultyId)
                    const hasConflict = conflictIds.has(evt.id)
                    return (
                      <div
                        key={evt.id}
                        className={cn(
                          'flex flex-col justify-between gap-3 rounded-lg border border-l-4 bg-white p-3.5 sm:flex-row sm:items-center',
                          EVENT_TYPE_COLORS[evt.type].border,
                          hasConflict ? 'border-red-300 bg-red-50/20' : 'border-slate-200'
                        )}
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <EventTypeBadge type={evt.type} />
                            <EventStatusBadge status={evt.status} />
                            {hasConflict && <Badge variant="danger">Schedule Conflict</Badge>}
                          </div>
                          <h3 className="text-sm font-semibold text-slate-900">{evt.title}</h3>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="h-3.5 w-3.5" /> {evt.startTime} – {evt.endTime}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" /> {evt.location}
                            </span>
                            <span>
                              {prog?.code} {cohort ? `· ${cohort.code}` : ''} {fac ? `· ${fac.name}` : ''}
                            </span>
                          </div>
                          {evt.notes && <p className="text-xs text-slate-600">{evt.notes}</p>}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Button variant="outline" size="sm" onClick={() => openEdit(evt)}>
                            Edit / Reschedule
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            })()}
          </CardContent>
        </Card>
      )}

      {/* Create / Edit / Reschedule Event Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit / Reschedule Academic Event' : 'Schedule Academic Event'}</DialogTitle>
            <DialogDescription>
              Automatic conflict detection checks faculty double-bookings and overlapping cohort sessions.
            </DialogDescription>
          </DialogHeader>

          {/* Live Conflict Detection Warning */}
          {draftConflicts.length > 0 && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="h-3.5 w-3.5 text-red-600" />
                Scheduling Conflict Detected ({draftConflicts.length})
              </div>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {draftConflicts.map((c, idx) => (
                  <li key={idx}>{c.reason}</li>
                ))}
              </ul>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="evt-title">Event Title *</Label>
                <Input
                  id="evt-title"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g., Applied AI Midterm Review Session"
                />
                {errors.title && <p className="text-[11px] text-red-600">{errors.title}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="evt-type">Event Type</Label>
                <NativeSelect
                  id="evt-type"
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as AcademicEventType }))}
                >
                  {ALL_EVENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="evt-status">Status</Label>
                <NativeSelect
                  id="evt-status"
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as EventStatus }))}
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="Completed">Completed</option>
                  <option value="Delayed">Delayed</option>
                  <option value="Missed">Missed</option>
                  <option value="Cancelled">Cancelled</option>
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="evt-program">Program *</Label>
                <NativeSelect
                  id="evt-program"
                  value={form.programId}
                  onChange={(e) => {
                    const nextProg = e.target.value
                    const firstCoh = data.cohorts.find((c) => c.programId === nextProg)
                    setForm((f) => ({ ...f, programId: nextProg, cohortId: firstCoh?.id ?? '' }))
                  }}
                >
                  {data.programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} · {p.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="evt-cohort">Cohort (Optional)</Label>
                <NativeSelect
                  id="evt-cohort"
                  value={form.cohortId ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, cohortId: e.target.value }))}
                >
                  <option value="">All Program Cohorts</option>
                  {cohortsForFormProgram.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} · {c.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="evt-faculty">Assigned Faculty (Optional)</Label>
                <NativeSelect
                  id="evt-faculty"
                  value={form.facultyId ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, facultyId: e.target.value }))}
                >
                  <option value="">No specific faculty</option>
                  {data.faculty.map((fac) => (
                    <option key={fac.id} value={fac.id}>
                      {fac.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>

              <div className="space-y-1">
                <Label htmlFor="evt-date">Date *</Label>
                <Input
                  id="evt-date"
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="evt-start">Start Time *</Label>
                <Input
                  id="evt-start"
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="evt-end">End Time *</Label>
                <Input
                  id="evt-end"
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
                />
                {errors.endTime && <p className="text-[11px] text-red-600">{errors.endTime}</p>}
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="evt-location">Location / Meeting Room</Label>
                <Input
                  id="evt-location"
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  placeholder="Zoom Auditorium / Proctored Portal / LMS"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="evt-notes">Notes</Label>
                <Textarea
                  id="evt-notes"
                  value={form.notes ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Agenda, rescheduling notes, or exam rubric details..."
                />
              </div>
            </div>

            <DialogFooter className="sm:justify-between">
              <div>
                {editing && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={() => {
                      setDialogOpen(false)
                      setDeleting(editing)
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete Event
                  </Button>
                )}
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">{editing ? 'Save Changes' : 'Schedule Event'}</Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete "${deleting?.title}"?`}
        description="This removes the event from the academic calendar and recalculates calendar adherence."
        confirmLabel="Delete Event"
        onConfirm={() => {
          if (deleting) {
            deleteEvent(deleting.id)
            toast('Event deleted', { description: `${deleting.title} removed.`, variant: 'info' })
            setDeleting(null)
          }
        }}
      />
    </div>
  )
}
