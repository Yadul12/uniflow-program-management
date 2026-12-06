import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Database, Lock, ShieldCheck } from 'lucide-react'
import { DEMO_USERS, useUniFlow } from '@/store/UniFlowContext'
import { Button } from '@/components/ui/button'
import { Input, Label } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'

export function LoginPage() {
  const { signInDemo, signInSupabase, isSupabaseConnected } = useUniFlow()
  const navigate = useNavigate()
  const [email, setEmail] = React.useState('sarah.chen@uniflow.edu')
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!isSupabaseConnected) {
      signInDemo(DEMO_USERS[0])
      navigate('/')
      return
    }
    setSubmitting(true)
    const res = await signInSupabase(email, password)
    setSubmitting(false)
    if (res.error) {
      setError(res.error)
      return
    }
    navigate('/')
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Left Enterprise Overview Column */}
      <div className="hidden w-[44%] flex-col justify-between bg-slate-900 p-10 text-slate-300 lg:flex">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-600 text-sm font-bold text-white">
              U
            </div>
            <div>
              <div className="text-base font-semibold text-white">UniFlow</div>
              <div className="text-xs text-slate-400">University Program Management Command Center</div>
            </div>
          </div>

          <h1 className="mt-12 text-3xl font-semibold tracking-tight text-white">
            Orchestrate university partnerships from enrolment to certification.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Unified academic operations workspace built for Program Managers overseeing multi-university portfolios, cohorts, faculty calendars, transparent program health scoring, and executive MIS reporting.
          </p>

          <div className="mt-8 space-y-3 text-xs">
            {[
              'Real-time Program Health Engine derived from live cohort & issue data',
              'Interactive Month/Week/Day Academic Calendar with automatic conflict detection',
              'Full CRUD across 3 universities, 6 programs, 12 cohorts, 500 learners, and 30 faculty',
              'Executive MIS suite with instant CSV and Excel (.xlsx) exports',
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5 text-slate-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4 text-xs">
          <div className="flex items-center gap-2 font-medium text-white">
            <Database className="h-4 w-4 text-blue-400" />
            {isSupabaseConnected ? 'Supabase PostgreSQL Auth Enabled' : 'Instant Persistent Demo Mode Active'}
          </div>
          <p className="mt-1 text-slate-400">
            {isSupabaseConnected
              ? 'Authenticate using your organization Supabase credentials or explore with a demo persona.'
              : 'All edits, learner allocations, attendance updates, and resolved risks persist automatically in your browser.'}
          </p>
        </div>
      </div>

      {/* Right Sign-In Column */}
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center lg:text-left">
            <Badge variant={isSupabaseConnected ? 'success' : 'default'} dot>
              {isSupabaseConnected ? 'Supabase Connected' : 'Interactive Demo Access'}
            </Badge>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
              Sign in to UniFlow
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Select a Program Management persona for instant exploration or sign in with credentials.
            </p>
          </div>

          {/* Instant Demo Role Access */}
          <div className="space-y-2.5 rounded-lg border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900">One-Click Demo Workspace Access</span>
              <ShieldCheck className="h-4 w-4 text-blue-600" />
            </div>
            <div className="space-y-2">
              {DEMO_USERS.map((profile) => (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => {
                    signInDemo(profile)
                    navigate('/')
                  }}
                  className="flex w-full items-center justify-between rounded-md border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/50"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-900">{profile.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {profile.role} · {profile.department}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-blue-600" />
                </button>
              ))}
            </div>
          </div>

          {/* Supabase Email/Password Form */}
          <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <Lock className="h-3.5 w-3.5 text-slate-400" />
              Organization Sign In (Supabase Auth)
            </div>
            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="login-email">Work Email</Label>
              <Input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@university-ops.edu"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="login-password">Password</Label>
              <Input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isSupabaseConnected ? 'Enter your password' : 'Optional in Demo Mode'}
              />
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting
                ? 'Signing in...'
                : isSupabaseConnected
                ? 'Sign in with Supabase'
                : 'Continue to Demo Workspace'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
