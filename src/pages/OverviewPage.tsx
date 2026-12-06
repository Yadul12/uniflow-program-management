import * as React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileBarChart,
  GraduationCap,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useUniFlow } from '@/store/UniFlowContext'
import { computeCohortMetrics } from '@/lib/healthEngine'
import { cn, daysUntil, formatDateTime, formatShortDate } from '@/lib/utils'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { PageHeader, Progress } from '@/components/ui/feedback'
import { EventTypeBadge, HealthBadge } from '@/components/shared/StatusBadge'

type DateFilter = 'all' | '30d' | '90d' | '180d'

export function OverviewPage() {
  const { data, healthByProgram, eventConflicts } = useUniFlow()
  const navigate = useNavigate()

  const [universityFilter, setUniversityFilter] = React.useState<string>('all')
  const [programFilter, setProgramFilter] = React.useState<string>('all')
  const [dateFilter, setDateFilter] = React.useState<DateFilter>('all')

  // Available programs constrained by university filter
  const availablePrograms = React.useMemo(() => {
    if (universityFilter === 'all') return data.programs
    return data.programs.filter((p) => p.universityId === universityFilter)
  }, [data.programs, universityFilter])

  // Filtered entities
  const filteredPrograms = React.useMemo(() => {
    return availablePrograms.filter((p) => programFilter === 'all' || p.id === programFilter)
  }, [availablePrograms, programFilter])

  const programIds = React.useMemo(() => new Set(filteredPrograms.map((p) => p.id)), [filteredPrograms])

  const filteredCohorts = React.useMemo(
    () => data.cohorts.filter((c) => programIds.has(c.programId)),
    [data.cohorts, programIds]
  )

  const filteredLearners = React.useMemo(() => {
    const now = Date.now()
    const windowDays =
      dateFilter === '30d' ? 30 : dateFilter === '90d' ? 90 : dateFilter === '180d' ? 180 : null

    return data.learners.filter((l) => {
      if (!programIds.has(l.programId)) return false
      if (!windowDays) return true
      const ts = new Date(`${l.enrolledAt}T00:00:00`).getTime()
      return now - ts <= windowDays * 86400000
    })
  }, [data.learners, programIds, dateFilter])

  const filteredEvents = React.useMemo(
    () => data.events.filter((e) => programIds.has(e.programId)),
    [data.events, programIds]
  )

  const filteredIssues = React.useMemo(
    () => data.issues.filter((i) => programIds.has(i.programId)),
    [data.issues, programIds]
  )

  // Derived Executive KPIs (zero hardcoded numbers!)
  const kpis = React.useMemo(() => {
    const activeUnivIds = new Set(
      filteredPrograms.map((p) => p.universityId)
    )
    const activeUniversities = data.universities.filter(
      (u) =>
        (universityFilter === 'all' || u.id === universityFilter) &&
        (programFilter === 'all' || activeUnivIds.has(u.id)) &&
        u.partnershipStatus !== 'Paused'
    ).length

    const activeProgramsCount = filteredPrograms.filter(
      (p) => p.deliveryStatus === 'Active' || p.deliveryStatus === 'At Risk' || p.deliveryStatus === 'Enrolling'
    ).length

    const activeCohortsCount = filteredCohorts.filter(
      (c) => c.status === 'Active' || c.status === 'At Risk'
    ).length

    const learnerCount = filteredLearners.length
    const totalTarget = filteredPrograms.reduce((s, p) => s + p.enrollmentTarget, 0)

    const avgAttendance =
      learnerCount > 0
        ? Number((filteredLearners.reduce((s, l) => s + l.attendanceRate, 0) / learnerCount).toFixed(1))
        : 0

    const avgAssignment =
      learnerCount > 0
        ? Number(
            (filteredLearners.reduce((s, l) => s + l.assignmentCompletion, 0) / learnerCount).toFixed(1)
          )
        : 0

    const certEligible = filteredLearners.filter(
      (l) => l.certificationStatus === 'Certified' || l.certificationStatus === 'Eligible'
    ).length
    const certRate =
      learnerCount > 0 ? Number(((certEligible / learnerCount) * 100).toFixed(1)) : 0

    const programsAtRisk = filteredPrograms.filter((p) => {
      const h = healthByProgram[p.id]
      return h && (h.status === 'Critical' || h.status === 'Needs Attention')
    }).length

    const criticalPrograms = filteredPrograms.filter(
      (p) => healthByProgram[p.id]?.status === 'Critical'
    ).length

    const renewalSoonUnivs = data.universities.filter(
      (u) => daysUntil(u.renewalDate) >= 0 && daysUntil(u.renewalDate) <= 60
    ).length

    return {
      activeUniversities,
      renewalSoonUnivs,
      activeProgramsCount,
      totalPrograms: filteredPrograms.length,
      learnerCount,
      totalTarget,
      activeCohortsCount,
      totalCohorts: filteredCohorts.length,
      avgAttendance,
      avgAssignment,
      certRate,
      certEligible,
      programsAtRisk,
      criticalPrograms,
    }
  }, [
    data.universities,
    filteredPrograms,
    filteredCohorts,
    filteredLearners,
    healthByProgram,
    universityFilter,
    programFilter,
  ])

  // Enrollment Trend derived directly from learners' enrolledAt dates (last 7 months)
  const enrollmentTrendData = React.useMemo(() => {
    const bucketMap = new Map<string, { label: string; sortKey: string; newLearners: number }>()
    const now = new Date()
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`
      const label = dt.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
      bucketMap.set(key, { label, sortKey: key, newLearners: 0 })
    }

    const baseLearners = data.learners.filter((l) => programIds.has(l.programId))
    let priorCount = 0
    const earliestKey = Array.from(bucketMap.keys())[0]

    for (const l of baseLearners) {
      const ym = l.enrolledAt.slice(0, 7)
      if (ym < earliestKey) {
        priorCount++
      } else if (bucketMap.has(ym)) {
        bucketMap.get(ym)!.newLearners++
      }
    }

    let running = priorCount
    return Array.from(bucketMap.values()).map((b) => {
      running += b.newLearners
      return {
        month: b.label,
        newEnrolments: b.newLearners,
        cumulative: running,
      }
    })
  }, [data.learners, programIds])

  // Program Performance Chart
  const programPerformanceData = React.useMemo(() => {
    return filteredPrograms.map((p) => {
      const h = healthByProgram[p.id]
      return {
        code: p.code.replace(/-\d+$/, ''),
        name: p.name,
        Attendance: h?.metrics.avgAttendance ?? 0,
        Assignments: h?.metrics.avgAssignmentCompletion ?? 0,
        Certification: h?.metrics.certificationRate ?? 0,
      }
    })
  }, [filteredPrograms, healthByProgram])

  // Cohort-wise Attendance Chart
  const cohortAttendanceData = React.useMemo(() => {
    return filteredCohorts
      .map((c) => {
        const m = computeCohortMetrics(c.id, data.learners)
        return {
          id: c.id,
          code: c.code,
          name: c.name,
          attendance: m.avgAttendance,
          learners: m.learnerCount,
        }
      })
      .sort((a, b) => a.attendance - b.attendance)
  }, [filteredCohorts, data.learners])

  // Upcoming Academic Milestones (next 30 days)
  const upcomingMilestones = React.useMemo(() => {
    return filteredEvents
      .filter((e) => {
        const diff = daysUntil(e.date)
        return diff >= 0 && diff <= 30 && e.status !== 'Cancelled'
      })
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
      .slice(0, 6)
  }, [filteredEvents])

  // Critical Operational Alerts derived live
  const operationalAlerts = React.useMemo(() => {
    const alerts: Array<{
      id: string
      severity: 'critical' | 'warning'
      title: string
      detail: string
      badge: string
      route: string
    }> = []

    // Open Critical or Escalated issues
    filteredIssues
      .filter(
        (i) =>
          i.status !== 'Resolved' &&
          (i.priority === 'Critical' ||
            i.escalationStatus === 'Executive Escalation' ||
            i.escalationStatus === 'Escalated to Dean')
      )
      .slice(0, 4)
      .forEach((iss) => {
        alerts.push({
          id: `alert-iss-${iss.id}`,
          severity: 'critical',
          title: `${iss.code}: ${iss.title}`,
          detail: `Owner: ${iss.owner} · Due ${formatShortDate(iss.resolutionDeadline)}`,
          badge: iss.escalationStatus !== 'None' ? iss.escalationStatus : iss.priority,
          route: '/risks',
        })
      })

    // Low attendance cohorts
    cohortAttendanceData
      .filter((c) => c.learners > 0 && c.attendance < 72)
      .forEach((c) => {
        alerts.push({
          id: `alert-coh-${c.id}`,
          severity: 'critical',
          title: `Cohort ${c.code} attendance critically low (${c.attendance}%)`,
          detail: `${c.learners} learners impacted · Target ≥ ${data.settings.attendanceTarget}%`,
          badge: 'Attendance Risk',
          route: `/cohorts/${c.id}`,
        })
      })

    // Schedule conflicts
    if (eventConflicts.length > 0) {
      alerts.push({
        id: 'alert-conflicts',
        severity: 'warning',
        title: `${eventConflicts.length} active scheduling conflict${eventConflicts.length > 1 ? 's' : ''} on Academic Calendar`,
        detail: eventConflicts[0].reason,
        badge: 'Schedule Conflict',
        route: '/calendar',
      })
    }

    // Delayed or missed sessions
    filteredEvents
      .filter((e) => e.status === 'Missed' || e.status === 'Delayed')
      .slice(0, 2)
      .forEach((e) => {
        alerts.push({
          id: `alert-evt-${e.id}`,
          severity: 'warning',
          title: `${e.status} ${e.type}: ${e.title}`,
          detail: `Scheduled ${formatShortDate(e.date)} · ${e.location}`,
          badge: e.status,
          route: '/calendar',
        })
      })

    return alerts.slice(0, 6)
  }, [filteredIssues, cohortAttendanceData, eventConflicts, filteredEvents, data.settings.attendanceTarget])

  return (
    <div className="space-y-5">
      {/* Consistent Page Header */}
      <PageHeader
        title="Executive Command Overview"
        description="Real-time operational health, learner delivery metrics, and academic risk signals across university partnerships."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => navigate('/reports')}>
              <FileBarChart className="h-3.5 w-3.5" />
              Export MIS Report
            </Button>
            <Button size="sm" onClick={() => navigate('/programs')}>
              <BookOpen className="h-3.5 w-3.5" />
              Manage Programs
            </Button>
          </>
        }
      />

      {/* Global Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-slate-500">University:</span>
            <NativeSelect
              aria-label="Filter by university"
              value={universityFilter}
              onChange={(e) => {
                setUniversityFilter(e.target.value)
                setProgramFilter('all')
              }}
              className="h-8 w-48 text-xs"
            >
              <option value="all">All Partner Universities ({data.universities.length})</option>
              {data.universities.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </NativeSelect>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-slate-500">Program:</span>
            <NativeSelect
              aria-label="Filter by program"
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              className="h-8 w-60 text-xs"
            >
              <option value="all">All Programs ({availablePrograms.length})</option>
              {availablePrograms.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.name}
                </option>
              ))}
            </NativeSelect>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-slate-500">Enrolment Window:</span>
            <NativeSelect
              aria-label="Filter by date window"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as DateFilter)}
              className="h-8 w-36 text-xs"
            >
              <option value="all">All Academic Term</option>
              <option value="180d">Last 180 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="30d">Last 30 Days</option>
            </NativeSelect>
          </div>
        </div>

        {(universityFilter !== 'all' || programFilter !== 'all' || dateFilter !== 'all') && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setUniversityFilter('all')
              setProgramFilter('all')
              setDateFilter('all')
            }}
          >
            Reset Filters
          </Button>
        )}
      </div>

      {/* Live Scenario Quick-Launch Strip for Program Managers & Interviewers */}
      <div className="rounded-lg border border-blue-200/80 bg-blue-50/50 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-950">
            <AlertOctagon className="h-3.5 w-3.5 text-blue-600" />
            Active Operational Scenarios (Click to Inspect & Remediate Live):
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              to="/risks"
              className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-white px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
              Northbridge Delayed Exam
            </Link>
            <Link
              to="/cohorts/coh-6"
              className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-white px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
              Cohort FIN-2026-B Low Attendance
            </Link>
            <Link
              to="/calendar"
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-white px-2.5 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-50"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              Dr. Vance Missed Session
            </Link>
            <Link
              to="/programs/prog-3"
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-white px-2.5 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-50"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              FinTech Cert Deadline (9d)
            </Link>
          </div>
        </div>
      </div>

      {/* 8 Executive KPI Stat Cards (4 x 2 Grid) */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Active University Partnerships"
          value={String(kpis.activeUniversities)}
          subtext={
            kpis.renewalSoonUnivs > 0
              ? `${kpis.renewalSoonUnivs} renewal due within 60 days`
              : 'All agreements in good standing'
          }
          icon={Building2}
          tone="blue"
          to="/universities"
        />
        <KpiCard
          label="Active Programs"
          value={String(kpis.activeProgramsCount)}
          subtext={`of ${kpis.totalPrograms} portfolio programs`}
          icon={BookOpen}
          tone="blue"
          to="/programs"
        />
        <KpiCard
          label="Total Learners"
          value={kpis.learnerCount.toLocaleString()}
          subtext={`${
            kpis.totalTarget > 0 ? Math.round((kpis.learnerCount / kpis.totalTarget) * 100) : 0
          }% of ${kpis.totalTarget} target capacity`}
          icon={Users}
          tone="indigo"
          to="/learners"
        />
        <KpiCard
          label="Active Cohorts"
          value={String(kpis.activeCohortsCount)}
          subtext={`${data.faculty.filter((f) => f.status === 'Active').length} active faculty assigned`}
          icon={GraduationCap}
          tone="indigo"
          to="/cohorts"
        />
        <KpiCard
          label="Average Attendance"
          value={`${kpis.avgAttendance}%`}
          subtext={`Benchmark target ≥ ${data.settings.attendanceTarget}%`}
          icon={UserCheck}
          tone={
            kpis.avgAttendance >= data.settings.attendanceTarget
              ? 'emerald'
              : kpis.avgAttendance >= 75
              ? 'amber'
              : 'red'
          }
          to="/cohorts"
        />
        <KpiCard
          label="Assignment Completion"
          value={`${kpis.avgAssignment}%`}
          subtext={`Benchmark target ≥ ${data.settings.assignmentTarget}%`}
          icon={ClipboardCheck}
          tone={
            kpis.avgAssignment >= data.settings.assignmentTarget
              ? 'emerald'
              : kpis.avgAssignment >= 72
              ? 'amber'
              : 'red'
          }
          to="/learners"
        />
        <KpiCard
          label="Certification Readiness"
          value={`${kpis.certRate}%`}
          subtext={`${kpis.certEligible} certified or eligible learners`}
          icon={Award}
          tone={kpis.certRate >= 65 ? 'emerald' : 'amber'}
          to="/reports"
        />
        <KpiCard
          label="Programs at Risk"
          value={String(kpis.programsAtRisk)}
          subtext={`${kpis.criticalPrograms} Critical · ${Math.max(0, kpis.programsAtRisk - kpis.criticalPrograms)} Needs Attention`}
          icon={ShieldAlert}
          tone={kpis.criticalPrograms > 0 ? 'red' : kpis.programsAtRisk > 0 ? 'amber' : 'emerald'}
          to="/programs"
        />
      </div>

      {/* Charts Row 1: Enrollment Trend & Program Performance */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle>Enrolment Trend</CardTitle>
              <CardDescription>Cumulative learner intake across recent academic months</CardDescription>
            </div>
            <Badge variant="default">
              <TrendingUp className="h-3 w-3" />
              {kpis.learnerCount} learners
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={enrollmentTrendData} margin={{ top: 10, right: 20, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="enrollFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="cumulative"
                    name="Cumulative Learners"
                    stroke="#2563EB"
                    strokeWidth={2}
                    fill="url(#enrollFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="newEnrolments"
                    name="Monthly Intake"
                    stroke="#0EA5E9"
                    strokeWidth={1.75}
                    fill="none"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle>Program Performance Comparison</CardTitle>
              <CardDescription>Attendance %, Assignment Completion %, and Certification Readiness by program</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={programPerformanceData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }} barGap={3}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="code" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [`${val}%`]}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                  <Bar dataKey="Attendance" fill="#2563EB" radius={[3, 3, 0, 0]} maxBarSize={20} />
                  <Bar dataKey="Assignments" fill="#0D9488" radius={[3, 3, 0, 0]} maxBarSize={20} />
                  <Bar dataKey="Certification" fill="#6366F1" radius={[3, 3, 0, 0]} maxBarSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2: Cohort-wise Attendance & Program Health Portfolio */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle>Cohort-wise Attendance</CardTitle>
              <CardDescription>
                Sorted lowest-first against the {data.settings.attendanceTarget}% target benchmark
              </CardDescription>
            </div>
            <Link to="/cohorts" className="text-xs font-medium text-blue-600 hover:underline">
              All cohorts
            </Link>
          </CardHeader>
          <CardContent>
            <div className="h-[400px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={cohortAttendanceData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="code"
                    width={82}
                    tick={{ fontSize: 11, fill: '#334155', fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [`${val}%`, 'Attendance']}
                  />
                  <ReferenceLine
                    x={data.settings.attendanceTarget}
                    stroke="#64748B"
                    strokeDasharray="4 4"
                    label={{ value: 'Target', position: 'top', fill: '#64748B', fontSize: 10 }}
                  />
                  <Bar dataKey="attendance" radius={[0, 3, 3, 0]} maxBarSize={16}>
                    {cohortAttendanceData.map((entry) => (
                      <Cell
                        key={entry.id}
                        fill={
                          entry.attendance < 72
                            ? '#DC2626'
                            : entry.attendance < data.settings.attendanceTarget
                            ? '#D97706'
                            : '#10B981'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Transparent Program Health Engine Snapshot */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle>Program Health Scorecard</CardTitle>
              <CardDescription>Live rule-based evaluation with primary risk drivers</CardDescription>
            </div>
            <Link to="/programs" className="text-xs font-medium text-blue-600 hover:underline">
              Inspect details
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {filteredPrograms.map((prog) => {
              const health = healthByProgram[prog.id]
              if (!health) return null
              const univ = data.universities.find((u) => u.id === prog.universityId)
              return (
                <Link
                  key={prog.id}
                  to={`/programs/${prog.id}`}
                  className="block rounded-md border border-slate-200/80 p-3 transition-colors hover:border-blue-300 hover:bg-slate-50/70"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-semibold text-slate-900">{prog.name}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {univ?.name} · PM: {prog.programManager} · {health.metrics.learnerCount} learners
                      </p>
                    </div>
                    <HealthBadge status={health.status} score={health.score} />
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <Progress
                      value={health.score}
                      className="flex-1"
                      indicatorClassName={
                        health.status === 'Healthy'
                          ? 'bg-emerald-500'
                          : health.status === 'Needs Attention'
                          ? 'bg-amber-500'
                          : 'bg-red-500'
                      }
                    />
                    <span className="w-24 text-right text-[11px] text-slate-500 tabular-nums">
                      Att {health.metrics.avgAttendance}%
                    </span>
                  </div>
                  <p className="mt-1.5 truncate text-[11px] text-slate-600">{health.reasons[0]}</p>
                </Link>
              )
            })}
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Critical Alerts, Upcoming Milestones, Recent Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Critical Operational Alerts */}
        <Card className="lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle>Critical Operational Alerts</CardTitle>
              <CardDescription>Escalations, attendance drops & conflicts</CardDescription>
            </div>
            <Badge variant={operationalAlerts.length > 0 ? 'danger' : 'success'}>
              {operationalAlerts.length} active
            </Badge>
          </CardHeader>
          <CardContent className="space-y-2">
            {operationalAlerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                <p className="mt-2 text-xs font-medium text-slate-700">Zero critical alerts</p>
                <p className="text-[11px] text-slate-500">All operational SLAs are currently healthy.</p>
              </div>
            ) : (
              operationalAlerts.map((alert) => (
                <Link
                  key={alert.id}
                  to={alert.route}
                  className="flex items-start gap-2.5 rounded-md border border-slate-200/80 p-2.5 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  <AlertTriangle
                    className={cn(
                      'mt-0.5 h-4 w-4 shrink-0',
                      alert.severity === 'critical' ? 'text-red-500' : 'text-amber-500'
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-xs font-medium text-slate-900">{alert.title}</p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="truncate text-[11px] text-slate-500">{alert.detail}</span>
                      <Badge variant={alert.severity === 'critical' ? 'danger' : 'warning'} className="shrink-0">
                        {alert.badge}
                      </Badge>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        {/* Upcoming Academic Milestones */}
        <Card className="lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle>Upcoming Academic Milestones</CardTitle>
              <CardDescription>Next 30 days on the delivery calendar</CardDescription>
            </div>
            <Link to="/calendar" className="text-xs font-medium text-blue-600 hover:underline">
              Calendar
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {upcomingMilestones.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No milestones scheduled in the next 30 days.
              </div>
            ) : (
              upcomingMilestones.map((evt) => {
                const days = daysUntil(evt.date)
                const prog = data.programs.find((p) => p.id === evt.programId)
                return (
                  <Link
                    key={evt.id}
                    to="/calendar"
                    className="flex items-start justify-between gap-2.5 rounded-md border border-slate-200/80 p-2.5 transition-colors hover:border-slate-300 hover:bg-slate-50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <EventTypeBadge type={evt.type} />
                        {evt.status === 'Delayed' && <Badge variant="warning">Delayed</Badge>}
                      </div>
                      <p className="mt-1 truncate text-xs font-medium text-slate-900">{evt.title}</p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {prog?.code} · {evt.startTime}–{evt.endTime}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="flex items-center justify-end gap-1 text-[11px] font-semibold text-slate-700 tabular-nums">
                        <CalendarClock className="h-3 w-3 text-slate-400" />
                        {formatShortDate(evt.date)}
                      </div>
                      <div
                        className={cn(
                          'mt-0.5 text-[10px] font-medium tabular-nums',
                          days <= 3 ? 'text-red-600' : days <= 10 ? 'text-amber-600' : 'text-slate-400'
                        )}
                      >
                        {days === 0 ? 'Today' : `In ${days}d`}
                      </div>
                    </div>
                  </Link>
                )
              })
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Live audit trail of operational updates</CardDescription>
            </div>
            <Clock className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="relative space-y-3 before:absolute before:left-1.5 before:top-2 before:h-[calc(100%-16px)] before:w-px before:bg-slate-200">
              {data.activities.slice(0, 7).map((act) => (
                <div key={act.id} className="relative pl-5">
                  <span className="absolute left-0 top-1.5 h-3 w-3 rounded-full border-2 border-white bg-blue-500 ring-1 ring-slate-200" />
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-xs font-medium text-slate-900">
                      {act.action}: <span className="font-normal text-slate-600">{act.entityName}</span>
                    </p>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">{act.details}</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">
                    {act.actor} · {formatDateTime(act.timestamp)}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function KpiCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone,
  to,
}: {
  label: string
  value: string
  subtext: string
  icon: React.ComponentType<{ className?: string }>
  tone: 'blue' | 'indigo' | 'emerald' | 'amber' | 'red'
  to: string
}) {
  const iconTone: Record<typeof tone, string> = {
    blue: 'bg-blue-50 text-blue-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
  }

  return (
    <Link to={to} className="group block">
      <Card className="transition-colors hover:border-blue-300">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">{label}</span>
            <div className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-md', iconTone[tone])}>
              <Icon className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {value}
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600" />
          </div>
          <p className="mt-1 truncate text-[11px] text-slate-500">{subtext}</p>
        </CardContent>
      </Card>
    </Link>
  )
}
