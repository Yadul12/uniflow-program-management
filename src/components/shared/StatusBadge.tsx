import { Badge, type BadgeProps } from '@/components/ui/badge'
import type {
  AcademicEventType,
  CohortCertificationStatus,
  CohortStatus,
  DeliveryStatus,
  EscalationStatus,
  EventStatus,
  HealthClassification,
  IssuePriority,
  IssueStatus,
  LearnerCertStatus,
  PartnershipStatus,
  TaskPriority,
  TaskStatus,
} from '@/types/uniflow'

export function HealthBadge({
  status,
  score,
}: {
  status: HealthClassification
  score?: number
}) {
  const variant: BadgeProps['variant'] =
    status === 'Healthy' ? 'success' : status === 'Needs Attention' ? 'warning' : 'danger'
  return (
    <Badge variant={variant} dot>
      <span>{status}</span>
      {score !== undefined && <span className="tabular-nums opacity-80">· {score}</span>}
    </Badge>
  )
}

export function PartnershipBadge({ status }: { status: PartnershipStatus }) {
  const map: Record<PartnershipStatus, BadgeProps['variant']> = {
    Active: 'success',
    Onboarding: 'default',
    'Renewal Due': 'warning',
    Paused: 'neutral',
  }
  return (
    <Badge variant={map[status]} dot>
      {status}
    </Badge>
  )
}

export function DeliveryBadge({ status }: { status: DeliveryStatus }) {
  const map: Record<DeliveryStatus, BadgeProps['variant']> = {
    Active: 'success',
    Enrolling: 'default',
    'At Risk': 'danger',
    Completed: 'neutral',
    'On Hold': 'warning',
  }
  return (
    <Badge variant={map[status]} dot>
      {status}
    </Badge>
  )
}

export function CohortStatusBadge({ status }: { status: CohortStatus }) {
  const map: Record<CohortStatus, BadgeProps['variant']> = {
    Active: 'success',
    Upcoming: 'default',
    Completed: 'neutral',
    'At Risk': 'danger',
  }
  return (
    <Badge variant={map[status]} dot>
      {status}
    </Badge>
  )
}

export function CertStatusBadge({ status }: { status: CohortCertificationStatus | LearnerCertStatus }) {
  const map: Record<string, BadgeProps['variant']> = {
    Certified: 'success',
    Completed: 'success',
    'On Track': 'success',
    Eligible: 'default',
    'In Progress': 'neutral',
    'Not Started': 'neutral',
    'In Review': 'warning',
    'Pending Review': 'warning',
    'At Risk': 'danger',
  }
  return <Badge variant={map[status] ?? 'neutral'}>{status}</Badge>
}

export function PriorityBadge({ priority }: { priority: IssuePriority | TaskPriority }) {
  const map: Record<string, BadgeProps['variant']> = {
    Critical: 'danger',
    Urgent: 'danger',
    High: 'warning',
    Medium: 'default',
    Low: 'neutral',
  }
  return <Badge variant={map[priority] ?? 'neutral'}>{priority}</Badge>
}

export function IssueStatusBadge({ status }: { status: IssueStatus }) {
  const map: Record<IssueStatus, BadgeProps['variant']> = {
    Open: 'danger',
    'In Progress': 'warning',
    Mitigated: 'default',
    Resolved: 'success',
  }
  return (
    <Badge variant={map[status]} dot>
      {status}
    </Badge>
  )
}

export function EscalationBadge({ status }: { status: EscalationStatus }) {
  const map: Record<EscalationStatus, BadgeProps['variant']> = {
    None: 'neutral',
    Watchlist: 'warning',
    'Escalated to Dean': 'danger',
    'Executive Escalation': 'danger',
  }
  return <Badge variant={map[status]}>{status}</Badge>
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const map: Record<TaskStatus, BadgeProps['variant']> = {
    'To Do': 'neutral',
    'In Progress': 'default',
    Blocked: 'danger',
    Completed: 'success',
  }
  return (
    <Badge variant={map[status]} dot>
      {status}
    </Badge>
  )
}

export function EventTypeBadge({ type }: { type: AcademicEventType }) {
  const map: Record<AcademicEventType, BadgeProps['variant']> = {
    Lecture: 'default',
    Assignment: 'indigo',
    Examination: 'danger',
    'Faculty Session': 'teal',
    'University Meeting': 'neutral',
    'Certification Deadline': 'warning',
  }
  return <Badge variant={map[type]}>{type}</Badge>
}

export function EventStatusBadge({ status }: { status: EventStatus }) {
  const map: Record<EventStatus, BadgeProps['variant']> = {
    Scheduled: 'default',
    Completed: 'success',
    Delayed: 'warning',
    Missed: 'danger',
    Cancelled: 'neutral',
  }
  return (
    <Badge variant={map[status]} dot>
      {status}
    </Badge>
  )
}

export const EVENT_TYPE_COLORS: Record<
  AcademicEventType,
  { pill: string; dot: string; border: string }
> = {
  Lecture: {
    pill: 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100',
    dot: 'bg-blue-600',
    border: 'border-l-blue-600',
  },
  Assignment: {
    pill: 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100',
    dot: 'bg-indigo-600',
    border: 'border-l-indigo-600',
  },
  Examination: {
    pill: 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100',
    dot: 'bg-red-600',
    border: 'border-l-red-600',
  },
  'Faculty Session': {
    pill: 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100',
    dot: 'bg-teal-600',
    border: 'border-l-teal-600',
  },
  'University Meeting': {
    pill: 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200/80',
    dot: 'bg-slate-600',
    border: 'border-l-slate-600',
  },
  'Certification Deadline': {
    pill: 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100',
    dot: 'bg-amber-600',
    border: 'border-l-amber-600',
  },
}
