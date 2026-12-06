import * as React from 'react'
import type {
  AcademicEvent,
  ActivityLog,
  Cohort,
  EventConflict,
  Learner,
  Program,
  ProgramHealthReport,
  RiskIssue,
  TaskItem,
  UniFlowStoreData,
  University,
  UserProfile,
  WorkspaceSettings,
} from '@/types/uniflow'
import { createSeedData } from '@/data/seedData'
import { detectEventConflicts, evaluateProgramHealth } from '@/lib/healthEngine'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { uid } from '@/lib/utils'

const STORAGE_KEY = 'uniflow_command_center_v1'
const USER_STORAGE_KEY = 'uniflow_user_profile_v1'

export const DEMO_USERS: UserProfile[] = [
  {
    id: 'demo-director',
    name: 'Sarah Chen',
    email: 'sarah.chen@uniflow.edu',
    role: 'Program Director',
    department: 'Global University Partnerships',
    authMode: 'demo',
  },
  {
    id: 'demo-pm',
    name: 'Priya Nair',
    email: 'priya.nair@uniflow.edu',
    role: 'Senior Program Manager',
    department: 'FinTech & Healthcare Delivery',
    authMode: 'demo',
  },
  {
    id: 'demo-ops',
    name: 'David Miller',
    email: 'david.miller@uniflow.edu',
    role: 'Academic Operations Lead',
    department: 'Cloud & Cyber Operations',
    authMode: 'demo',
  },
]

export interface AppNotification {
  id: string
  title: string
  description: string
  severity: 'critical' | 'warning' | 'info'
  route: string
  timestamp: string
  read: boolean
}

function loadInitialStore(): UniFlowStoreData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as UniFlowStoreData
      if (
        parsed &&
        Array.isArray(parsed.universities) &&
        Array.isArray(parsed.programs) &&
        Array.isArray(parsed.learners)
      ) {
        return parsed
      }
    }
  } catch {
    // Fallback to clean seed if storage is unavailable or corrupt
  }
  const fresh = createSeedData()
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh))
  } catch {
    // Ignore storage quota errors
  }
  return fresh
}

function loadInitialUser(): UserProfile | null {
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY)
    if (raw === 'SIGNED_OUT') return null
    if (raw) return JSON.parse(raw) as UserProfile
  } catch {
    // Fallback to default demo profile for immediate exploration
  }
  return DEMO_USERS[0]
}

interface UniFlowContextValue {
  data: UniFlowStoreData
  user: UserProfile | null
  isSupabaseConnected: boolean
  healthByProgram: Record<string, ProgramHealthReport>
  eventConflicts: EventConflict[]
  notifications: AppNotification[]
  unreadNotificationCount: number
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void

  // Auth / Demo Role
  signInDemo: (profile: UserProfile) => void
  signInSupabase: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>

  // Universities CRUD
  addUniversity: (input: Omit<University, 'id'>) => University
  updateUniversity: (id: string, patch: Partial<Omit<University, 'id'>>) => void
  deleteUniversity: (id: string) => void

  // Programs CRUD
  addProgram: (input: Omit<Program, 'id'>) => Program
  updateProgram: (id: string, patch: Partial<Omit<Program, 'id'>>) => void
  deleteProgram: (id: string) => void

  // Cohorts CRUD & Operations
  addCohort: (input: Omit<Cohort, 'id'>) => Cohort
  updateCohort: (id: string, patch: Partial<Omit<Cohort, 'id'>>) => void
  deleteCohort: (id: string) => void
  allocateLearnersToCohort: (learnerIds: string[], cohortId: string) => void
  adjustCohortAttendance: (cohortId: string, targetAttendance: number, targetAssignment?: number) => void
  bulkCertifyCohortEligible: (cohortId: string) => number

  // Learners CRUD
  addLearner: (input: Omit<Learner, 'id'>) => Learner
  updateLearner: (id: string, patch: Partial<Omit<Learner, 'id'>>) => void
  deleteLearner: (id: string) => void

