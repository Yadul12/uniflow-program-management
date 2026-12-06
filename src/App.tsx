import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { UniFlowProvider, useUniFlow } from '@/store/UniFlowContext'
import { ToastProvider } from '@/components/ui/toast'
import { AppShell } from '@/components/layout/AppShell'
import { LoginPage } from '@/pages/LoginPage'
import { OverviewPage } from '@/pages/OverviewPage'
import { UniversitiesPage } from '@/pages/UniversitiesPage'
import { ProgramsPage } from '@/pages/ProgramsPage'
import { ProgramDetailPage } from '@/pages/ProgramDetailPage'
import { CohortsPage } from '@/pages/CohortsPage'
import { CohortDetailPage } from '@/pages/CohortDetailPage'
import { LearnersPage } from '@/pages/LearnersPage'
import { CalendarPage } from '@/pages/CalendarPage'
import { TasksPage } from '@/pages/TasksPage'
import { RisksPage } from '@/pages/RisksPage'
import { ReportsPage } from '@/pages/ReportsPage'
import { SettingsPage } from '@/pages/SettingsPage'

function ProtectedApp() {
  const { user } = useUniFlow()
  if (!user) {
    return <Navigate to="/login" replace />
  }
  return <AppShell />
}

export default function App() {
  return (
    <ToastProvider>
      <UniFlowProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedApp />}>
              <Route path="/" element={<OverviewPage />} />
              <Route path="/universities" element={<UniversitiesPage />} />
              <Route path="/programs" element={<ProgramsPage />} />
              <Route path="/programs/:id" element={<ProgramDetailPage />} />
              <Route path="/cohorts" element={<CohortsPage />} />
              <Route path="/cohorts/:id" element={<CohortDetailPage />} />
              <Route path="/learners" element={<LearnersPage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/tasks" element={<TasksPage />} />
              <Route path="/risks" element={<RisksPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </UniFlowProvider>
    </ToastProvider>
  )
}
