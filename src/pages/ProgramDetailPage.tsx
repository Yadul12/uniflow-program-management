import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle2,
  GraduationCap,
  ShieldAlert,
  Users,
} from 'lucide-react'
import { useUniFlow } from '@/store/UniFlowContext'
import { computeCohortMetrics } from '@/lib/healthEngine'
import { cn, daysUntil, formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/feedback'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/primitives'
import {
  CertStatusBadge,
  CohortStatusBadge,
  DeliveryBadge,
  EscalationBadge,
  EventStatusBadge,
  EventTypeBadge,
  HealthBadge,
  IssueStatusBadge,
  PriorityBadge,
  TaskStatusBadge,
} from '@/components/shared/StatusBadge'

export function ProgramDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data, healthByProgram } = useUniFlow()

  const program = data.programs.find((p) => p.id === id)
  if (!program) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={() => navigate('/programs')}>
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Programs
        </Button>
        <Card>
          <CardContent className="p-8 text-center text-sm text-slate-500">
            Program record not found.
          </CardContent>
        </Card>
      </div>
    )
  }

  const university = data.universities.find((u) => u.id === program.universityId)
  const health = healthByProgram[program.id]
  const cohorts = data.cohorts.filter((c) => c.programId === program.id)
  const learners = data.learners.filter((l) => l.programId === program.id)
  const events = data.events
    .filter((e) => e.programId === program.id)
    .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
  const issues = data.issues.filter((i) => i.programId === program.id)
  const tasks = data.tasks.filter((t) => t.programId === program.id)

  const certDays = daysUntil(program.certificationDeadline)

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <Link
            to="/programs"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Program Portfolio
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">{program.name}</h1>
            <DeliveryBadge status={program.deliveryStatus} />
            {health && <HealthBadge status={health.status} score={health.score} />}
          </div>
          <p className="text-xs text-slate-500">
            {program.code} · {university?.name} · {program.category} · Program Manager:{' '}
            <span className="font-medium text-slate-700">{program.programManager}</span> · Term:{' '}
            {formatDate(program.startDate)} – {formatDate(program.endDate)}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
          <Button variant="outline" size="sm" onClick={() => navigate('/calendar')}>
            <Calendar className="h-3.5 w-3.5" /> Schedule Event
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate('/risks')}>
            <ShieldAlert className="h-3.5 w-3.5" /> Log Risk / Issue
          </Button>
          <Button size="sm" onClick={() => navigate('/cohorts')}>
            <GraduationCap className="h-3.5 w-3.5" /> Manage Cohorts
          </Button>
        </div>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Enrolment vs Target</div>
            <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
              {learners.length} / {program.enrollmentTarget}
            </div>
            <div className="text-[11px] text-slate-500">
              {Math.round((learners.length / Math.max(1, program.enrollmentTarget)) * 100)}% fill rate
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Avg Attendance</div>
            <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
              {health?.metrics.avgAttendance ?? 0}%
            </div>
            <div className="text-[11px] text-slate-500">Target ≥ {data.settings.attendanceTarget}%</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Assignment Completion</div>
            <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
              {health?.metrics.avgAssignmentCompletion ?? 0}%
            </div>
            <div className="text-[11px] text-slate-500">Target ≥ {data.settings.assignmentTarget}%</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Certification Readiness</div>
            <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
              {health?.metrics.certificationRate ?? 0}%
            </div>
            <div
              className={cn(
                'text-[11px] font-medium',
                certDays <= 14 ? 'text-red-600' : 'text-slate-500'
              )}
            >
              Deadline {formatDate(program.certificationDeadline)} ({certDays >= 0 ? `${certDays}d` : 'Passed'})
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Open Operational Issues</div>
            <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
              {health?.metrics.openIssuesCount ?? 0}
            </div>
            <div className="text-[11px] text-red-600">
              {health?.metrics.openCriticalIssuesCount ?? 0} critical / escalated
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transparent Rule-Based Program Health Engine Scorecard */}
      {health && (
        <Card>
          <CardHeader className="border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                  <Activity className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle>Transparent Program Health Assessment</CardTitle>
                  <CardDescription>
                    Rule-based evaluation recalculated live from cohort attendance, assignments, calendar adherence, learner engagement, and open issues.
                  </CardDescription>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-[11px] font-medium text-slate-500">Composite Health Score</div>
                  <div className="text-xl font-bold text-slate-900 tabular-nums">{health.score} / 100</div>
                </div>
                <HealthBadge status={health.status} />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            {/* Explicit Classification Reasons */}
            <div
              className={cn(
                'rounded-md border p-3 text-xs',
                health.status === 'Critical'
                  ? 'border-red-200 bg-red-50/70 text-red-900'
                  : health.status === 'Needs Attention'
                  ? 'border-amber-200 bg-amber-50/70 text-amber-900'
                  : 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
              )}
            >
              <div className="flex items-center gap-1.5 font-semibold">
                {health.status === 'Healthy' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5" />
                )}
                Reasons Behind "{health.status}" Classification:
              </div>
              <ul className="mt-1.5 list-disc space-y-1 pl-5">
                {health.reasons.map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
            </div>

            {/* 5 Weighted Factor Cards */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
              {health.factors.map((f) => (
                <div key={f.key} className="rounded-md border border-slate-200/90 bg-slate-50/40 p-3">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-semibold text-slate-800">{f.label}</span>
                    <span className="text-[10px] font-medium text-slate-400">{f.weight}% wt</span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="text-base font-semibold text-slate-900 tabular-nums">{f.displayValue}</span>
                    <span className="text-[10px] text-slate-500">{f.targetDisplay}</span>
                  </div>
                  <div className="mt-2">
                    <Progress
                      value={(f.scoreContribution / f.maxPoints) * 100}
                      indicatorClassName={
                        f.status === 'Healthy'
                          ? 'bg-emerald-500'
                          : f.status === 'Needs Attention'
                          ? 'bg-amber-500'
                          : 'bg-red-500'
                      }
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
                    <span>{f.scoreContribution}/{f.maxPoints} pts</span>
                    <span
                      className={cn(
                        'font-medium',
                        f.status === 'Healthy'
                          ? 'text-emerald-700'
                          : f.status === 'Needs Attention'
                          ? 'text-amber-700'
                          : 'text-red-700'
                      )}
                    >
                      {f.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Program Tabs */}
      <Tabs defaultValue="cohorts">
        <TabsList>
          <TabsTrigger value="cohorts">Cohorts ({cohorts.length})</TabsTrigger>
          <TabsTrigger value="learners">Learners ({learners.length})</TabsTrigger>
          <TabsTrigger value="events">Academic Schedule ({events.length})</TabsTrigger>
          <TabsTrigger value="issues">Risks & Issues ({issues.length})</TabsTrigger>
          <TabsTrigger value="tasks">Tasks ({tasks.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="cohorts">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Cohort</th>
                    <th className="px-4 py-2.5">Lead Faculty</th>
                    <th className="px-4 py-2.5 text-right">Learners</th>
                    <th className="px-4 py-2.5 text-right">Attendance</th>
                    <th className="px-4 py-2.5 text-right">Assignments</th>
                    <th className="px-4 py-2.5">Progress</th>
                    <th className="px-4 py-2.5">Certification</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cohorts.map((c) => {
                    const m = computeCohortMetrics(c.id, data.learners)
                    const lead = data.faculty.find((f) => f.id === c.leadFacultyId)
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <Link to={`/cohorts/${c.id}`} className="font-semibold text-blue-600 hover:underline">
                            {c.code}
                          </Link>
                          <div className="text-[11px] text-slate-500">{c.name}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{lead?.name ?? 'Unassigned'}</td>
                        <td className="px-4 py-3 text-right font-medium tabular-nums">
                          {m.learnerCount} / {c.capacity}
                        </td>
                        <td
                          className={cn(
                            'px-4 py-3 text-right font-semibold tabular-nums',
                            m.avgAttendance < 72 ? 'text-red-600' : m.avgAttendance < 82 ? 'text-amber-600' : 'text-emerald-700'
                          )}
                        >
                          {m.avgAttendance}%
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-slate-700 tabular-nums">
                          {m.avgAssignmentCompletion}%
                        </td>
                        <td className="px-4 py-3 w-32">
                          <div className="flex items-center gap-2">
                            <Progress value={c.progress} indicatorClassName="bg-blue-600" />
                            <span className="text-[11px] tabular-nums">{c.progress}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <CertStatusBadge status={c.certificationStatus} />
                        </td>
                        <td className="px-4 py-3">
                          <CohortStatusBadge status={c.status} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="learners">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs">
              <span className="text-slate-600">
                Showing top 20 of <span className="font-semibold text-slate-900">{learners.length}</span> enrolled learners
              </span>
              <Link to="/learners" className="font-medium text-blue-600 hover:underline">
                Open Full Learner Directory →
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Learner</th>
                    <th className="px-4 py-2.5">Cohort</th>
                    <th className="px-4 py-2.5 text-right">Attendance</th>
                    <th className="px-4 py-2.5 text-right">Assignments</th>
                    <th className="px-4 py-2.5 text-right">Engagement</th>
                    <th className="px-4 py-2.5">Certification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {learners.slice(0, 20).map((l) => {
                    const cohort = data.cohorts.find((c) => c.id === l.cohortId)
                    return (
                      <tr key={l.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-slate-900">{l.name}</div>
                          <div className="text-[11px] text-slate-500">{l.studentCode} · {l.email}</div>
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">{cohort?.code ?? '—'}</td>
                        <td className={cn('px-4 py-2.5 text-right font-semibold tabular-nums', l.attendanceRate < 70 ? 'text-red-600' : 'text-slate-800')}>
                          {l.attendanceRate}%
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{l.assignmentCompletion}%</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{l.engagementScore}</td>
                        <td className="px-4 py-2.5">
                          <CertStatusBadge status={l.certificationStatus} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="events">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Event</th>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5">Date & Time</th>
                    <th className="px-4 py-2.5">Cohort / Faculty</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {events.map((e) => {
                    const cohort = data.cohorts.find((c) => c.id === e.cohortId)
                    const fac = data.faculty.find((f) => f.id === e.facultyId)
                    return (
                      <tr key={e.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-slate-900">{e.title}</div>
                          <div className="text-[11px] text-slate-500">{e.location}</div>
                        </td>
                        <td className="px-4 py-2.5">
                          <EventTypeBadge type={e.type} />
                        </td>
                        <td className="px-4 py-2.5 tabular-nums text-slate-700">
                          {formatDate(e.date)} · {e.startTime}–{e.endTime}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">
                          {cohort?.code ?? 'All Cohorts'} {fac ? `· ${fac.name}` : ''}
                        </td>
                        <td className="px-4 py-2.5">
                          <EventStatusBadge status={e.status} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="issues">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Issue</th>
                    <th className="px-4 py-2.5">Priority</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Escalation</th>
                    <th className="px-4 py-2.5">Owner</th>
                    <th className="px-4 py-2.5">Deadline</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {issues.map((i) => (
                    <tr key={i.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5">
                        <Link to="/risks" className="font-medium text-slate-900 hover:text-blue-600">
                          {i.code}: {i.title}
                        </Link>
                        <div className="text-[11px] text-slate-500">{i.category}</div>
                      </td>
                      <td className="px-4 py-2.5"><PriorityBadge priority={i.priority} /></td>
                      <td className="px-4 py-2.5"><IssueStatusBadge status={i.status} /></td>
                      <td className="px-4 py-2.5"><EscalationBadge status={i.escalationStatus} /></td>
                      <td className="px-4 py-2.5 text-slate-700">{i.owner}</td>
                      <td className="px-4 py-2.5 tabular-nums text-slate-700">{formatDate(i.resolutionDeadline)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="tasks">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Task</th>
                    <th className="px-4 py-2.5">Assignee</th>
                    <th className="px-4 py-2.5">Priority</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Due Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tasks.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        No open tasks linked to this program.
                      </td>
                    </tr>
                  ) : (
                    tasks.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-slate-900">{t.title}</div>
                          <div className="text-[11px] text-slate-500">{t.category}</div>
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">{t.assignee}</td>
                        <td className="px-4 py-2.5"><PriorityBadge priority={t.priority} /></td>
                        <td className="px-4 py-2.5"><TaskStatusBadge status={t.status} /></td>
                        <td className="px-4 py-2.5 tabular-nums text-slate-700">{formatDate(t.dueDate)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Bottom Governance Metadata */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-blue-600" />
            <span>{program.description}</span>
          </div>
          <Badge variant="neutral">
            <Users className="h-3 w-3" /> {cohorts.length} active cohorts
          </Badge>
        </CardContent>
      </Card>
    </div>
  )
}
