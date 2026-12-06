import * as React from 'react'
import { Database, Download, RotateCcw, Save, ShieldCheck, Sliders } from 'lucide-react'
import { DEMO_USERS, useUniFlow } from '@/store/UniFlowContext'
import { toISODate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Label } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/ui/feedback'
import { Switch } from '@/components/ui/primitives'
import { ConfirmDialog } from '@/components/ui/alert-dialog'
import { useToast } from '@/components/ui/toast'

export function SettingsPage() {
  const { data, user, isSupabaseConnected, updateSettings, signInDemo, resetDemoData } = useUniFlow()
  const { toast } = useToast()

  const [form, setForm] = React.useState(data.settings)
  const [resetOpen, setResetOpen] = React.useState(false)

  React.useEffect(() => {
    setForm(data.settings)
  }, [data.settings])

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    updateSettings(form)
    toast('Workspace settings saved', {
      description: 'Program Health Engine thresholds and governance rules updated live.',
    })
  }

  const exportSnapshot = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `uniflow-workspace-backup-${toISODate(new Date())}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast('Workspace snapshot exported', { description: 'Full JSON dataset downloaded.' })
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Workspace Settings"
        description="Configure organization governance, Program Health Engine benchmark thresholds, Supabase connection, and demo workspace controls."
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Organization & Health Engine Benchmarks */}
        <form onSubmit={handleSave} className="space-y-5 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Organization Profile</CardTitle>
              <CardDescription>Displayed on executive MIS exports and academic governance packets.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="set-org">Organization Name</Label>
                <Input
                  id="set-org"
                  value={form.organizationName}
                  onChange={(e) => setForm((f) => ({ ...f, organizationName: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="set-ay">Active Academic Year</Label>
                <Input
                  id="set-ay"
                  value={form.academicYear}
                  onChange={(e) => setForm((f) => ({ ...f, academicYear: e.target.value }))}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-blue-600" />
                <div>
                  <CardTitle>Program Health Engine Thresholds</CardTitle>
                  <CardDescription>
                    Changes recalculate every program's Healthy / Needs Attention / Critical classification immediately.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="set-att">Attendance Target (%)</Label>
                  <Input
                    id="set-att"
                    type="number"
                    min={50}
                    max={98}
                    value={form.attendanceTarget}
                    onChange={(e) => setForm((f) => ({ ...f, attendanceTarget: Number(e.target.value) }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="set-asg">Assignment Completion Target (%)</Label>
                  <Input
                    id="set-asg"
                    type="number"
                    min={50}
                    max={98}
                    value={form.assignmentTarget}
                    onChange={(e) => setForm((f) => ({ ...f, assignmentTarget: Number(e.target.value) }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="set-cal">Calendar Adherence Target (%)</Label>
                  <Input
                    id="set-cal"
                    type="number"
                    min={60}
                    max={100}
                    value={form.calendarAdherenceTarget}
                    onChange={(e) => setForm((f) => ({ ...f, calendarAdherenceTarget: Number(e.target.value) }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="set-eng">Learner Engagement Target (0–100)</Label>
                  <Input
                    id="set-eng"
                    type="number"
                    min={40}
                    max={98}
                    value={form.engagementTarget}
                    onChange={(e) => setForm((f) => ({ ...f, engagementTarget: Number(e.target.value) }))}
                  />
                </div>
              </div>

              <div className="space-y-2.5 border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-medium text-slate-900">Real-Time Schedule Conflict Alerts</div>
                    <div className="text-[11px] text-slate-500">Surface overlapping faculty or cohort bookings in Top Bar & Calendar.</div>
                  </div>
                  <Switch
                    checked={form.enableConflictAlerts}
                    onCheckedChange={(v) => setForm((f) => ({ ...f, enableConflictAlerts: v }))}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-medium text-slate-900">Certification Deadline Escalation Alerts</div>
                    <div className="text-[11px] text-slate-500">Warn when a certification cutoff is ≤ 14 days away with pending clearances.</div>
                  </div>
                  <Switch
                    checked={form.enableDeadlineAlerts}
                    onCheckedChange={(v) => setForm((f) => ({ ...f, enableDeadlineAlerts: v }))}
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" size="sm">
                  <Save className="h-3.5 w-3.5" /> Save Governance Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>

        {/* Right: Data Backend, Persona Switcher, Reset */}
        <div className="space-y-5 lg:col-span-5">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4 text-blue-600" />
                  <CardTitle>Database & Persistence Status</CardTitle>
                </div>
                <Badge variant={isSupabaseConnected ? 'success' : 'default'} dot>
                  {isSupabaseConnected ? 'Supabase Live' : 'Demo Local Storage'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-slate-600">
              <p className="leading-relaxed">
                {isSupabaseConnected
                  ? 'Connected to your Supabase PostgreSQL instance via VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
                  : 'Running in full Persistent Demo Mode using browser localStorage. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel or .env to activate PostgreSQL + Supabase Auth using supabase/schema.sql.'}
              </p>
              <div className="grid grid-cols-2 gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-[11px]">
                <div>Universities: <strong className="text-slate-900">{data.universities.length}</strong></div>
                <div>Programs: <strong className="text-slate-900">{data.programs.length}</strong></div>
                <div>Cohorts: <strong className="text-slate-900">{data.cohorts.length}</strong></div>
                <div>Learners: <strong className="text-slate-900">{data.learners.length}</strong></div>
                <div>Faculty: <strong className="text-slate-900">{data.faculty.length}</strong></div>
                <div>Events / Issues: <strong className="text-slate-900">{data.events.length} / {data.issues.length}</strong></div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button variant="outline" size="sm" onClick={exportSnapshot}>
                  <Download className="h-3.5 w-3.5" /> Backup JSON
                </Button>
                <Button variant="outline" size="sm" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setResetOpen(true)}>
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Seed Data
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                <CardTitle>Active Operator Persona</CardTitle>
              </div>
              <CardDescription>Switch between Program Management roles for audit trail attribution.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {DEMO_USERS.map((demo) => {
                const active = user?.id === demo.id
                return (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() => {
                      signInDemo(demo)
                      toast('Switched operator persona', { description: `Now acting as ${demo.name} (${demo.role}).` })
                    }}
                    className={`flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                      active ? 'border-blue-600 bg-blue-50/50' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-slate-900">{demo.name}</div>
                      <div className="text-[11px] text-slate-500">{demo.role} · {demo.department}</div>
                    </div>
                    {active && <Badge variant="default">Active</Badge>}
                  </button>
                )
              })}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset Demo Workspace to Initial Seed?"
        description="This restores the original 3 universities, 6 programs, 12 cohorts, 500 learners, 30 faculty, 50 calendar events, and 25 operational issues."
        confirmLabel="Reset Workspace"
        onConfirm={() => {
          resetDemoData()
          toast('Demo workspace restored', {
            description: 'Initial realistic dataset and sample scenarios have been restored.',
            variant: 'info',
          })
        }}
      />
    </div>
  )
}
