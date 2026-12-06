export type PartnershipStatus = 'Active' | 'Onboarding' | 'Renewal Due' | 'Paused'

export interface University {
  id: string
  name: string
  partnershipStatus: PartnershipStatus
  contactPerson: string
  email: string
  phone: string
  location: string
  tier: 'Strategic' | 'Premier' | 'Standard'
  partnershipStartDate: string // YYYY-MM-DD
  renewalDate: string // YYYY-MM-DD
  notes?: string
}

export type DeliveryStatus = 'Active' | 'Enrolling' | 'At Risk' | 'Completed' | 'On Hold'

export interface Program {
  id: string
  code: string
  name: string
  universityId: string
  category: string
  programManager: string
  startDate: string
  endDate: string
  certificationDeadline: string
  enrollmentTarget: number
  deliveryStatus: DeliveryStatus
  completionProgress: number // 0-100
  description: string
}

export interface Faculty {
  id: string
  name: string
  email: string
  title: string
  department: string
  universityId: string
  specialization: string
  status: 'Active' | 'Guest' | 'On Leave'
  rating: number
}

export type CohortStatus = 'Active' | 'Upcoming' | 'Completed' | 'At Risk'
export type CohortCertificationStatus = 'Not Started' | 'In Review' | 'On Track' | 'At Risk' | 'Completed'

export interface Cohort {
  id: string
  code: string
  name: string
  programId: string
  leadFacultyId: string
  supportFacultyIds: string[]
  startDate: string
  endDate: string
  certificationDate: string
  capacity: number
  status: CohortStatus
  progress: number // 0-100
  certificationStatus: CohortCertificationStatus
}

export type LearnerCertStatus = 'In Progress' | 'Eligible' | 'Certified' | 'Pending Review' | 'At Risk'
export type LearnerStatus = 'Active' | 'At Risk' | 'Completed' | 'Deferred'

export interface Learner {
  id: string
  studentCode: string
  name: string
  email: string
  programId: string
  cohortId: string
  enrolledAt: string // YYYY-MM-DD
  attendanceRate: number // 0-100
  assignmentCompletion: number // 0-100
  engagementScore: number // 0-100
  certificationStatus: LearnerCertStatus
  status: LearnerStatus
}

export type AcademicEventType =
  | 'Lecture'
  | 'Assignment'
  | 'Examination'
  | 'Faculty Session'
  | 'University Meeting'
  | 'Certification Deadline'

export type EventStatus = 'Scheduled' | 'Completed' | 'Delayed' | 'Missed' | 'Cancelled'

export interface AcademicEvent {
  id: string
  title: string
  type: AcademicEventType
  programId: string
  cohortId?: string
  facultyId?: string
  date: string // YYYY-MM-DD
  startTime: string // HH:MM (24h)
  endTime: string // HH:MM (24h)
  status: EventStatus
  location: string
  notes?: string
  scenarioTag?: string
}

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent'
export type TaskStatus = 'To Do' | 'In Progress' | 'Blocked' | 'Completed'

export interface TaskItem {
  id: string
  title: string
  description: string
  programId?: string
  cohortId?: string
  assignee: string
  category: 'Academic Ops' | 'Faculty Coordination' | 'Learner Support' | 'University Liaison' | 'Certification'
  priority: TaskPriority
  status: TaskStatus
  dueDate: string
  createdAt: string
}

export type IssuePriority = 'Low' | 'Medium' | 'High' | 'Critical'
export type IssueStatus = 'Open' | 'In Progress' | 'Mitigated' | 'Resolved'
export type EscalationStatus = 'None' | 'Watchlist' | 'Escalated to Dean' | 'Executive Escalation'

export interface ResolutionHistoryEntry {
  id: string
  timestamp: string
  actor: string
  action: string
  note: string
}

export interface RiskIssue {
  id: string
  code: string
  title: string
  description: string
  category:
    | 'Examination Delay'
    | 'Attendance Drop'
    | 'Faculty Absence'
    | 'Certification Risk'
    | 'LMS / Tech'
    | 'University Escalation'
    | 'Curriculum'
  priority: IssuePriority
  status: IssueStatus
  escalationStatus: EscalationStatus
  owner: string
  programId: string
  cohortId?: string
  resolutionDeadline: string
  createdAt: string
  scenarioTag?: string
  resolutionHistory: ResolutionHistoryEntry[]
}

export interface ActivityLog {
  id: string
  timestamp: string
  actor: string
  action: string
  entityType: 'University' | 'Program' | 'Cohort' | 'Learner' | 'Calendar' | 'Task' | 'Issue' | 'Report' | 'System'
  entityName: string
  details: string
}

export interface WorkspaceSettings {
  organizationName: string
  academicYear: string
  attendanceTarget: number
  assignmentTarget: number
  engagementTarget: number
  calendarAdherenceTarget: number
  enableConflictAlerts: boolean
  enableDeadlineAlerts: boolean
}

export interface UserProfile {
  id: string
  name: string
  email: string
  role: 'Program Director' | 'Senior Program Manager' | 'Academic Operations Lead'
  department: string
  authMode: 'demo' | 'supabase'
}

export type HealthClassification = 'Healthy' | 'Needs Attention' | 'Critical'

export interface HealthFactor {
  key: 'attendance' | 'assignments' | 'calendar' | 'engagement' | 'issues'
  label: string
  weight: number
  actualValue: number
  displayValue: string
  targetDisplay: string
  status: HealthClassification
  scoreContribution: number
  maxPoints: number
  detail: string
}

export interface ProgramHealthReport {
  programId: string
  score: number // 0-100
  status: HealthClassification
  factors: HealthFactor[]
  reasons: string[]
  metrics: {
    learnerCount: number
    cohortCount: number
    avgAttendance: number
    avgAssignmentCompletion: number
    avgEngagement: number
    calendarAdherence: number
    certificationRate: number
    openIssuesCount: number
    openCriticalIssuesCount: number
    delayedOrMissedEventsCount: number
    scheduleConflictsCount: number
  }
}

export interface EventConflict {
  eventId: string
  conflictingEventId: string
  reason: string
  severity: 'High' | 'Medium'
}

export interface UniFlowStoreData {
  version: number
  seededAt: string
  universities: University[]
  programs: Program[]
  faculty: Faculty[]
  cohorts: Cohort[]
  learners: Learner[]
  events: AcademicEvent[]
  tasks: TaskItem[]
  issues: RiskIssue[]
  activities: ActivityLog[]
  settings: WorkspaceSettings
}
