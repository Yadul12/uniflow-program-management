import type {
  AcademicEvent,
  Cohort,
  EventConflict,
  HealthClassification,
  HealthFactor,
  Learner,
  Program,
  ProgramHealthReport,
  RiskIssue,
  WorkspaceSettings,
} from '@/types/uniflow'
import { daysUntil } from '@/lib/utils'

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

export function eventsOverlap(a: AcademicEvent, b: AcademicEvent): boolean {
  if (a.date !== b.date) return false
  if (a.status === 'Cancelled' || b.status === 'Cancelled') return false
  const aStart = timeToMinutes(a.startTime)
  const aEnd = timeToMinutes(a.endTime)
  const bStart = timeToMinutes(b.startTime)
  const bEnd = timeToMinutes(b.endTime)
  return aStart < bEnd && bStart < aEnd
}

export function detectEventConflicts(
  events: AcademicEvent[],
  candidate?: AcademicEvent
): EventConflict[] {
  const conflicts: EventConflict[] = []
  const list = candidate ? [...events.filter((e) => e.id !== candidate.id), candidate] : events

  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i]
      const b = list[j]
      if (candidate && a.id !== candidate.id && b.id !== candidate.id) continue
      if (!eventsOverlap(a, b)) continue

      if (a.facultyId && b.facultyId && a.facultyId === b.facultyId) {
        conflicts.push({
          eventId: a.id,
          conflictingEventId: b.id,
          reason: `Faculty double-booked: "${a.title}" overlaps with "${b.title}" (${a.startTime}–${a.endTime})`,
          severity: 'High',
        })
      } else if (a.cohortId && b.cohortId && a.cohortId === b.cohortId) {
        conflicts.push({
          eventId: a.id,
          conflictingEventId: b.id,
          reason: `Cohort schedule overlap: "${a.title}" overlaps with "${b.title}" (${a.startTime}–${a.endTime})`,
          severity: 'High',
        })
      }
    }
  }

  return conflicts
}

export interface CohortDerivedMetrics {
  learnerCount: number
  avgAttendance: number
  avgAssignmentCompletion: number
  avgEngagement: number
  certifiedCount: number
  eligibleCount: number
  atRiskLearnersCount: number
  certificationRate: number
}

export function computeCohortMetrics(cohortId: string, learners: Learner[]): CohortDerivedMetrics {
  const cohortLearners = learners.filter((l) => l.cohortId === cohortId)
  const count = cohortLearners.length
  if (count === 0) {
    return {
      learnerCount: 0,
      avgAttendance: 0,
      avgAssignmentCompletion: 0,
      avgEngagement: 0,
      certifiedCount: 0,
      eligibleCount: 0,
      atRiskLearnersCount: 0,
      certificationRate: 0,
    }
  }

  const avgAttendance =
    cohortLearners.reduce((sum, l) => sum + l.attendanceRate, 0) / count
  const avgAssignmentCompletion =
    cohortLearners.reduce((sum, l) => sum + l.assignmentCompletion, 0) / count
  const avgEngagement =
    cohortLearners.reduce((sum, l) => sum + l.engagementScore, 0) / count
  const certifiedCount = cohortLearners.filter((l) => l.certificationStatus === 'Certified').length
  const eligibleCount = cohortLearners.filter(
    (l) => l.certificationStatus === 'Eligible' || l.certificationStatus === 'Certified'
  ).length
  const atRiskLearnersCount = cohortLearners.filter(
    (l) => l.status === 'At Risk' || l.attendanceRate < 70 || l.certificationStatus === 'At Risk'
  ).length

  return {
    learnerCount: count,
    avgAttendance: Number(avgAttendance.toFixed(1)),
    avgAssignmentCompletion: Number(avgAssignmentCompletion.toFixed(1)),
    avgEngagement: Number(avgEngagement.toFixed(1)),
    certifiedCount,
    eligibleCount,
    atRiskLearnersCount,
    certificationRate: Number(((eligibleCount / count) * 100).toFixed(1)),
  }
}

