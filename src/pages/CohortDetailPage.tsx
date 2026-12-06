import * as React from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  SlidersHorizontal,
  UserPlus,
} from 'lucide-react'
import { useUniFlow } from '@/store/UniFlowContext'
import { computeCohortMetrics } from '@/lib/healthEngine'
import type { LearnerCertStatus } from '@/types/uniflow'
import { cn, formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Label, NativeSelect } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/feedback'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useToast } from '@/components/ui/toast'
import { CertStatusBadge, CohortStatusBadge, HealthBadge } from '@/components/shared/StatusBadge'

export function CohortDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {
    data,
    healthByProgram,
    updateCohort,
    updateLearner,
    adjustCohortAttendance,
    bulkCertifyCohortEligible,
  } = useUniFlow()
  const { toast } = useToast()

  const cohort = data.cohorts.find((c) => c.id === id)
  const [attModalOpen, setAttModalOpen] = React.useState(false)
  const [targetAtt, setTargetAtt] = React.useState(84)
  const [targetAsg, setTargetAsg] = React.useState(84)
  const [search, setSearch] = React.useState('')

  if (!cohort) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={() => navigate('/cohorts')}>
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Cohorts
        </Button>
        <Card>
          <CardContent className="p-8 text-center text-sm text-slate-500">Cohort not found.</CardContent>
        </Card>
      </div>
    )
  }

  const program = data.programs.find((p) => p.id === cohort.programId)
  const health = program ? healthByProgram[program.id] : undefined
  const leadFaculty = data.faculty.find((f) => f.id === cohort.leadFacultyId)
  const supportFaculty = data.faculty.filter((f) => cohort.supportFacultyIds.includes(f.id))
  const metrics = computeCohortMetrics(cohort.id, data.learners)
  const cohortLearners = data.learners
    .filter((l) => l.cohortId === cohort.id)
    .filter((l) => !search.trim() || l.name.toLowerCase().includes(search.toLowerCase()) || l.studentCode.toLowerCase().includes(search.toLowerCase()))

  const openAttUpdate = () => {
    setTargetAtt(metrics.avgAttendance || 82)
    setTargetAsg(metrics.avgAssignmentCompletion || 80)
    setAttModalOpen(true)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <Link to="/cohorts" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Cohorts
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              {cohort.code} — {cohort.name}
            </h1>
            <CohortStatusBadge status={cohort.status} />
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              <span>Cert:</span>
              <CertStatusBadge status={cohort.certificationStatus} />
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Program:{' '}
            {program ? (
              <Link to={`/programs/${program.id}`} className="font-medium text-blue-600 hover:underline">
                {program.name}
              </Link>
            ) : (
              '—'
            )}{' '}
            · Dates: {formatDate(cohort.startDate)} – {formatDate(cohort.endDate)} · Cert Cutoff:{' '}
            {formatDate(cohort.certificationDate)}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
          <Button variant="outline" size="sm" onClick={openAttUpdate}>
            <SlidersHorizontal className="h-3.5 w-3.5" /> Update Attendance
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const count = bulkCertifyCohortEligible(cohort.id)
              if (count > 0) {
                toast('Certifications issued', {
                  description: `Certified ${count} eligible learner(s) in ${cohort.code}.`,
                })
              } else {
                toast('No additional learners ready', {
                  description: 'All eligible learners with ≥70% attendance are already certified.',
                  variant: 'info',
                })
              }
            }}
          >
            <Award className="h-3.5 w-3.5" /> Certify Eligible
          </Button>
          <Button size="sm" onClick={() => navigate('/learners')}>
            <UserPlus className="h-3.5 w-3.5" /> Manage Learners
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Allocated Learners</div>
            <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
              {metrics.learnerCount} / {cohort.capacity}
            </div>
            <div className="text-[11px] text-slate-500">{metrics.atRiskLearnersCount} flagged at risk</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Average Attendance</div>
            <div
              className={cn(
                'mt-1 text-lg font-semibold tabular-nums',
                metrics.avgAttendance < 72 ? 'text-red-600' : metrics.avgAttendance < 82 ? 'text-amber-600' : 'text-emerald-700'
              )}
            >
              {metrics.avgAttendance}%
            </div>
            <div className="text-[11px] text-slate-500">Target ≥ {data.settings.attendanceTarget}%</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Assignment Completion</div>
            <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
              {metrics.avgAssignmentCompletion}%
            </div>
            <div className="text-[11px] text-slate-500">Engagement {metrics.avgEngagement}/100</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Certification Progress</div>
            <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
              {metrics.certifiedCount} Certified
            </div>
            <div className="text-[11px] text-slate-500">{metrics.certificationRate}% eligible / certified</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <div className="text-xs text-slate-500">Parent Program Health</div>
            <div className="mt-1.5">
              {health ? <HealthBadge status={health.status} score={health.score} /> : '—'}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">Live derived status</div>
          </CardContent>
        </Card>
      </div>

      {/* Faculty Assignment & Progress Card */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle>Faculty Assignment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div>
              <Label htmlFor="lead-fac-select">Lead Faculty Instructor</Label>
              <NativeSelect
                id="lead-fac-select"
                value={cohort.leadFacultyId}
                onChange={(e) => {
                  updateCohort(cohort.id, { leadFacultyId: e.target.value })
                  toast('Lead faculty updated', { description: `Assigned new lead instructor for ${cohort.code}.` })
                }}
                className="mt-1 h-9 text-xs"
              >
                {data.faculty.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} — {f.department}
                  </option>
                ))}
              </NativeSelect>
            </div>
            {leadFaculty && (
              <div className="rounded-md border border-slate-200 bg-slate-50/70 p-2.5">
                <div className="font-semibold text-slate-900">{leadFaculty.name}</div>
                <div className="text-[11px] text-slate-500">{leadFaculty.title} · {leadFaculty.specialization}</div>
              </div>
            )}
            <div>
              <div className="text-[11px] font-medium text-slate-500">Supporting Faculty ({supportFaculty.length})</div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {supportFaculty.map((sf) => (
                  <Badge key={sf.id} variant="neutral">
                    {sf.name}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle>Academic Completion & Delivery Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="font-medium text-slate-700">Syllabus & Module Progress</span>
                <span className="font-semibold text-slate-900 tabular-nums">{cohort.progress}%</span>
              </div>
              <Progress value={cohort.progress} indicatorClassName="bg-blue-600" className="h-2" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-slate-500">Quick set progress:</span>
                {[50, 75, 90, 100].map((val) => (
                  <Button
                    key={val}
                    variant={cohort.progress === val ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => {
                      updateCohort(cohort.id, { progress: val })
                      toast('Progress updated', { description: `${cohort.code} progress set to ${val}%.` })
                    }}
                  >
                    {val}%
                  </Button>
                ))}
              </div>
            </div>
            {metrics.avgAttendance < 72 && (
              <div className="flex items-center justify-between rounded-md border border-red-200 bg-red-50/70 px-3 py-2 text-red-800">
                <span>Attendance ({metrics.avgAttendance}%) is below critical threshold. Trigger recovery update to restore program health.</span>
                <Button size="sm" variant="destructive" onClick={openAttUpdate}>
                  Remediate
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Cohort Learner Roster with Inline Updates */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Cohort Learner Roster ({cohortLearners.length})
            </h3>
            <p className="text-xs text-slate-500">
              Adjust individual attendance or certification status inline — cohort and executive metrics update instantly.
            </p>
          </div>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search learners in this cohort..."
            className="h-8 w-60 text-xs"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Learner</th>
                <th className="px-4 py-2.5 text-right">Attendance %</th>
                <th className="px-4 py-2.5 text-right">Assignments %</th>
                <th className="px-4 py-2.5 text-right">Engagement</th>
                <th className="px-4 py-2.5">Certification Status</th>
                <th className="px-4 py-2.5 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cohortLearners.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-slate-900">{l.name}</div>
                    <div className="text-[11px] text-slate-500">{l.studentCode} · {l.email}</div>
                  </td>
                  <td className={cn('px-4 py-2.5 text-right font-semibold tabular-nums', l.attendanceRate < 70 ? 'text-red-600' : 'text-slate-900')}>
                    {l.attendanceRate}%
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{l.assignmentCompletion}%</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{l.engagementScore}</td>
                  <td className="px-4 py-2.5">
                    <NativeSelect
                      aria-label={`Certification status for ${l.name}`}
                      value={l.certificationStatus}
                      onChange={(e) => {
                        const next = e.target.value as LearnerCertStatus
                        updateLearner(l.id, {
                          certificationStatus: next,
                          status: next === 'Certified' ? 'Completed' : next === 'At Risk' ? 'At Risk' : 'Active',
                        })
                        toast('Learner updated', { description: `${l.name} marked ${next}.` })
                      }}
                      className="h-7 w-36 text-xs"
                    >
                      <option value="In Progress">In Progress</option>
                      <option value="Pending Review">Pending Review</option>
                      <option value="Eligible">Eligible</option>
                      <option value="Certified">Certified</option>
                      <option value="At Risk">At Risk</option>
                    </NativeSelect>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const boosted = Math.min(100, Number((l.attendanceRate + 10).toFixed(1)))
                        updateLearner(l.id, {
                          attendanceRate: boosted,
                          status: boosted >= 70 ? 'Active' : 'At Risk',
                        })
                        toast('Attendance recorded', { description: `${l.name} attendance updated to ${boosted}%.` })
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> +10% Att
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Update Cohort Attendance Modal */}
      <Dialog open={attModalOpen} onOpenChange={setAttModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Update Cohort Attendance — {cohort.code}</DialogTitle>
            <DialogDescription>
              Bulk-adjust cohort attendance and assignment completion averages after makeup workshops or LMS imports.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              adjustCohortAttendance(cohort.id, targetAtt, targetAsg)
              toast('Attendance saved', {
                description: `${cohort.code} updated to ${targetAtt.toFixed(1)}% attendance. Program Health updated.`,
              })
              setAttModalOpen(false)
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <div className="flex justify-between">
                <Label htmlFor="detail-att-slider">Target Attendance (%)</Label>
                <span className="text-sm font-semibold text-blue-700 tabular-nums">{targetAtt.toFixed(1)}%</span>
              </div>
              <input
                id="detail-att-slider"
                type="range"
                min={45}
                max={99}
                step={0.5}
                value={targetAtt}
                onChange={(e) => setTargetAtt(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <Label htmlFor="detail-asg-slider">Target Assignment Completion (%)</Label>
                <span className="text-sm font-semibold text-teal-700 tabular-nums">{targetAsg.toFixed(1)}%</span>
              </div>
              <input
                id="detail-asg-slider"
                type="range"
                min={45}
                max={99}
                step={0.5}
                value={targetAsg}
                onChange={(e) => setTargetAsg(Number(e.target.value))}
                className="w-full accent-teal-600"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAttModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Attendance Update</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