  // Academic Calendar Events CRUD
  addEvent: (input: Omit<AcademicEvent, 'id'>) => AcademicEvent
  updateEvent: (id: string, patch: Partial<Omit<AcademicEvent, 'id'>>) => void
  deleteEvent: (id: string) => void

  // Tasks CRUD
  addTask: (input: Omit<TaskItem, 'id' | 'createdAt'>) => TaskItem
  updateTask: (id: string, patch: Partial<Omit<TaskItem, 'id'>>) => void
  deleteTask: (id: string) => void

  // Risks & Issues CRUD
  addIssue: (input: Omit<RiskIssue, 'id' | 'code' | 'createdAt' | 'resolutionHistory'>, initialNote?: string) => RiskIssue
  updateIssue: (id: string, patch: Partial<Omit<RiskIssue, 'id'>>, historyNote?: string, historyAction?: string) => void
  resolveIssue: (id: string, resolutionNote: string) => void
  deleteIssue: (id: string) => void

  // Settings & System
  updateSettings: (patch: Partial<WorkspaceSettings>) => void
  logActivity: (
    action: string,
    entityType: ActivityLog['entityType'],
    entityName: string,
    details: string
  ) => void
  resetDemoData: () => void
}

const UniFlowContext = React.createContext<UniFlowContextValue | null>(null)