export function evaluateProgramHealth(
  program: Program,
  cohorts: Cohort[],
  learners: Learner[],
  events: AcademicEvent[],
  issues: RiskIssue[],
  settings: WorkspaceSettings
): ProgramHealthReport {
  const programCohorts = cohorts.filter((c) => c.programId === program.id)
  const programLearners = learners.filter((l) => l.programId === program.id)
  const programEvents = events.filter((e) => e.programId === program.id)
  const programIssues = issues.filter((i) => i.programId === program.id)
  const openIssues = programIssues.filter((i) => i.status !== 'Resolved')
  const openCriticalIssues = openIssues.filter(
    (i) => i.priority === 'Critical' || i.escalationStatus === 'Executive Escalation' || i.escalationStatus === 'Escalated to Dean'
  )

  const learnerCount = programLearners.length
  const avgAttendance =
    learnerCount > 0
      ? Number((programLearners.reduce((s, l) => s + l.attendanceRate, 0) / learnerCount).toFixed(1))
      : 85
  const avgAssignmentCompletion =
    learnerCount > 0
      ? Number((programLearners.reduce((s, l) => s + l.assignmentCompletion, 0) / learnerCount).toFixed(1))
      : 82
  const avgEngagement =
    learnerCount > 0
      ? Number((programLearners.reduce((s, l) => s + l.engagementScore, 0) / learnerCount).toFixed(1))
      : 80

  const eligibleOrCertified = programLearners.filter(
    (l) => l.certificationStatus === 'Certified' || l.certificationStatus === 'Eligible'
  ).length
  const certificationRate =
    learnerCount > 0 ? Number(((eligibleOrCertified / learnerCount) * 100).toFixed(1)) : 0

  const activeEvents = programEvents.filter((e) => e.status !== 'Cancelled')
  const delayedOrMissedEvents = activeEvents.filter(
    (e) => e.status === 'Delayed' || e.status === 'Missed'
  )
  const allConflicts = detectEventConflicts(events)
  const programEventIds = new Set(programEvents.map((e) => e.id))
  const scheduleConflictsCount = allConflicts.filter(
    (c) => programEventIds.has(c.eventId) || programEventIds.has(c.conflictingEventId)
  ).length

  const penaltyEvents = delayedOrMissedEvents.length + scheduleConflictsCount * 0.5
  const calendarAdherence =
    activeEvents.length > 0
      ? Number(Math.max(40, ((activeEvents.length - penaltyEvents) / activeEvents.length) * 100).toFixed(1))
      : 100

  // 1. Attendance factor (25 pts)
  const attTarget = settings.attendanceTarget
  const attStatus: HealthClassification =
    avgAttendance >= attTarget ? 'Healthy' : avgAttendance >= attTarget - 10 ? 'Needs Attention' : 'Critical'
  const attPoints = Number(Math.min(25, Math.max(0, (avgAttendance / attTarget) * 25)).toFixed(1))

  // 2. Assignment completion factor (20 pts)
  const asgTarget = settings.assignmentTarget
  const asgStatus: HealthClassification =
    avgAssignmentCompletion >= asgTarget
      ? 'Healthy'
      : avgAssignmentCompletion >= asgTarget - 12
      ? 'Needs Attention'
      : 'Critical'
  const asgPoints = Number(Math.min(20, Math.max(0, (avgAssignmentCompletion / asgTarget) * 20)).toFixed(1))

  // 3. Calendar adherence factor (20 pts)
  const calTarget = settings.calendarAdherenceTarget
  const calStatus: HealthClassification =
    calendarAdherence >= calTarget
      ? 'Healthy'
      : calendarAdherence >= calTarget - 12
      ? 'Needs Attention'
      : 'Critical'
  const calPoints = Number(Math.min(20, Math.max(0, (calendarAdherence / calTarget) * 20)).toFixed(1))

  // 4. Learner engagement factor (15 pts)
  const engTarget = settings.engagementTarget
  const engStatus: HealthClassification =
    avgEngagement >= engTarget ? 'Healthy' : avgEngagement >= engTarget - 12 ? 'Needs Attention' : 'Critical'
  const engPoints = Number(Math.min(15, Math.max(0, (avgEngagement / engTarget) * 15)).toFixed(1))

  // 5. Open critical / escalated issues (20 pts)
  const issueStatus: HealthClassification =
    openCriticalIssues.length === 0
      ? openIssues.length <= 2
        ? 'Healthy'
        : 'Needs Attention'
      : openCriticalIssues.length === 1
      ? 'Needs Attention'
      : 'Critical'
  const issueDeduction = openCriticalIssues.length * 9 + Math.max(0, openIssues.length - openCriticalIssues.length) * 2
  const issuePoints = Number(Math.max(0, 20 - issueDeduction).toFixed(1))

  const factors: HealthFactor[] = [
    {
      key: 'attendance',
      label: 'Attendance Rate',
      weight: 25,
      actualValue: avgAttendance,
      displayValue: `${avgAttendance}%`,
      targetDisplay: `≥ ${attTarget}%`,
      status: attStatus,
      scoreContribution: attPoints,
      maxPoints: 25,
      detail:
        attStatus === 'Healthy'
          ? `Cohort attendance is above the ${attTarget}% target.`
          : `Average attendance (${avgAttendance}%) is below the ${attTarget}% operational benchmark.`,
    },
    {
      key: 'assignments',
      label: 'Assignment Completion',
      weight: 20,
      actualValue: avgAssignmentCompletion,
      displayValue: `${avgAssignmentCompletion}%`,
      targetDisplay: `≥ ${asgTarget}%`,
      status: asgStatus,
      scoreContribution: asgPoints,
      maxPoints: 20,
      detail:
        asgStatus === 'Healthy'
          ? `Learner coursework submission pace is healthy.`
          : `Assignment completion (${avgAssignmentCompletion}%) lags the ${asgTarget}% target.`,
    },
    {
      key: 'calendar',
      label: 'Calendar Adherence',
      weight: 20,
      actualValue: calendarAdherence,
      displayValue: `${calendarAdherence}%`,
      targetDisplay: `≥ ${calTarget}%`,
      status: calStatus,
      scoreContribution: calPoints,
      maxPoints: 20,
      detail:
        delayedOrMissedEvents.length === 0 && scheduleConflictsCount === 0
          ? `All ${activeEvents.length} scheduled sessions are on track with zero conflicts.`
          : `${delayedOrMissedEvents.length} delayed/missed event(s) and ${scheduleConflictsCount} schedule conflict(s) detected.`,
    },
    {
      key: 'engagement',
      label: 'Learner Engagement',
      weight: 15,
      actualValue: avgEngagement,
      displayValue: `${avgEngagement}/100`,
      targetDisplay: `≥ ${engTarget}/100`,
      status: engStatus,
      scoreContribution: engPoints,
      maxPoints: 15,
      detail:
        engStatus === 'Healthy'
          ? `Active participation across live labs and forums.`
          : `Engagement score (${avgEngagement}) indicates declining learner participation.`,
    },
    {
      key: 'issues',
      label: 'Open Critical Issues',
      weight: 20,
      actualValue: openCriticalIssues.length,
      displayValue: `${openCriticalIssues.length} critical (${openIssues.length} total)`,
      targetDisplay: '0 critical',
      status: issueStatus,
      scoreContribution: issuePoints,
      maxPoints: 20,
      detail:
        openCriticalIssues.length === 0
          ? `${openIssues.length} routine open issue(s), no critical escalations.`
          : `${openCriticalIssues.length} open critical or escalated issue(s) requiring leadership action.`,
    },
  ]

  const score = Math.round(
    factors.reduce((sum, f) => sum + f.scoreContribution, 0)
  )

  // Transparent reasons list
  const reasons: string[] = []

  // Check cohort-specific severe attendance drop
  for (const cohort of programCohorts) {
    const cm = computeCohortMetrics(cohort.id, programLearners)
    if (cm.learnerCount > 0 && cm.avgAttendance < 72) {
      reasons.push(`Cohort ${cohort.code} attendance is critically low at ${cm.avgAttendance}% (threshold: ${attTarget}%).`)
    }
  }

  if (attStatus !== 'Healthy' && reasons.length === 0) {
    reasons.push(`Program attendance at ${avgAttendance}% falls below the ${attTarget}% benchmark.`)
  }
  if (asgStatus !== 'Healthy') {
    reasons.push(`Assignment completion (${avgAssignmentCompletion}%) is below the ${asgTarget}% target.`)
  }
  if (delayedOrMissedEvents.length > 0) {
    const examDelayed = delayedOrMissedEvents.some((e) => e.type === 'Examination' && e.status === 'Delayed')
    const missedSession = delayedOrMissedEvents.some((e) => e.status === 'Missed')
    if (examDelayed) {
      reasons.push(`Partner university examination delay impacting academic calendar adherence (${calendarAdherence}%).`)
    }
    if (missedSession) {
      reasons.push(`Unresolved missed faculty session requires rescheduling and learner makeup lab.`)
    }
    if (!examDelayed && !missedSession) {
      reasons.push(`${delayedOrMissedEvents.length} delayed academic event(s) lowering calendar adherence to ${calendarAdherence}%.`)
    }
  }
  if (scheduleConflictsCount > 0) {
    reasons.push(`${scheduleConflictsCount} active calendar scheduling conflict(s) detected.`)
  }
  if (openCriticalIssues.length > 0) {
    reasons.push(`${openCriticalIssues.length} open critical/escalated operational issue(s) unresolved.`)
  }

  const certDays = daysUntil(program.certificationDeadline)
  const certPressure = certDays >= 0 && certDays <= 14 && certificationRate < 85
  if (certPressure) {
    reasons.push(`Certification deadline in ${certDays} day(s) with ${certificationRate}% readiness (target ≥ 85%).`)
  }

  if (reasons.length === 0) {
    reasons.push('All five delivery dimensions are meeting or exceeding operational benchmarks.')
  }

  // Hard-gate + composite classification
  const hasCriticalCohort = programCohorts.some((c) => {
    const cm = computeCohortMetrics(c.id, programLearners)
    return cm.learnerCount > 0 && cm.avgAttendance < 68
  })

  let status: HealthClassification = 'Healthy'
  if (
    score < 68 ||
    openCriticalIssues.length >= 2 ||
    avgAttendance < 70 ||
    (hasCriticalCohort && openCriticalIssues.length >= 1) ||
    (certPressure && openCriticalIssues.length >= 1)
  ) {
    status = 'Critical'
  } else if (
    score < 83 ||
    openCriticalIssues.length === 1 ||
    attStatus !== 'Healthy' ||
    asgStatus !== 'Healthy' ||
    calStatus !== 'Healthy' ||
    certPressure
  ) {
    status = 'Needs Attention'
  }

  return {
    programId: program.id,
    score,
    status,
    factors,
    reasons,
    metrics: {
      learnerCount,
      cohortCount: programCohorts.length,
      avgAttendance,
      avgAssignmentCompletion,
      avgEngagement,
      calendarAdherence,
      certificationRate,
      openIssuesCount: openIssues.length,
      openCriticalIssuesCount: openCriticalIssues.length,
      delayedOrMissedEventsCount: delayedOrMissedEvents.length,
      scheduleConflictsCount,
    },
  }
}
