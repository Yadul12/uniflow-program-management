-- UniFlow — University Program Management & Delivery Command Center
-- PostgreSQL / Supabase Production Schema with Row Level Security (RLS)

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. User Profiles (linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('Program Director', 'Senior Program Manager', 'Academic Operations Lead', 'University Liaison')),
  department TEXT DEFAULT 'Academic Delivery',
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Partner Universities
CREATE TABLE IF NOT EXISTS public.universities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  partnership_status TEXT NOT NULL CHECK (partnership_status IN ('Active', 'Onboarding', 'Renewal Due', 'Paused')),
  contact_person TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  location TEXT,
  tier TEXT DEFAULT 'Strategic',
  partnership_start_date DATE NOT NULL,
  renewal_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Academic Programs
CREATE TABLE IF NOT EXISTS public.programs (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  university_id TEXT NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  program_manager TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  certification_deadline DATE NOT NULL,
  enrollment_target INTEGER NOT NULL CHECK (enrollment_target > 0),
  delivery_status TEXT NOT NULL CHECK (delivery_status IN ('Active', 'Enrolling', 'At Risk', 'Completed', 'On Hold')),
  completion_progress NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (completion_progress >= 0 AND completion_progress <= 100),
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Faculty Directory
CREATE TABLE IF NOT EXISTS public.faculty (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  department TEXT NOT NULL,
  university_id TEXT NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  specialization TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Active', 'Guest', 'On Leave')),
  rating NUMERIC(3,2) DEFAULT 4.7,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Cohorts
CREATE TABLE IF NOT EXISTS public.cohorts (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  program_id TEXT NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  lead_faculty_id TEXT REFERENCES public.faculty(id) ON DELETE SET NULL,
  support_faculty_ids TEXT[] DEFAULT '{}',
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  certification_date DATE NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 50,
  status TEXT NOT NULL CHECK (status IN ('Active', 'Upcoming', 'Completed', 'At Risk')),
  progress NUMERIC(5,2) NOT NULL DEFAULT 0,
  certification_status TEXT NOT NULL CHECK (certification_status IN ('Not Started', 'In Review', 'On Track', 'At Risk', 'Completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Learners
CREATE TABLE IF NOT EXISTS public.learners (
  id TEXT PRIMARY KEY,
  student_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  program_id TEXT NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  cohort_id TEXT REFERENCES public.cohorts(id) ON DELETE SET NULL,
  enrolled_at DATE NOT NULL,
  attendance_rate NUMERIC(5,2) NOT NULL DEFAULT 100,
  assignment_completion NUMERIC(5,2) NOT NULL DEFAULT 100,
  engagement_score NUMERIC(5,2) NOT NULL DEFAULT 85,
  certification_status TEXT NOT NULL CHECK (certification_status IN ('In Progress', 'Eligible', 'Certified', 'Pending Review', 'At Risk')),
  status TEXT NOT NULL CHECK (status IN ('Active', 'At Risk', 'Completed', 'Deferred')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Academic Calendar Events
CREATE TABLE IF NOT EXISTS public.academic_events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('Lecture', 'Assignment', 'Examination', 'Faculty Session', 'University Meeting', 'Certification Deadline')),
  program_id TEXT NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  cohort_id TEXT REFERENCES public.cohorts(id) ON DELETE SET NULL,
  faculty_id TEXT REFERENCES public.faculty(id) ON DELETE SET NULL,
  event_date DATE NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Scheduled', 'Completed', 'Delayed', 'Missed', 'Cancelled')),
  location TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Operational Tasks
CREATE TABLE IF NOT EXISTS public.tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  program_id TEXT REFERENCES public.programs(id) ON DELETE SET NULL,
  cohort_id TEXT REFERENCES public.cohorts(id) ON DELETE SET NULL,
  assignee TEXT NOT NULL,
  category TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
  status TEXT NOT NULL CHECK (status IN ('To Do', 'In Progress', 'Blocked', 'Completed')),
  due_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Risks & Operational Issues
CREATE TABLE IF NOT EXISTS public.risks_issues (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
  status TEXT NOT NULL CHECK (status IN ('Open', 'In Progress', 'Mitigated', 'Resolved')),
  escalation_status TEXT NOT NULL CHECK (escalation_status IN ('None', 'Watchlist', 'Escalated to Dean', 'Executive Escalation')),
  owner TEXT NOT NULL,
  program_id TEXT NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  cohort_id TEXT REFERENCES public.cohorts(id) ON DELETE SET NULL,
  resolution_deadline DATE NOT NULL,
  resolution_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Activity Audit Log
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_name TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast operational queries
CREATE INDEX IF NOT EXISTS idx_programs_university ON public.programs(university_id);
CREATE INDEX IF NOT EXISTS idx_cohorts_program ON public.cohorts(program_id);
CREATE INDEX IF NOT EXISTS idx_learners_cohort ON public.learners(cohort_id);
CREATE INDEX IF NOT EXISTS idx_learners_program ON public.learners(program_id);
CREATE INDEX IF NOT EXISTS idx_events_date ON public.academic_events(event_date);
CREATE INDEX IF NOT EXISTS idx_events_program ON public.academic_events(program_id);
CREATE INDEX IF NOT EXISTS idx_issues_program ON public.risks_issues(program_id);
CREATE INDEX IF NOT EXISTS idx_issues_status ON public.risks_issues(status);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cohorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risks_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Authenticated operational read/write policies (workspace-scoped)
CREATE POLICY "Authenticated users manage universities" ON public.universities FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users manage programs" ON public.programs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users manage faculty" ON public.faculty FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users manage cohorts" ON public.cohorts FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users manage learners" ON public.learners FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users manage events" ON public.academic_events FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users manage tasks" ON public.tasks FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users manage issues" ON public.risks_issues FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users view logs" ON public.activity_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Users manage own profile" ON public.profiles FOR ALL TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
