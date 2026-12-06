import * as React from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  CalendarDays,
  CheckSquare,
  ChevronRight,
  Database,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldAlert,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { cn, formatDateTime, initials } from '@/lib/utils'
import { DEMO_USERS, useUniFlow } from '@/store/UniFlowContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/primitives'

interface NavItem {
  to: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  badgeKey?: 'issues' | 'conflicts'
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/universities', label: 'Universities', icon: Building2 },
  { to: '/programs', label: 'Programs', icon: BookOpen },
  { to: '/cohorts', label: 'Cohorts', icon: GraduationCap },
  { to: '/learners', label: 'Learners', icon: Users },
  { to: '/calendar', label: 'Academic Calendar', icon: CalendarDays, badgeKey: 'conflicts' },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/risks', label: 'Risks & Issues', icon: ShieldAlert, badgeKey: 'issues' },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function AppShell() {
  const {
    data,
    user,
    isSupabaseConnected,
    eventConflicts,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    signInDemo,
    signOut,
  } = useUniFlow()
  const location = useLocation()
  const navigate = useNavigate()

  const [collapsed, setCollapsed] = React.useState(false)
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [helpOpen, setHelpOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState('')

  // Global Cmd+K / Ctrl+K listener
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // Close mobile sidebar on route change
  React.useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  const openCriticalCount = React.useMemo(
    () => data.issues.filter((i) => i.status !== 'Resolved' && i.priority === 'Critical').length,
    [data.issues]
  )

  // Dynamic breadcrumbs
  const breadcrumbs = React.useMemo(() => {
    const segs = location.pathname.split('/').filter(Boolean)
    const items: Array<{ label: string; to: string }> = [{ label: 'UniFlow', to: '/' }]
    if (segs.length === 0) {
      items.push({ label: 'Overview', to: '/' })
      return items
    }
    const rootMap: Record<string, string> = {
      universities: 'Universities',
      programs: 'Programs',
      cohorts: 'Cohorts',
      learners: 'Learners',
      calendar: 'Academic Calendar',
      tasks: 'Tasks',
      risks: 'Risks & Issues',
      reports: 'Reports',
      settings: 'Settings',
    }
    const root = segs[0]
    items.push({ label: rootMap[root] ?? root, to: `/${root}` })
    if (segs[1]) {
      if (root === 'programs') {
        const p = data.programs.find((x) => x.id === segs[1])
        items.push({ label: p ? p.name : segs[1], to: location.pathname })
      } else if (root === 'cohorts') {
        const c = data.cohorts.find((x) => x.id === segs[1])
        items.push({ label: c ? `${c.code} · ${c.name}` : segs[1], to: location.pathname })
      } else {
        items.push({ label: segs[1], to: location.pathname })
      }
    }
    return items
  }, [location.pathname, data.programs, data.cohorts])

  // Global search results
  const searchResults = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return []
    const hits: Array<{ type: string; title: string; subtitle: string; route: string }> = []

    data.universities
      .filter((u) => u.name.toLowerCase().includes(q) || u.contactPerson.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((u) =>
        hits.push({
          type: 'University',
          title: u.name,
          subtitle: `${u.partnershipStatus} · ${u.contactPerson}`,
          route: '/universities',
        })
      )

    data.programs
      .filter((p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((p) =>
        hits.push({
          type: 'Program',
          title: p.name,
          subtitle: `${p.code} · ${p.programManager}`,
          route: `/programs/${p.id}`,
        })
      )

    data.cohorts
      .filter((c) => c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((c) =>
        hits.push({
          type: 'Cohort',
          title: `${c.code} — ${c.name}`,
          subtitle: `${c.status} · Progress ${c.progress}%`,
          route: `/cohorts/${c.id}`,
        })
      )

    data.learners
      .filter((l) => l.name.toLowerCase().includes(q) || l.studentCode.toLowerCase().includes(q) || l.email.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((l) =>
        hits.push({
          type: 'Learner',
          title: l.name,
          subtitle: `${l.studentCode} · Attendance ${l.attendanceRate}%`,
          route: '/learners',
        })
      )

    data.events
      .filter((e) => e.title.toLowerCase().includes(q) || e.type.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((e) =>
        hits.push({
          type: 'Calendar',
          title: e.title,
          subtitle: `${e.type} · ${e.date} ${e.startTime}`,
          route: '/calendar',
        })
      )

    data.issues
      .filter((i) => i.title.toLowerCase().includes(q) || i.code.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((i) =>
        hits.push({
          type: 'Risk / Issue',
          title: `${i.code}: ${i.title}`,
          subtitle: `${i.priority} · ${i.status} · ${i.owner}`,
          route: '/risks',
        })
      )

    data.tasks
      .filter((t) => t.title.toLowerCase().includes(q) || t.assignee.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((t) =>
        hits.push({
          type: 'Task',
          title: t.title,
          subtitle: `${t.status} · Due ${t.dueDate}`,
          route: '/tasks',
        })
      )

    return hits
  }, [searchQuery, data])

  const renderSidebarContent = (isCompact: boolean) => (
    <div className="flex h-full flex-col bg-slate-900 text-slate-300">
      {/* Brand */}
      <div className={cn('flex h-14 items-center border-b border-slate-800 px-3.5', isCompact ? 'justify-center' : 'justify-between')}>
        <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-600 text-white font-bold text-sm shadow-xs">
            U
          </div>
          {!isCompact && (
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight text-white leading-none">UniFlow</div>
              <div className="mt-0.5 text-[10px] font-medium text-slate-400 truncate">Delivery Command Center</div>
            </div>
          )}
        </Link>
        {!isCompact && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="Collapse sidebar"
            className="hidden rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white lg:inline-flex"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-3" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const badgeCount =
            item.badgeKey === 'issues'
              ? openCriticalCount
              : item.badgeKey === 'conflicts'
              ? eventConflicts.length
              : 0

          const linkEl = (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors',
                  isCompact && 'justify-center px-2',
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0 opacity-90" />
              {!isCompact && <span className="flex-1 truncate">{item.label}</span>}
              {!isCompact && badgeCount > 0 && (
                <span className="inline-flex h-4 min-w-[18px] items-center justify-center rounded-full bg-red-500/90 px-1 text-[10px] font-semibold text-white tabular-nums">
                  {badgeCount}
                </span>
              )}
            </NavLink>
          )

          if (isCompact) {
            return (
              <Tooltip key={item.to} delayDuration={150}>
                <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                <TooltipContent side="right">
                  {item.label}
                  {badgeCount > 0 ? ` (${badgeCount})` : ''}
                </TooltipContent>
              </Tooltip>
            )
          }

          return linkEl
        })}
      </nav>

      {/* Sidebar Footer */}
      <div className="border-t border-slate-800 p-2.5">
        {isCompact ? (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            title="Expand sidebar"
            className="flex w-full items-center justify-center rounded-md p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        ) : (
          <div className="rounded-md border border-slate-800 bg-slate-950/60 px-2.5 py-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1.5 font-medium text-slate-300">
                <Database className="h-3.5 w-3.5 text-blue-400" />
                {isSupabaseConnected ? 'Supabase Live' : 'Demo Workspace'}
              </span>
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
            </div>
            <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
              {isSupabaseConnected
                ? 'Synced with PostgreSQL'
                : 'Changes persist in browser storage.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <TooltipProvider>
      <div className="flex min-h-screen bg-slate-50">
        {/* Desktop Fixed Sidebar */}
        <aside
          className={cn(
            'fixed inset-y-0 left-0 z-30 hidden border-r border-slate-800 transition-all duration-200 lg:block',
            collapsed ? 'w-[64px]' : 'w-[240px]'
          )}
        >
          {renderSidebarContent(collapsed)}
        </aside>

        {/* Mobile Drawer Sidebar */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/50"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="fixed inset-y-0 left-0 z-50 w-[240px] shadow-xl">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-3.5 rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
              {renderSidebarContent(false)}
            </aside>
          </div>
        )}

        {/* Main Column */}
        <div
          className={cn(
            'flex min-h-screen min-w-0 flex-1 flex-col transition-all duration-200',
            collapsed ? 'lg:pl-[64px]' : 'lg:pl-[240px]'
          )}
        >
          {/* Top Navigation Bar */}
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs lg:px-6">
            {/* Left: Mobile Menu + Breadcrumbs */}
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-xs">
                {breadcrumbs.map((crumb, idx) => {
                  const isLast = idx === breadcrumbs.length - 1
                  return (
                    <React.Fragment key={`${crumb.to}-${idx}`}>
                      {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
                      {isLast ? (
                        <span className="truncate font-semibold text-slate-900">{crumb.label}</span>
                      ) : (
                        <Link
                          to={crumb.to}
                          className="shrink-0 font-medium text-slate-500 transition-colors hover:text-slate-900"
                        >
                          {crumb.label}
                        </Link>
                      )}
                    </React.Fragment>
                  )
                })}
              </nav>
            </div>

            {/* Right: Global Search + Notifications + Help + User Profile */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="flex h-8 w-44 items-center justify-between rounded-md border border-slate-200 bg-slate-50/80 px-2.5 text-xs text-slate-500 transition-colors hover:border-slate-300 hover:bg-white sm:w-64"
              >
                <span className="flex items-center gap-2 truncate">
                  <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">Search UniFlow...</span>
                </span>
                <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-400 sm:inline-block">
                  ⌘K
                </kbd>
              </button>

              {/* Notifications */}
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label="Notifications"
                    className="relative flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-slate-600 transition-colors hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadNotificationCount > 0 && (
                      <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
                    )}
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-96">
                  <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-900">Operational Alerts</span>
                      <Badge variant="danger">{unreadNotificationCount} unread</Badge>
                    </div>
                    {unreadNotificationCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-[11px] font-medium text-blue-600 hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        All operational alerts are cleared.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id)
                            navigate(n.route)
                          }}
                          className={cn(
                            'flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50',
                            !n.read && 'bg-blue-50/30'
                          )}
                        >
                          <AlertTriangle
                            className={cn(
                              'mt-0.5 h-3.5 w-3.5 shrink-0',
                              n.severity === 'critical' ? 'text-red-500' : 'text-amber-500'
                            )}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium text-slate-900">{n.title}</p>
                            <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">{n.description}</p>
                            <p className="mt-1 text-[10px] text-slate-400">{formatDateTime(n.timestamp)}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </PopoverContent>
              </Popover>

              {/* Help */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="Help and scenarios guide"
                    onClick={() => setHelpOpen(true)}
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-slate-600 transition-colors hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                  >
                    <HelpCircle className="h-4 w-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>Help & Interview Scenarios</TooltipContent>
              </Tooltip>

              {/* User Profile */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2 py-1 text-left transition-colors hover:bg-slate-50"
                  >
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-[11px] font-semibold text-white">
                      {initials(user?.name ?? 'Sarah Chen')}
                    </div>
                    <div className="hidden text-left sm:block">
                      <div className="text-xs font-medium leading-tight text-slate-900">
                        {user?.name ?? 'Sarah Chen'}
                      </div>
                      <div className="text-[10px] leading-tight text-slate-500">
                        {user?.role ?? 'Program Director'}
                      </div>
                    </div>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel>
                    <div className="text-xs font-semibold text-slate-900">{user?.name}</div>
                    <div className="text-[11px] font-normal text-slate-500">{user?.email}</div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Switch Demo Persona</DropdownMenuLabel>
                  {DEMO_USERS.map((demo) => (
                    <DropdownMenuItem key={demo.id} onClick={() => signInDemo(demo)}>
                      <UserCheck className="h-3.5 w-3.5 text-blue-600" />
                      <div className="flex-1">
                        <div className="text-xs font-medium text-slate-900">{demo.name}</div>
                        <div className="text-[10px] text-slate-500">{demo.role}</div>
                      </div>
                      {user?.id === demo.id && <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/settings')}>
                    <Settings className="h-3.5 w-3.5 text-slate-500" />
                    Workspace Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={async () => {
                      await signOut()
                      navigate('/login')
                    }}
                    className="text-red-600 focus:bg-red-50 focus:text-red-700"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out / Switch Account
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          {/* Main Page Content */}
          <main className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 p-4 lg:p-6">
            <Outlet />
          </main>
        </div>

        {/* Global Search Command Dialog */}
        <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
          <DialogContent className="max-w-xl p-0 gap-0 overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search universities, programs, cohorts, learners, calendar events, issues..."
                className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <div className="max-h-96 overflow-y-auto p-2">
              {!searchQuery.trim() ? (
                <div className="space-y-1 p-2">
                  <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Quick Navigation
                  </p>
                  {NAV_ITEMS.slice(0, 8).map((item) => {
                    const Icon = item.icon
                    return (
                      <button
                        key={item.to}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false)
                          navigate(item.to)
                        }}
                        className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Icon className="h-3.5 w-3.5 text-slate-400" />
                        {item.label}
                      </button>
                    )
                  })}
                </div>
              ) : searchResults.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No matching records found for "{searchQuery}".
                </div>
              ) : (
                <div className="space-y-0.5">
                  {searchResults.map((hit, idx) => (
                    <button
                      key={`${hit.route}-${idx}`}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false)
                        setSearchQuery('')
                        navigate(hit.route)
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left hover:bg-slate-100"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-slate-900">{hit.title}</p>
                        <p className="truncate text-[11px] text-slate-500">{hit.subtitle}</p>
                      </div>
                      <Badge variant="neutral" className="shrink-0">
                        {hit.type}
                      </Badge>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* Help & Interview Scenarios Dialog */}
        <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>UniFlow Command Center Guide</DialogTitle>
              <DialogDescription>
                Explore live operational scenarios, transparent health scoring rules, and keyboard shortcuts.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 text-xs text-slate-600">
              <div>
                <h4 className="font-semibold text-slate-900">Built-In Realistic Scenarios</h4>
                <ul className="mt-1.5 space-y-1.5">
                  <li className="rounded-md border border-slate-200 bg-slate-50 p-2">
                    <span className="font-semibold text-slate-900">1. Delayed Examination:</span> Northbridge University delayed Applied AI Mid-Term Exam by 10 days (tracked in Risks `ISS-001` & Calendar).
                  </li>
                  <li className="rounded-md border border-slate-200 bg-slate-50 p-2">
                    <span className="font-semibold text-slate-900">2. Poor Cohort Attendance:</span> Cohort `FIN-2026-B` averages ~63.5% attendance, automatically flagging the program Critical. Adjust attendance in Cohorts to watch health recover live.
                  </li>
                  <li className="rounded-md border border-slate-200 bg-slate-50 p-2">
                    <span className="font-semibold text-slate-900">3. Missed Faculty Session:</span> Dr. Marcus Vance missed a live Applied Statistics session (`ISS-003` & Academic Calendar).
                  </li>
                  <li className="rounded-md border border-slate-200 bg-slate-50 p-2">
                    <span className="font-semibold text-slate-900">4. Approaching Certification Deadline:</span> FinTech & Risk Analytics certification closes in 9 days with pending capstones (`ISS-004`).
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-slate-900">Program Health Engine Weights</h4>
                <p className="mt-1 leading-relaxed">
                  Attendance (25%) · Assignment Completion (20%) · Calendar Adherence (20%) · Open Critical Issues (20%) · Learner Engagement (15%). Hard-gate rules trigger Critical status on ≥2 open critical issues or attendance below 70%.
                </p>
              </div>
              <div className="flex items-center justify-between rounded-md border border-blue-100 bg-blue-50/70 px-3 py-2 text-blue-900">
                <span>Press <kbd className="rounded border border-blue-200 bg-white px-1.5 py-0.5 font-mono text-[10px]">Ctrl/⌘ + K</kbd> anytime for Global Search</span>
                <Button size="sm" variant="outline" onClick={() => setHelpOpen(false)}>
                  Got it
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  )
}
