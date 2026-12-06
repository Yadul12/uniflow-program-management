import * as React from 'react'
import {
  CheckCircle2,
  CheckSquare,
  Circle,
  Columns3,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { useUniFlow } from '@/store/UniFlowContext'
import { PROGRAM_MANAGERS } from '@/data/seedData'
import type { TaskItem, TaskPriority, TaskStatus } from '@/types/uniflow'
import { addDays, cn, daysUntil, formatDate, toISODate } from '@/lib/utils'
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
import { PriorityBadge, TaskStatusBadge } from '@/components/shared/StatusBadge'

const STATUSES: TaskStatus[] = ['To Do', 'In Progress', 'Blocked', 'Completed']

export function TasksPage() {
  const { data, addTask, updateTask, deleteTask } = useUniFlow()
  const { toast } = useToast()

  const [viewMode, setViewMode] = React.useState<'list' | 'board'>('list')
  const [search, setSearch] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState('all')
  const [priorityFilter, setPriorityFilter] = React.useState('all')
  const [programFilter, setProgramFilter] = React.useState('all')

  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<TaskItem | null>(null)
  const [deleting, setDeleting] = React.useState<TaskItem | null>(null)
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  const defaultForm = React.useCallback((): Omit<TaskItem, 'id' | 'createdAt'> => ({
    title: '',
    description: '',
    programId: data.programs[0]?.id ?? '',
    cohortId: '',
    assignee: PROGRAM_MANAGERS[0],
    category: 'Academic Ops',
    priority: 'Medium',
    status: 'To Do',
    dueDate: toISODate(addDays(new Date(), 5)),
  }), [data.programs])

  const [form, setForm] = React.useState<Omit<TaskItem, 'id' | 'createdAt'>>(defaultForm)

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return data.tasks.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false
      if (programFilter !== 'all' && t.programId !== programFilter) return false
      if (!q) return true
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.assignee.toLowerCase().includes(q)
      )
    })
  }, [data.tasks, search, statusFilter, priorityFilter, programFilter])

  const openCreate = () => {
    setEditing(null)
    setForm(defaultForm())
    setErrors({})
    setDialogOpen(true)
  }

  const openEdit = (t: TaskItem) => {
    setEditing(t)
    setForm({
      title: t.title,
      description: t.description,
      programId: t.programId ?? '',
      cohortId: t.cohortId ?? '',
      assignee: t.assignee,
      category: t.category,
      priority: t.priority,
      status: t.status,
      dueDate: t.dueDate,
    })
    setErrors({})
    setDialogOpen(true)
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    const next: Record<string, string> = {}
    if (!form.title.trim()) next.title = 'Task title is required.'
    if (!form.dueDate) next.dueDate = 'Due date is required.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    const payload = {
      ...form,
      programId: form.programId || undefined,
      cohortId: form.cohortId || undefined,
    }
    if (editing) {
      updateTask(editing.id, payload)
      toast('Task updated', { description: `"${payload.title}" saved.` })
    } else {
      addTask(payload)
      toast('Task created', { description: `Assigned to ${payload.assignee}.` })
    }
    setDialogOpen(false)
  }

  const toggleComplete = (t: TaskItem) => {
    const nextStatus: TaskStatus = t.status === 'Completed' ? 'To Do' : 'Completed'
    updateTask(t.id, { status: nextStatus })
    toast(nextStatus === 'Completed' ? 'Task completed' : 'Task reopened', {
      description: t.title,
    })
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Operational Tasks"
        description="Coordinate daily delivery checklists across university liaisons, faculty coordination, learner outreach, and certification audits."
        actions={
          <>
            <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={cn(
                  'inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs',
                  viewMode === 'list' ? 'bg-slate-100 font-medium text-slate-900' : 'text-slate-500'
                )}
              >
                <List className="h-3.5 w-3.5" /> List
              </button>
              <button
                type="button"
                onClick={() => setViewMode('board')}
                className={cn(
                  'inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs',
                  viewMode === 'board' ? 'bg-slate-100 font-medium text-slate-900' : 'text-slate-500'
                )}
              >
                <Columns3 className="h-3.5 w-3.5" /> Board
              </button>
            </div>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-3.5 w-3.5" /> New Task
            </Button>
          </>
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-slate-200 bg-white p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks by title, description, or assignee..."
            className="h-9 pl-8 text-xs"
          />
        </div>
        <NativeSelect value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 w-36 text-xs">
          <option value="all">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </NativeSelect>
        <NativeSelect value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="h-9 w-36 text-xs">
          <option value="all">All Priorities</option>
          <option value="Urgent">Urgent</option>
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
          icon={<CheckSquare className="h-5 w-5" />}
          title="No tasks match your filters"
          description="Create a new operational task or clear active filters."
          action={
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-3.5 w-3.5" /> Create Task
            </Button>
          }
        />
      ) : viewMode === 'list' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-10 px-4 py-2.5"></th>
                  <th className="px-2 py-2.5">Task</th>
                  <th className="px-4 py-2.5">Program</th>
                  <th className="px-4 py-2.5">Assignee</th>
                  <th className="px-4 py-2.5">Priority</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Due Date</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((t) => {
                  const prog = data.programs.find((p) => p.id === t.programId)
                  const days = daysUntil(t.dueDate)
                  const overdue = t.status !== 'Completed' && days < 0
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => toggleComplete(t)}
                          className="text-slate-400 hover:text-emerald-600"
                          title={t.status === 'Completed' ? 'Mark incomplete' : 'Mark complete'}
                        >
                          {t.status === 'Completed' ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Circle className="h-4 w-4" />
                          )}
                        </button>
                      </td>
                      <td className="px-2 py-2.5">
                        <div className={cn('font-medium text-slate-900', t.status === 'Completed' && 'line-through text-slate-400')}>
                          {t.title}
                        </div>
                        <div className="text-[11px] text-slate-500">{t.category}</div>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{prog?.code ?? 'Portfolio'}</td>
                      <td className="px-4 py-2.5 text-slate-700">{t.assignee}</td>
                      <td className="px-4 py-2.5"><PriorityBadge priority={t.priority} /></td>
                      <td className="px-4 py-2.5"><TaskStatusBadge status={t.status} /></td>
                      <td className={cn('px-4 py-2.5 tabular-nums', overdue ? 'font-semibold text-red-600' : 'text-slate-600')}>
                        {formatDate(t.dueDate)}
                        {overdue && <span className="ml-1 text-[10px]">(Overdue)</span>}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-0.5">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(t)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-slate-400 hover:text-red-600"
                            onClick={() => setDeleting(t)}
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
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STATUSES.map((colStatus) => {
            const colItems = filtered.filter((t) => t.status === colStatus)
            return (
              <div key={colStatus} className="rounded-lg border border-slate-200 bg-slate-100/60 p-3">
                <div className="mb-3 flex items-center justify-between">
                  <TaskStatusBadge status={colStatus} />
                  <span className="text-xs font-semibold text-slate-500 tabular-nums">{colItems.length}</span>
                </div>
                <div className="space-y-2.5">
                  {colItems.map((t) => {
                    const prog = data.programs.find((p) => p.id === t.programId)
                    return (
                      <Card key={t.id} className="cursor-pointer transition-colors hover:border-blue-300" onClick={() => openEdit(t)}>
                        <CardContent className="p-3 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <PriorityBadge priority={t.priority} />
                            <span className="text-[10px] text-slate-400 tabular-nums">{formatDate(t.dueDate)}</span>
                          </div>
                          <p className="text-xs font-semibold text-slate-900 leading-snug">{t.title}</p>
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span>{t.assignee}</span>
                            {prog && <Badge variant="outline">{prog.code}</Badge>}
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                  {colItems.length === 0 && (
                    <div className="rounded-md border border-dashed border-slate-200 bg-white/60 py-6 text-center text-[11px] text-slate-400">
                      No tasks
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Create / Edit Task Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Operational Task' : 'Create Operational Task'}</DialogTitle>
            <DialogDescription>Assign owner, priority, program context, and due date.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="space-y-1">
              <Label htmlFor="tsk-title">Task Title *</Label>
              <Input
                id="tsk-title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g., Coordinate proctoring window with university exam desk"
              />
              {errors.title && <p className="text-[11px] text-red-600">{errors.title}</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="tsk-desc">Description</Label>
              <Textarea
                id="tsk-desc"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Action items and completion criteria..."
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="tsk-prog">Program</Label>
                <NativeSelect
                  id="tsk-prog"
                  value={form.programId ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, programId: e.target.value }))}
                >
                  <option value="">Portfolio-wide</option>
                  {data.programs.map((p) => (
                    <option key={p.id} value={p.id}>{p.code} · {p.name}</option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-1">
                <Label htmlFor="tsk-assignee">Assignee</Label>
                <NativeSelect
                  id="tsk-assignee"
                  value={form.assignee}
                  onChange={(e) => setForm((f) => ({ ...f, assignee: e.target.value }))}
                >
                  {PROGRAM_MANAGERS.map((pm) => (
                    <option key={pm} value={pm}>{pm}</option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-1">
                <Label htmlFor="tsk-cat">Category</Label>
                <NativeSelect
                  id="tsk-cat"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as TaskItem['category'] }))}
                >
                  <option value="Academic Ops">Academic Ops</option>
                  <option value="Faculty Coordination">Faculty Coordination</option>
                  <option value="Learner Support">Learner Support</option>
                  <option value="University Liaison">University Liaison</option>
                  <option value="Certification">Certification</option>
                </NativeSelect>
              </div>
              <div className="space-y-1">
                <Label htmlFor="tsk-priority">Priority</Label>
                <NativeSelect
                  id="tsk-priority"
                  value={form.priority}
                  onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as TaskPriority }))}
                >
                  <option value="Urgent">Urgent</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </NativeSelect>
              </div>
              <div className="space-y-1">
                <Label htmlFor="tsk-status">Status</Label>
                <NativeSelect
                  id="tsk-status"
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as TaskStatus }))}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-1">
                <Label htmlFor="tsk-due">Due Date *</Label>
                <Input
                  id="tsk-due"
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit">{editing ? 'Save Task' : 'Create Task'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete task "${deleting?.title}"?`}
        description="This permanently removes the task from your workspace."
        confirmLabel="Delete Task"
        onConfirm={() => {
          if (deleting) {
            deleteTask(deleting.id)
            toast('Task deleted', { description: deleting.title, variant: 'info' })
            setDeleting(null)
          }
        }}
      />
    </div>
  )
}
