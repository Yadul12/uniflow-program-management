import * as React from 'react'
import {
  Award,
  Building2,
  CalendarRange,
  Download,
  FileSpreadsheet,
  GraduationCap,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react'
import { useUniFlow } from '@/store/UniFlowContext'
import { computeCohortMetrics } from '@/lib/healthEngine'
import { exportToCSV, exportToExcel, type ExportColumn } from '@/lib/exporters'
import { cn, daysUntil, formatDate, toISODate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/ui/feedback'
import { useToast } from '@/components/ui/toast'

type ReportId =
  | 'weekly'
  | 'university'
  | 'cohort'
  | 'attendance'
  | 'enrollment'
  | 'certification'
  | 'risk'

interface ReportDefinition {
  id: ReportId
  label: string
  description: string
  icon: React.ComponentType<{ className?: string }>
}

const REPORT_DEFS: ReportDefinition[] = [
  {
    id: 'weekly',
    label: 'Weekly Delivery Report',
    description: 'Program-by-program weekly sessions, attendance, assignments, open issues, and health score.',
    icon: CalendarRange,
  },
  {
    id: 'university',
    label: 'University-wise Report',
    description: 'Partner university portfolio totals, active cohorts, learners, attendance, and renewal status.',
    icon: Building2,
  },
  {
    id: 'cohort',
    label: 'Cohort-wise Report',
    description: 'Cohort capacity, lead faculty, delivery progress, attendance, assignments, and certification status.',
    icon: GraduationCap,
  },
  {
    id: 'attendance',
    label: 'Attendance Report',
    description: 'Attendance benchmark variance, engagement index, and at-risk learner counts across cohorts.',
    icon: UserCheck,
  },
  {
    id: 'enrollment',
    label: 'Enrollment Report',
    description: 'Target vs actual learner intake, fill rate %, active learners, and certified completions.',
    icon: Users,
  },
  {
    id: 'certification',
    label: 'Certification Report',
    description: 'Certified, eligible, pending review, and at-risk learners relative to certification deadlines.',
    icon: Award,
  },
  {
    id: 'risk',
    label: 'Risk & Issue Report',
    description: 'Complete register of operational issues, severity, escalation tiers, owners, and SLA deadlines.',
    icon: ShieldAlert,
  },
]

export function ReportsPage() {
  const { data, healthByProgram, logActivity } = useUniFlow()
  const { toast } = useToast()

  const [selectedReport, setSelectedReport] = React.useState<ReportId>('weekly')
  const [univFilter, setUnivFilter] = React.useState('all')
  const [progFilter, setProgFilter] = React.useState('all')
  const [exporting, setExporting] = React.useState<'csv' | 'xlsx' | null>(null)

  const activePrograms = React.useMemo(() => {
    return data.programs.filter((p) => {
      if (univFilter !== 'all' && p.universityId !== univFilter) return false
      if (progFilter !== 'all' && p.id !== progFilter) return false
      return true
    })
  }, [data.programs, univFilter, progFilter])

  const activeProgramIds = React.useMemo(
    () => new Set(activePrograms.map((p) => p.id)),
    [activePrograms]
  )

  const activeCohorts = React.useMemo(
    () => data.cohorts.filter((c) => activeProgramIds.has(c.programId)),
    [data.cohorts, activeProgramIds]
  )

  const activeDef = REPORT_DEFS.find((r) => r.id === selectedReport)!

  // Build report schema & live rows dynamically from actual store data
  const reportTable = React.useMemo<{
    columns: ExportColumn[]
    rows: Record<string, string | number>[]
    highlights: Array<{ label: string; value: string }>
  }>(() => {
    if (selectedReport === 'weekly') {
      const columns: ExportColumn[] = [
        { key: 'programCode', header: 'Program Code', width: 14 },
        { key: 'programName', header: 'Program Name', width: 34 },
        { key: 'university', header: 'University', width: 24 },
        { key: 'manager', header: 'Program Manager', width: 18 },
        { key: 'learners', header: 'Learners', width: 12, type: 'number' },
        { key: 'avgAttendance', header: 'Avg Attendance (%)', width: 18, type: 'number' },
        { key: 'avgAssignments', header: 'Assignments (%)', width: 16, type: 'number' },
        { key: 'calendarAdherence', header: 'Calendar Adherence (%)', width: 20, type: 'number' },
        { key: 'openIssues', header: 'Open Issues', width: 13, type: 'number' },
        { key: 'healthScore', header: 'Health Score', width: 14, type: 'number' },
        { key: 'healthStatus', header: 'Health Classification', width: 20 },
      ]

      const rows = activePrograms.map((p) => {
        const h = healthByProgram[p.id]
        const u = data.universities.find((x) => x.id === p.universityId)
        return {
          programCode: p.code,
          programName: p.name,
          university: u?.name ?? '',
          manager: p.programManager,
          learners: h?.metrics.learnerCount ?? 0,
          avgAttendance: h?.metrics.avgAttendance ?? 0,
          avgAssignments: h?.metrics.avgAssignmentCompletion ?? 0,
          calendarAdherence: h?.metrics.calendarAdherence ?? 100,
          openIssues: h?.metrics.openIssuesCount ?? 0,
          healthScore: h?.score ?? 0,
          healthStatus: h?.status ?? 'Healthy',
        }
      })

      const avgHealth =
        rows.length > 0
          ? Math.round(rows.reduce((s, r) => s + Number(r.healthScore), 0) / rows.length)
          : 0
      const totalOpen = rows.reduce((s, r) => s + Number(r.openIssues), 0)

      return {
        columns,
        rows,
        highlights: [
          { label: 'Programs Included', value: String(rows.length) },
          { label: 'Portfolio Avg Health', value: `${avgHealth}/100` },
          { label: 'Open Operational Issues', value: String(totalOpen) },
          { label: 'Report Date', value: formatDate(toISODate(new Date())) },
        ],
      }
    }

    if (selectedReport === 'university') {
      const columns: ExportColumn[] = [
        { key: 'university', header: 'University Name', width: 28 },
        { key: 'status', header: 'Partnership Status', width: 18 },
        { key: 'contact', header: 'Executive Contact', width: 22 },
        { key: 'programs', header: 'Programs', width: 12, type: 'number' },
        { key: 'cohorts', header: 'Cohorts', width: 12, type: 'number' },
        { key: 'learners', header: 'Learners', width: 12, type: 'number' },
        { key: 'avgAttendance', header: 'Avg Attendance (%)', width: 18, type: 'number' },
        { key: 'certRate', header: 'Cert Readiness (%)', width: 18, type: 'number' },
        { key: 'openIssues', header: 'Open Issues', width: 13, type: 'number' },
        { key: 'renewalDate', header: 'Renewal Date', width: 16 },
      ]

      const univs = data.universities.filter((u) => univFilter === 'all' || u.id === univFilter)
      const rows = univs.map((u) => {
        const uProgs = activePrograms.filter((p) => p.universityId === u.id)
        const uProgIds = new Set(uProgs.map((p) => p.id))
        const uCohorts = data.cohorts.filter((c) => uProgIds.has(c.programId))
        const uLearners = data.learners.filter((l) => uProgIds.has(l.programId))
        const uIssues = data.issues.filter((i) => uProgIds.has(i.programId) && i.status !== 'Resolved')
        const avgAtt =
          uLearners.length > 0
            ? Number((uLearners.reduce((s, l) => s + l.attendanceRate, 0) / uLearners.length).toFixed(1))
            : 0
        const certElig = uLearners.filter(
          (l) => l.certificationStatus === 'Certified' || l.certificationStatus === 'Eligible'
        ).length
        const certRate =
          uLearners.length > 0 ? Number(((certElig / uLearners.length) * 100).toFixed(1)) : 0
        return {
          university: u.name,
          status: u.partnershipStatus,
          contact: u.contactPerson,
          programs: uProgs.length,
          cohorts: uCohorts.length,
          learners: uLearners.length,
          avgAttendance: avgAtt,
          certRate,
          openIssues: uIssues.length,
          renewalDate: u.renewalDate,
        }
      })

      return {
        columns,
        rows,
        highlights: [
          { label: 'Universities', value: String(rows.length) },
          { label: 'Total Learners', value: String(rows.reduce((s, r) => s + Number(r.learners), 0)) },
          { label: 'Total Programs', value: String(rows.reduce((s, r) => s + Number(r.programs), 0)) },
          {
            label: 'Renewals ≤ 60d',
            value: String(univs.filter((u) => daysUntil(u.renewalDate) <= 60).length),
          },
        ],
      }
    }

    if (selectedReport === 'cohort') {
      const columns: ExportColumn[] = [
        { key: 'code', header: 'Cohort Code', width: 15 },
        { key: 'name', header: 'Cohort Name', width: 32 },
        { key: 'program', header: 'Program', width: 30 },
        { key: 'faculty', header: 'Lead Faculty', width: 22 },
        { key: 'learners', header: 'Enrolled', width: 11, type: 'number' },
        { key: 'capacity', header: 'Capacity', width: 11, type: 'number' },
        { key: 'progress', header: 'Progress (%)', width: 14, type: 'number' },
        { key: 'attendance', header: 'Attendance (%)', width: 15, type: 'number' },
        { key: 'assignments', header: 'Assignments (%)', width: 15, type: 'number' },
        { key: 'certStatus', header: 'Cert Status', width: 15 },
        { key: 'status', header: 'Cohort Status', width: 14 },
      ]

      const rows = activeCohorts.map((c) => {
        const p = data.programs.find((x) => x.id === c.programId)
        const f = data.faculty.find((x) => x.id === c.leadFacultyId)
        const m = computeCohortMetrics(c.id, data.learners)
        return {
          code: c.code,
          name: c.name,
          program: p?.name ?? '',
          faculty: f?.name ?? 'Unassigned',
          learners: m.learnerCount,
          capacity: c.capacity,
          progress: c.progress,
          attendance: m.avgAttendance,
          assignments: m.avgAssignmentCompletion,
          certStatus: c.certificationStatus,
          status: c.status,
        }
      })

      return {
        columns,
        rows,
        highlights: [
          { label: 'Cohorts', value: String(rows.length) },
          { label: 'Total Enrolled', value: String(rows.reduce((s, r) => s + Number(r.learners), 0)) },
          {
            label: 'At-Risk Cohorts',
            value: String(rows.filter((r) => r.status === 'At Risk').length),
          },
          {
            label: 'Avg Progress',
            value: `${rows.length ? Math.round(rows.reduce((s, r) => s + Number(r.progress), 0) / rows.length) : 0}%`,
          },
        ],
      }
    }

    if (selectedReport === 'attendance') {
      const columns: ExportColumn[] = [
        { key: 'cohortCode', header: 'Cohort', width: 15 },
        { key: 'program', header: 'Program', width: 30 },
        { key: 'learners', header: 'Learners', width: 11, type: 'number' },
        { key: 'avgAttendance', header: 'Avg Attendance (%)', width: 18, type: 'number' },
        { key: 'target', header: 'Target (%)', width: 12, type: 'number' },
        { key: 'variance', header: 'Variance (%)', width: 14, type: 'number' },
        { key: 'engagement', header: 'Engagement', width: 13, type: 'number' },
        { key: 'atRiskLearners', header: 'Learners < 70%', width: 16, type: 'number' },
        { key: 'standing', header: 'Standing', width: 16 },
      ]

      const target = data.settings.attendanceTarget
      const rows = activeCohorts.map((c) => {
        const p = data.programs.find((x) => x.id === c.programId)
        const m = computeCohortMetrics(c.id, data.learners)
        const variance = Number((m.avgAttendance - target).toFixed(1))
        const standing =
          m.avgAttendance >= target
            ? 'On Target'
            : m.avgAttendance >= 72
            ? 'Needs Attention'
            : 'Critical'
        return {
          cohortCode: c.code,
          program: p?.name ?? '',
          learners: m.learnerCount,
          avgAttendance: m.avgAttendance,
          target,
          variance,
          engagement: m.avgEngagement,
          atRiskLearners: m.atRiskLearnersCount,
          standing,
        }
      })

      const belowTarget = rows.filter((r) => Number(r.avgAttendance) < target).length
      const totalAtRisk = rows.reduce((s, r) => s + Number(r.atRiskLearners), 0)
      return {
        columns,
        rows,
        highlights: [
          { label: 'Target Benchmark', value: `${target}%` },
          { label: 'Cohorts Below Target', value: String(belowTarget) },
          { label: 'Learners Flagged At Risk', value: String(totalAtRisk) },
          {
            label: 'Lowest Cohort',
            value: rows.length
              ? `${Math.min(...rows.map((r) => Number(r.avgAttendance)))}%`
              : '—',
          },
        ],
      }
    }

    if (selectedReport === 'enrollment') {
      const columns: ExportColumn[] = [
        { key: 'programCode', header: 'Code', width: 14 },
        { key: 'programName', header: 'Program', width: 34 },
        { key: 'university', header: 'University', width: 24 },
        { key: 'target', header: 'Target Seats', width: 14, type: 'number' },
        { key: 'actual', header: 'Actual Enrolled', width: 15, type: 'number' },
        { key: 'fillRate', header: 'Fill Rate (%)', width: 14, type: 'number' },
        { key: 'active', header: 'Active', width: 10, type: 'number' },
        { key: 'atRisk', header: 'At Risk', width: 10, type: 'number' },
        { key: 'completed', header: 'Completed', width: 12, type: 'number' },
      ]

      const rows = activePrograms.map((p) => {
        const u = data.universities.find((x) => x.id === p.universityId)
        const pLearners = data.learners.filter((l) => l.programId === p.id)
        const fillRate = Number(((pLearners.length / Math.max(1, p.enrollmentTarget)) * 100).toFixed(1))
        return {
          programCode: p.code,
          programName: p.name,
          university: u?.name ?? '',
          target: p.enrollmentTarget,
          actual: pLearners.length,
          fillRate,
          active: pLearners.filter((l) => l.status === 'Active').length,
          atRisk: pLearners.filter((l) => l.status === 'At Risk').length,
          completed: pLearners.filter((l) => l.status === 'Completed').length,
        }
      })

      const totalTarget = rows.reduce((s, r) => s + Number(r.target), 0)
      const totalActual = rows.reduce((s, r) => s + Number(r.actual), 0)
      return {
        columns,
        rows,
        highlights: [
          { label: 'Total Target Seats', value: totalTarget.toLocaleString() },
          { label: 'Actual Enrolment', value: totalActual.toLocaleString() },
          {
            label: 'Portfolio Fill Rate',
            value: `${totalTarget ? ((totalActual / totalTarget) * 100).toFixed(1) : 0}%`,
          },
          { label: 'Programs', value: String(rows.length) },
        ],
      }
    }

    if (selectedReport === 'certification') {
      const columns: ExportColumn[] = [
        { key: 'cohortCode', header: 'Cohort', width: 14 },
        { key: 'program', header: 'Program', width: 32 },
        { key: 'deadline', header: 'Cert Deadline', width: 15 },
        { key: 'daysLeft', header: 'Days Remaining', width: 15, type: 'number' },
        { key: 'total', header: 'Learners', width: 11, type: 'number' },
        { key: 'certified', header: 'Certified', width: 11, type: 'number' },
        { key: 'eligible', header: 'Eligible', width: 11, type: 'number' },
        { key: 'pending', header: 'Pending Review', width: 15, type: 'number' },
        { key: 'atRisk', header: 'At Risk', width: 11, type: 'number' },
        { key: 'readiness', header: 'Readiness (%)', width: 14, type: 'number' },
      ]

      const rows = activeCohorts.map((c) => {
        const p = data.programs.find((x) => x.id === c.programId)
        const cLearners = data.learners.filter((l) => l.cohortId === c.id)
        const certified = cLearners.filter((l) => l.certificationStatus === 'Certified').length
        const eligible = cLearners.filter((l) => l.certificationStatus === 'Eligible').length
        const pending = cLearners.filter((l) => l.certificationStatus === 'Pending Review').length
        const atRisk = cLearners.filter((l) => l.certificationStatus === 'At Risk').length
        const readiness = cLearners.length
          ? Number((((certified + eligible) / cLearners.length) * 100).toFixed(1))
          : 0
        return {
          cohortCode: c.code,
          program: p?.name ?? '',
          deadline: c.certificationDate,
          daysLeft: daysUntil(c.certificationDate),
          total: cLearners.length,
          certified,
          eligible,
          pending,
          atRisk,
          readiness,
        }
      })

      return {
        columns,
        rows,
        highlights: [
          { label: 'Certified Learners', value: String(rows.reduce((s, r) => s + Number(r.certified), 0)) },
          { label: 'Eligible Now', value: String(rows.reduce((s, r) => s + Number(r.eligible), 0)) },
          { label: 'Pending Review', value: String(rows.reduce((s, r) => s + Number(r.pending), 0)) },
          {
            label: 'Deadlines ≤ 14d',
            value: String(rows.filter((r) => Number(r.daysLeft) >= 0 && Number(r.daysLeft) <= 14).length),
          },
        ],
      }
    }

    // Risk & Issue Report
    const columns: ExportColumn[] = [
      { key: 'code', header: 'Issue Code', width: 12 },
      { key: 'title', header: 'Issue Title', width: 38 },
      { key: 'program', header: 'Affected Program', width: 28 },
      { key: 'category', header: 'Category', width: 20 },
      { key: 'priority', header: 'Priority', width: 12 },
      { key: 'status', header: 'Status', width: 14 },
      { key: 'escalation', header: 'Escalation', width: 20 },
      { key: 'owner', header: 'Owner', width: 16 },
      { key: 'deadline', header: 'Resolution Deadline', width: 18 },
    ]

    const filteredIssues = data.issues.filter((i) => activeProgramIds.has(i.programId))
    const rows = filteredIssues.map((i) => {
      const p = data.programs.find((x) => x.id === i.programId)
      return {
        code: i.code,
        title: i.title,
        program: p?.name ?? '',
        category: i.category,
        priority: i.priority,
        status: i.status,
        escalation: i.escalationStatus,
        owner: i.owner,
        deadline: i.resolutionDeadline,
      }
    })

    return {
      columns,
      rows,
      highlights: [
        { label: 'Total Issues', value: String(rows.length) },
        { label: 'Open / Active', value: String(rows.filter((r) => r.status !== 'Resolved').length) },
        {
          label: 'Critical Priority',
          value: String(rows.filter((r) => r.priority === 'Critical' && r.status !== 'Resolved').length),
        },
        { label: 'Resolved', value: String(rows.filter((r) => r.status === 'Resolved').length) },
      ],
    }
  }, [selectedReport, activePrograms, activeProgramIds, activeCohorts, data, healthByProgram, univFilter])

  const handleExportCSV = () => {
    setExporting('csv')
    try {
      const fileSlug = `uniflow-${selectedReport}-report-${toISODate(new Date())}.csv`
      exportToCSV(fileSlug, reportTable.columns, reportTable.rows)
      logActivity('Exported CSV', 'Report', activeDef.label, `Exported ${reportTable.rows.length} rows to ${fileSlug}.`)
      toast('CSV exported', { description: `Downloaded ${fileSlug} (${reportTable.rows.length} rows).` })
    } finally {
      setExporting(null)
    }
  }

  const handleExportExcel = async () => {
    setExporting('xlsx')
    try {
      const fileSlug = `uniflow-${selectedReport}-report-${toISODate(new Date())}.xlsx`
      await exportToExcel(fileSlug, reportTable.columns, reportTable.rows)
      logActivity('Exported Excel', 'Report', activeDef.label, `Exported ${reportTable.rows.length} rows to ${fileSlug}.`)
      toast('Excel workbook exported', { description: `Downloaded ${fileSlug} (${reportTable.rows.length} rows).` })
    } finally {
      setExporting(null)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports & Executive MIS"
        description="Generate live, audit-ready operational reports derived directly from UniFlow records with instant CSV and Excel (.xlsx) exports."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleExportCSV} disabled={exporting !== null}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            <Button size="sm" onClick={handleExportExcel} disabled={exporting !== null}>
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Export Excel (.xlsx)
            </Button>
          </>
        }
      />

      {/* 7 Report Type Selector Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-7">
        {REPORT_DEFS.map((rep) => {
          const Icon = rep.icon
          const active = rep.id === selectedReport
          return (
            <button
              key={rep.id}
              type="button"
              onClick={() => setSelectedReport(rep.id)}
              className={cn(
                'flex flex-col items-start rounded-lg border p-3 text-left transition-colors',
                active
                  ? 'border-blue-600 bg-blue-50/60 text-blue-950 shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              )}
            >
              <Icon className={cn('h-4 w-4', active ? 'text-blue-600' : 'text-slate-400')} />
              <span className="mt-2 text-xs font-semibold leading-snug">{rep.label}</span>
            </button>
          )
        })}
      </div>

      {/* Filters & Report Meta */}
      <Card>
        <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle>{activeDef.label}</CardTitle>
              <Badge variant="default">{reportTable.rows.length} rows</Badge>
            </div>
            <CardDescription className="mt-1">{activeDef.description}</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <NativeSelect
              aria-label="Filter report by university"
              value={univFilter}
              onChange={(e) => {
                setUnivFilter(e.target.value)
                setProgFilter('all')
              }}
              className="h-8 w-44 text-xs"
            >
              <option value="all">All Universities</option>
              {data.universities.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </NativeSelect>
            <NativeSelect
              aria-label="Filter report by program"
              value={progFilter}
              onChange={(e) => setProgFilter(e.target.value)}
              className="h-8 w-52 text-xs"
            >
              <option value="all">All Programs</option>
              {data.programs
                .filter((p) => univFilter === 'all' || p.universityId === univFilter)
                .map((p) => (
                  <option key={p.id} value={p.id}>{p.code} · {p.name}</option>
                ))}
            </NativeSelect>
          </div>
        </CardHeader>

        {/* Highlight Summary Row */}
        <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 border-b border-slate-100 bg-slate-50/60 sm:grid-cols-4 sm:divide-y-0">
          {reportTable.highlights.map((hl) => (
            <div key={hl.label} className="px-4 py-3">
              <div className="text-[11px] text-slate-500">{hl.label}</div>
              <div className="mt-0.5 text-base font-semibold text-slate-900 tabular-nums">{hl.value}</div>
            </div>
          ))}
        </div>

        {/* Live Data Preview Table */}
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  {reportTable.columns.map((col) => (
                    <th
                      key={col.key}
                      className={cn('px-4 py-2.5 whitespace-nowrap', col.type === 'number' && 'text-right')}
                    >
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportTable.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    {reportTable.columns.map((col) => {
                      const val = row[col.key]
                      return (
                        <td
                          key={col.key}
                          className={cn(
                            'px-4 py-2.5 text-slate-700',
                            col.type === 'number' && 'text-right font-medium tabular-nums text-slate-900'
                          )}
                        >
                          {String(val ?? '—')}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