export function UniFlowProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = React.useState<UniFlowStoreData>(() => loadInitialStore())
  const [user, setUser] = React.useState<UserProfile | null>(() => loadInitialUser())
  const [readNotificationIds, setReadNotificationIds] = React.useState<Set<string>>(() => new Set())

  // Persist store changes to localStorage
  React.useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      // Ignore storage quota errors
    }
  }, [data])

  // Sync Supabase auth session if configured
  React.useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data: sessionData }) => {
      const sUser = sessionData.session?.user
      if (sUser) {
        setUser({
          id: sUser.id,
          name: (sUser.user_metadata?.full_name as string) || sUser.email?.split('@')[0] || 'Program Manager',
          email: sUser.email || '',
          role: 'Program Director',
          department: 'Academic Operations',
          authMode: 'supabase',
        })
      }
    })
  }, [])

  const actorName = user?.name ?? 'Sarah Chen'

  const appendActivity = React.useCallback(
    (
      prev: UniFlowStoreData,
      action: string,
      entityType: ActivityLog['entityType'],
      entityName: string,
      details: string
    ): ActivityLog[] => {
      const entry: ActivityLog = {
        id: uid('act'),
        timestamp: new Date().toISOString(),
        actor: actorName,
        action,
        entityType,
        entityName,
        details,
      }
      return [entry, ...prev.activities].slice(0, 60)
    },
    [actorName]
  )

  const healthByProgram = React.useMemo(() => {
    const map: Record<string, ProgramHealthReport> = {}
    for (const p of data.programs) {
      map[p.id] = evaluateProgramHealth(
        p,
        data.cohorts,
        data.learners,
        data.events,
        data.issues,
        data.settings
      )
    }
    return map
  }, [data.programs, data.cohorts, data.learners, data.events, data.issues, data.settings])

  const eventConflicts = React.useMemo(() => detectEventConflicts(data.events), [data.events])

  const notifications = React.useMemo<AppNotification[]>(() => {
    const list: AppNotification[] = []

    // Open critical/escalated issues
    for (const iss of data.issues) {
      if (
        iss.status !== 'Resolved' &&
        (iss.priority === 'Critical' ||
          iss.escalationStatus === 'Executive Escalation' ||
          iss.escalationStatus === 'Escalated to Dean')
      ) {
        list.push({
          id: `notif-iss-${iss.id}`,
          title: `${iss.code}: ${iss.title}`,
          description: `${iss.escalationStatus !== 'None' ? iss.escalationStatus : iss.priority} · Owner: ${iss.owner}`,
          severity: 'critical',
          route: '/risks',
          timestamp: iss.createdAt,
          read: readNotificationIds.has(`notif-iss-${iss.id}`),
        })
      }
    }

    // Calendar conflicts
    if (data.settings.enableConflictAlerts && eventConflicts.length > 0) {
      list.push({
        id: `notif-conflicts-${eventConflicts.length}`,
        title: `${eventConflicts.length} Academic Schedule Conflict${eventConflicts.length > 1 ? 's' : ''} Detected`,
        description: eventConflicts[0].reason,
        severity: 'warning',
        route: '/calendar',
        timestamp: new Date().toISOString(),
        read: readNotificationIds.has(`notif-conflicts-${eventConflicts.length}`),
      })
    }

    // Programs evaluated Critical
    for (const p of data.programs) {
      const h = healthByProgram[p.id]
      if (h && h.status === 'Critical') {
        list.push({
          id: `notif-health-${p.id}`,
          title: `Program Health Critical: ${p.name}`,
          description: h.reasons[0] ?? `Health score ${h.score}/100`,
          severity: 'critical',
          route: `/programs/${p.id}`,
          timestamp: new Date().toISOString(),
          read: readNotificationIds.has(`notif-health-${p.id}`),
        })
      }
    }

    return list.slice(0, 12)
  }, [data.issues, data.programs, data.settings.enableConflictAlerts, eventConflicts, healthByProgram, readNotificationIds])

  const unreadNotificationCount = React.useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  )

  const markNotificationRead = React.useCallback((id: string) => {
    setReadNotificationIds((prev) => new Set(prev).add(id))
  }, [])

  const markAllNotificationsRead = React.useCallback(() => {
    setReadNotificationIds(new Set(notifications.map((n) => n.id)))
  }, [notifications])

  // Auth
  const signInDemo = React.useCallback((profile: UserProfile) => {
    setUser(profile)
    try {
      window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile))
    } catch {
      // ignore
    }
  }, [])

  const signInSupabase = React.useCallback(async (email: string, password: string) => {
    if (!supabase) {
      return { error: 'Supabase credentials are not configured in this deployment. Use Demo Mode access below.' }
    }
    const { data: res, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error: error.message }
    if (res.user) {
      const profile: UserProfile = {
        id: res.user.id,
        name: (res.user.user_metadata?.full_name as string) || res.user.email?.split('@')[0] || 'Program Manager',
        email: res.user.email || email,
        role: 'Program Director',
        department: 'Academic Delivery',
        authMode: 'supabase',
      }
      setUser(profile)
      window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile))
    }
    return { error: null }
  }, [])

  const signOut = React.useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut().catch(() => undefined)
    }
    setUser(null)
    try {
      window.localStorage.setItem(USER_STORAGE_KEY, 'SIGNED_OUT')
    } catch {
      // ignore
    }
  }, [])

  // Universities CRUD
  const addUniversity = React.useCallback(
    (input: Omit<University, 'id'>) => {
      const created: University = { ...input, id: uid('univ') }
      setData((prev) => ({
        ...prev,
        universities: [created, ...prev.universities],
        activities: appendActivity(
          prev,
          'Added University',
          'University',
          created.name,
          `Onboarded partner (${created.partnershipStatus}) with contact ${created.contactPerson}.`
        ),
      }))
      return created
    },
    [appendActivity]
  )

  const updateUniversity = React.useCallback(
    (id: string, patch: Partial<Omit<University, 'id'>>) => {
      setData((prev) => {
        const target = prev.universities.find((u) => u.id === id)
        if (!target) return prev
        const updated = { ...target, ...patch }
        return {
          ...prev,
          universities: prev.universities.map((u) => (u.id === id ? updated : u)),
          activities: appendActivity(
            prev,
            'Updated University',
            'University',
            updated.name,
            `Updated partnership record (${updated.partnershipStatus}).`
          ),
        }
      })
    },
    [appendActivity]
  )

  const deleteUniversity = React.useCallback(
    (id: string) => {
      setData((prev) => {
        const target = prev.universities.find((u) => u.id === id)
        if (!target) return prev
        const removedProgramIds = new Set(prev.programs.filter((p) => p.universityId === id).map((p) => p.id))
        const removedCohortIds = new Set(prev.cohorts.filter((c) => removedProgramIds.has(c.programId)).map((c) => c.id))
        return {
          ...prev,
          universities: prev.universities.filter((u) => u.id !== id),
          programs: prev.programs.filter((p) => p.universityId !== id),
          cohorts: prev.cohorts.filter((c) => !removedProgramIds.has(c.programId)),
          learners: prev.learners.filter((l) => !removedProgramIds.has(l.programId) && !removedCohortIds.has(l.cohortId)),
          events: prev.events.filter((e) => !removedProgramIds.has(e.programId)),
          issues: prev.issues.filter((i) => !removedProgramIds.has(i.programId)),
          activities: appendActivity(
            prev,
            'Removed University',
            'University',
            target.name,
            `Removed university partnership and ${removedProgramIds.size} linked program(s).`
          ),
        }
      })
    },
    [appendActivity]
  )

  // Programs CRUD
  const addProgram = React.useCallback(
    (input: Omit<Program, 'id'>) => {
      const created: Program = { ...input, id: uid('prog') }
      setData((prev) => ({
        ...prev,
        programs: [created, ...prev.programs],
        activities: appendActivity(
          prev,
          'Created Program',
          'Program',
          created.name,
          `Launched ${created.code} (${created.category}) managed by ${created.programManager}.`
        ),
      }))
      return created
    },
    [appendActivity]
  )

  const updateProgram = React.useCallback(
    (id: string, patch: Partial<Omit<Program, 'id'>>) => {
      setData((prev) => {
        const target = prev.programs.find((p) => p.id === id)
        if (!target) return prev
        const updated = { ...target, ...patch }
        return {
          ...prev,
          programs: prev.programs.map((p) => (p.id === id ? updated : p)),
          activities: appendActivity(
            prev,
            'Updated Program',
            'Program',
            updated.name,
            `Updated status (${updated.deliveryStatus}) and delivery details.`
          ),
        }
      })
    },
    [appendActivity]
  )

  const deleteProgram = React.useCallback(
    (id: string) => {
      setData((prev) => {
        const target = prev.programs.find((p) => p.id === id)
        if (!target) return prev
        return {
          ...prev,
          programs: prev.programs.filter((p) => p.id !== id),
          cohorts: prev.cohorts.filter((c) => c.programId !== id),
          learners: prev.learners.filter((l) => l.programId !== id),
          events: prev.events.filter((e) => e.programId !== id),
          issues: prev.issues.filter((i) => i.programId !== id),
          activities: appendActivity(
            prev,
            'Deleted Program',
            'Program',
            target.name,
            `Removed program ${target.code} from active portfolio.`
          ),
        }
      })
    },
    [appendActivity]
  )

  // Cohorts CRUD & Operations
  const addCohort = React.useCallback(
    (input: Omit<Cohort, 'id'>) => {
      const created: Cohort = { ...input, id: uid('coh') }
      setData((prev) => ({
        ...prev,
        cohorts: [created, ...prev.cohorts],
        activities: appendActivity(
          prev,
          'Created Cohort',
          'Cohort',
          `${created.code} · ${created.name}`,
          `Created cohort with capacity ${created.capacity} (${created.status}).`
        ),
      }))
      return created
    },
    [appendActivity]
  )

  const updateCohort = React.useCallback(
    (id: string, patch: Partial<Omit<Cohort, 'id'>>) => {
      setData((prev) => {
        const target = prev.cohorts.find((c) => c.id === id)
        if (!target) return prev
        const updated = { ...target, ...patch }
        return {
          ...prev,
          cohorts: prev.cohorts.map((c) => (c.id === id ? updated : c)),
          activities: appendActivity(
            prev,
            'Updated Cohort',
            'Cohort',
            updated.code,
            `Updated cohort schedule, faculty assignment, or progress (${updated.progress}%).`
          ),
        }
      })
    },
    [appendActivity]
  )

  const deleteCohort = React.useCallback(
    (id: string) => {
      setData((prev) => {
        const target = prev.cohorts.find((c) => c.id === id)
        if (!target) return prev
        return {
          ...prev,
          cohorts: prev.cohorts.filter((c) => c.id !== id),
          learners: prev.learners.filter((l) => l.cohortId !== id),
          events: prev.events.filter((e) => e.cohortId !== id),
          activities: appendActivity(
            prev,
            'Deleted Cohort',
            'Cohort',
            target.code,
            `Removed cohort ${target.name}.`
          ),
        }
      })
    },
    [appendActivity]
  )

  const allocateLearnersToCohort = React.useCallback(
    (learnerIds: string[], cohortId: string) => {
      setData((prev) => {
        const cohort = prev.cohorts.find((c) => c.id === cohortId)
        if (!cohort || learnerIds.length === 0) return prev
        const idSet = new Set(learnerIds)
        return {
          ...prev,
          learners: prev.learners.map((l) =>
            idSet.has(l.id) ? { ...l, cohortId: cohort.id, programId: cohort.programId } : l
          ),
          activities: appendActivity(
            prev,
            'Allocated Learners',
            'Cohort',
            cohort.code,
            `Allocated ${learnerIds.length} learner(s) to ${cohort.code}.`
          ),
        }
      })
    },
    [appendActivity]
  )

  const adjustCohortAttendance = React.useCallback(
    (cohortId: string, targetAttendance: number, targetAssignment?: number) => {
      setData((prev) => {
        const cohort = prev.cohorts.find((c) => c.id === cohortId)
        if (!cohort) return prev
        const cohortLearners = prev.learners.filter((l) => l.cohortId === cohortId)
        if (cohortLearners.length === 0) return prev

        const currentAttAvg =
          cohortLearners.reduce((s, l) => s + l.attendanceRate, 0) / cohortLearners.length
        const attDelta = targetAttendance - currentAttAvg

        const currentAsgAvg =
          cohortLearners.reduce((s, l) => s + l.assignmentCompletion, 0) / cohortLearners.length
        const asgDelta =
          targetAssignment !== undefined ? targetAssignment - currentAsgAvg : 0

        const updatedLearners = prev.learners.map((l) => {
          if (l.cohortId !== cohortId) return l
          const nextAtt = Number(Math.min(100, Math.max(35, l.attendanceRate + attDelta)).toFixed(1))
          const nextAsg =
            targetAssignment !== undefined
              ? Number(Math.min(100, Math.max(35, l.assignmentCompletion + asgDelta)).toFixed(1))
              : l.assignmentCompletion
          const nextEng = Number(
            Math.min(100, Math.max(40, l.engagementScore + attDelta * 0.45)).toFixed(1)
          )
          const nextStatus =
            nextAtt < 68
              ? 'At Risk'
              : l.certificationStatus === 'Certified'
              ? 'Completed'
              : 'Active'
          return {
            ...l,
            attendanceRate: nextAtt,
            assignmentCompletion: nextAsg,
            engagementScore: nextEng,
            status: nextStatus as Learner['status'],
          }
        })

        const nextCohortStatus: Cohort['status'] =
          targetAttendance < 72 ? 'At Risk' : cohort.status === 'At Risk' ? 'Active' : cohort.status

        return {
          ...prev,
          learners: updatedLearners,
          cohorts: prev.cohorts.map((c) =>
            c.id === cohortId ? { ...c, status: nextCohortStatus } : c
          ),
          activities: appendActivity(
            prev,
            'Updated Attendance',
            'Cohort',
            cohort.code,
            `Updated cohort average attendance to ${targetAttendance.toFixed(1)}%${
              targetAssignment !== undefined ? ` and assignment completion to ${targetAssignment.toFixed(1)}%` : ''
            }.`
          ),
        }
      })
    },
    [appendActivity]
  )

  const bulkCertifyCohortEligible = React.useCallback(
    (cohortId: string) => {
      let certifiedNow = 0
      setData((prev) => {
        const cohort = prev.cohorts.find((c) => c.id === cohortId)
        if (!cohort) return prev
        const updatedLearners = prev.learners.map((l) => {
          if (
            l.cohortId === cohortId &&
            (l.certificationStatus === 'Eligible' || l.certificationStatus === 'Pending Review') &&
            l.attendanceRate >= 70
          ) {
            certifiedNow++
            return { ...l, certificationStatus: 'Certified' as const, status: 'Completed' as const }
          }
          return l
        })
        if (certifiedNow === 0) return prev
        return {
          ...prev,
          learners: updatedLearners,
          cohorts: prev.cohorts.map((c) =>
            c.id === cohortId ? { ...c, certificationStatus: 'On Track' } : c
          ),
          activities: appendActivity(
            prev,
            'Issued Certifications',
            'Cohort',
            cohort.code,
            `Cleared and certified ${certifiedNow} eligible learner(s) in ${cohort.code}.`
          ),
        }
      })
      return certifiedNow
    },
    [appendActivity]
  )

  // Learners CRUD
  const addLearner = React.useCallback(
    (input: Omit<Learner, 'id'>) => {
      const created: Learner = { ...input, id: uid('lrn') }
      setData((prev) => ({
        ...prev,
        learners: [created, ...prev.learners],
        activities: appendActivity(
          prev,
          'Enrolled Learner',
          'Learner',
          created.name,
          `Enrolled ${created.studentCode} into cohort.`
        ),
      }))
      return created
    },
    [appendActivity]
  )

  const updateLearner = React.useCallback(
    (id: string, patch: Partial<Omit<Learner, 'id'>>) => {
      setData((prev) => {
        const target = prev.learners.find((l) => l.id === id)
        if (!target) return prev
        const updated = { ...target, ...patch }
        return {
          ...prev,
          learners: prev.learners.map((l) => (l.id === id ? updated : l)),
          activities: appendActivity(
            prev,
            'Updated Learner',
            'Learner',
            updated.name,
            `Updated progress (Attendance ${updated.attendanceRate}%, Cert: ${updated.certificationStatus}).`
          ),
        }
      })
    },
    [appendActivity]
  )

  const deleteLearner = React.useCallback(
    (id: string) => {
      setData((prev) => {
        const target = prev.learners.find((l) => l.id === id)
        if (!target) return prev
        return {
          ...prev,
          learners: prev.learners.filter((l) => l.id !== id),
          activities: appendActivity(
            prev,
            'Removed Learner',
            'Learner',
            target.name,
            `Removed learner ${target.studentCode} from directory.`
          ),
        }
      })
    },
    [appendActivity]
  )

  // Events CRUD
  const addEvent = React.useCallback(
    (input: Omit<AcademicEvent, 'id'>) => {
      const created: AcademicEvent = { ...input, id: uid('evt') }
      setData((prev) => ({
        ...prev,
        events: [...prev.events, created],
        activities: appendActivity(
          prev,
          'Scheduled Event',
          'Calendar',
          created.title,
          `Scheduled ${created.type} on ${created.date} (${created.startTime}–${created.endTime}).`
        ),
      }))
      return created
    },
    [appendActivity]
  )

  const updateEvent = React.useCallback(
    (id: string, patch: Partial<Omit<AcademicEvent, 'id'>>) => {
      setData((prev) => {
        const target = prev.events.find((e) => e.id === id)
        if (!target) return prev
        const updated = { ...target, ...patch }
        return {
          ...prev,
          events: prev.events.map((e) => (e.id === id ? updated : e)),
          activities: appendActivity(
            prev,
            'Updated Event',
            'Calendar',
            updated.title,
            `Updated ${updated.type} (${updated.date} ${updated.startTime}–${updated.endTime}, ${updated.status}).`
          ),
        }
      })
    },
    [appendActivity]
  )

  const deleteEvent = React.useCallback(
    (id: string) => {
      setData((prev) => {
        const target = prev.events.find((e) => e.id === id)
        if (!target) return prev
        return {
          ...prev,
          events: prev.events.filter((e) => e.id !== id),
          activities: appendActivity(
            prev,
            'Deleted Event',
            'Calendar',
            target.title,
            `Removed ${target.type} scheduled for ${target.date}.`
          ),
        }
      })
    },
    [appendActivity]
  )

  // Tasks CRUD
  const addTask = React.useCallback(
    (input: Omit<TaskItem, 'id' | 'createdAt'>) => {
      const created: TaskItem = {
        ...input,
        id: uid('tsk'),
        createdAt: new Date().toISOString(),
      }
      setData((prev) => ({
        ...prev,
        tasks: [created, ...prev.tasks],
        activities: appendActivity(
          prev,
          'Created Task',
          'Task',
          created.title,
          `Assigned to ${created.assignee} (${created.priority} priority, due ${created.dueDate}).`
        ),
      }))
      return created
    },
    [appendActivity]
  )

  const updateTask = React.useCallback(
    (id: string, patch: Partial<Omit<TaskItem, 'id'>>) => {
      setData((prev) => {
        const target = prev.tasks.find((t) => t.id === id)
        if (!target) return prev
        const updated = { ...target, ...patch }
        return {
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === id ? updated : t)),
          activities: appendActivity(
            prev,
            updated.status === 'Completed' && target.status !== 'Completed' ? 'Completed Task' : 'Updated Task',
            'Task',
            updated.title,
            `Task status set to ${updated.status} (Assignee: ${updated.assignee}).`
          ),
        }
      })
    },
    [appendActivity]
  )

  const deleteTask = React.useCallback(
    (id: string) => {
      setData((prev) => {
        const target = prev.tasks.find((t) => t.id === id)
        if (!target) return prev
        return {
          ...prev,
          tasks: prev.tasks.filter((t) => t.id !== id),
          activities: appendActivity(prev, 'Deleted Task', 'Task', target.title, 'Removed operational task.'),
        }
      })
    },
    [appendActivity]
  )

  // Risks & Issues CRUD
  const addIssue = React.useCallback(
    (
      input: Omit<RiskIssue, 'id' | 'code' | 'createdAt' | 'resolutionHistory'>,
      initialNote?: string
    ) => {
      const nextNum = data.issues.length + 1
      const code = `ISS-${String(nextNum).padStart(3, '0')}`
      const now = new Date().toISOString()
      const created: RiskIssue = {
        ...input,
        id: uid('iss'),
        code,
        createdAt: now,
        resolutionHistory: [
          {
            id: uid('rh'),
            timestamp: now,
            actor: actorName,
            action: 'Logged Issue',
            note: initialNote || `Logged ${input.priority} priority ${input.category} issue assigned to ${input.owner}.`,
          },
        ],
      }
      setData((prev) => ({
        ...prev,
        issues: [created, ...prev.issues],
        activities: appendActivity(
          prev,
          'Logged Issue',
          'Issue',
          `${created.code} · ${created.title}`,
          `${created.priority} priority · Escalation: ${created.escalationStatus}.`
        ),
      }))
      return created
    },
    [actorName, appendActivity, data.issues.length]
  )

  const updateIssue = React.useCallback(
    (
      id: string,
      patch: Partial<Omit<RiskIssue, 'id'>>,
      historyNote?: string,
      historyAction = 'Updated Issue'
    ) => {
      setData((prev) => {
        const target = prev.issues.find((i) => i.id === id)
        if (!target) return prev
        const historyEntry = historyNote
          ? [
              ...target.resolutionHistory,
              {
                id: uid('rh'),
                timestamp: new Date().toISOString(),
                actor: actorName,
                action: historyAction,
                note: historyNote,
              },
            ]
          : target.resolutionHistory
        const updated: RiskIssue = {
          ...target,
          ...patch,
          resolutionHistory: historyEntry,
        }
        return {
          ...prev,
          issues: prev.issues.map((i) => (i.id === id ? updated : i)),
          activities: appendActivity(
            prev,
            historyAction,
            'Issue',
            `${updated.code} · ${updated.title}`,
            historyNote || `Status: ${updated.status} · Escalation: ${updated.escalationStatus}.`
          ),
        }
      })
    },
    [actorName, appendActivity]
  )

  const resolveIssue = React.useCallback(
    (id: string, resolutionNote: string) => {
      updateIssue(
        id,
        { status: 'Resolved', escalationStatus: 'None' },
        resolutionNote,
        'Resolved Issue'
      )
    },
    [updateIssue]
  )

  const deleteIssue = React.useCallback(
    (id: string) => {
      setData((prev) => {
        const target = prev.issues.find((i) => i.id === id)
        if (!target) return prev
        return {
          ...prev,
          issues: prev.issues.filter((i) => i.id !== id),
          activities: appendActivity(
            prev,
            'Deleted Issue',
            'Issue',
            `${target.code} · ${target.title}`,
            'Removed operational risk record.'
          ),
        }
      })
    },
    [appendActivity]
  )

  // Settings & System
  const updateSettings = React.useCallback(
    (patch: Partial<WorkspaceSettings>) => {
      setData((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
        activities: appendActivity(
          prev,
          'Updated Settings',
          'System',
          'Workspace Governance Rules',
          'Updated operational thresholds and notification rules.'
        ),
      }))
    },
    [appendActivity]
  )

  const logActivity = React.useCallback(
    (
      action: string,
      entityType: ActivityLog['entityType'],
      entityName: string,
      details: string
    ) => {
      setData((prev) => ({
        ...prev,
        activities: appendActivity(prev, action, entityType, entityName, details),
      }))
    },
    [appendActivity]
  )

  const resetDemoData = React.useCallback(() => {
    const fresh = createSeedData()
    setData(fresh)
    setReadNotificationIds(new Set())
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh))
    } catch {
      // ignore
    }
  }, [])

  const value: UniFlowContextValue = {
    data,
    user,
    isSupabaseConnected: isSupabaseConfigured,
    healthByProgram,
    eventConflicts,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    signInDemo,
    signInSupabase,
    signOut,
    addUniversity,
    updateUniversity,
    deleteUniversity,
    addProgram,
    updateProgram,
    deleteProgram,
    addCohort,
    updateCohort,
    deleteCohort,
    allocateLearnersToCohort,
    adjustCohortAttendance,
    bulkCertifyCohortEligible,
    addLearner,
    updateLearner,
    deleteLearner,
    addEvent,
    updateEvent,
    deleteEvent,
    addTask,
    updateTask,
    deleteTask,
    addIssue,
    updateIssue,
    resolveIssue,
    deleteIssue,
    updateSettings,
    logActivity,
    resetDemoData,
  }

  return <UniFlowContext.Provider value={value}>{children}</UniFlowContext.Provider>
}

export function useUniFlow() {
  const ctx = React.useContext(UniFlowContext)
  if (!ctx) throw new Error('useUniFlow must be used inside UniFlowProvider')
  return ctx
}
