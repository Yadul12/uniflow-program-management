import type {
  AcademicEvent,
  AcademicEventType,
  ActivityLog,
  Cohort,
  Faculty,
  Learner,
  LearnerCertStatus,
  Program,
  RiskIssue,
  TaskItem,
  UniFlowStoreData,
  University,
  WorkspaceSettings,
} from '@/types/uniflow'
import { addDays, toISODate } from '@/lib/utils'

// Deterministic PRNG so initial seed data is 100% consistent and reproducible
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const FIRST_NAMES = [
  'Aarav', 'Sophia', 'Liam', 'Priya', 'Noah', 'Maya', 'Ethan', 'Ananya',
  'Lucas', 'Zara', 'Mateo', 'Chloe', 'Rohan', 'Hannah', 'Daniel', 'Nadia',
  'Oliver', 'Kavya', 'James', 'Elena', 'Arjun', 'Grace', 'Benjamin', 'Aisha',
  'Samuel', 'Claire', 'Vikram', 'Nora', 'Henry', 'Meera', 'Alexander', 'Layla',
  'Sebastian', 'Diya', 'Jack', 'Amara', 'Owen', 'Tara', 'Caleb', 'Sienna',
  'Dev', 'Audrey', 'Nathan', 'Isha', 'Gabriel', 'Leah', 'Julian', 'Rhea',
  'Leo', 'Naomi',
]

const LAST_NAMES = [
  'Patel', 'Chen', 'Williams', 'Sharma', 'Rodriguez', 'Kim', 'Anderson', 'Nair',
  'Thompson', 'Alvarez', 'Gupta', 'Mitchell', 'Okafor', 'Brooks', 'Desai', 'Bennett',
  'Foster', 'Mehta', 'Morales', 'Sullivan', 'Kulkarni', 'Hayes', 'Chakraborty', 'Price',
  'Ross', 'Verma', 'Rivera', 'Jenkins', 'Rao', 'Coleman', 'Singh', 'Howard',
  'Ward', 'Bhatia', 'Torres', 'Peterson', 'Iyer', 'Gray', 'Ramirez', 'James',
  'Watson', 'Kapoor', 'Sanders', 'Kelly', 'Banerjee', 'Sanders', 'Cox', 'Diaz',
  'Malhotra', 'Reynolds',
]

export const PROGRAM_MANAGERS = [
  'Sarah Chen',
  'David Miller',
  'Priya Nair',
  'Jonathan Brooks',
]

export const DEFAULT_SETTINGS: WorkspaceSettings = {
  organizationName: 'UniFlow Global Academic Operations',
  academicYear: '2026–2027',
  attendanceTarget: 82,
  assignmentTarget: 80,
  engagementTarget: 76,
  calendarAdherenceTarget: 90,
  enableConflictAlerts: true,
  enableDeadlineAlerts: true,
}

export function createSeedData(anchorDate = new Date()): UniFlowStoreData {
  const rand = mulberry32(20261206)
  const today = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate())
  const d = (offset: number) => toISODate(addDays(today, offset))
  const iso = (offsetDays: number, hoursAgo = 0) => {
    const dt = addDays(today, offsetDays)
    dt.setHours(Math.max(8, 17 - hoursAgo), Math.floor(rand() * 50), 0, 0)
    return dt.toISOString()
  }

  // 1. EXACTLY 3 UNIVERSITIES
  const universities: University[] = [
    {
      id: 'univ-1',
      name: 'Northbridge University',
      partnershipStatus: 'Active',
      contactPerson: 'Dr. Eleanor Vance',
      email: 'e.vance@northbridge.edu',
      phone: '+1 (617) 555-0194',
      location: 'Boston, MA',
      tier: 'Strategic',
      partnershipStartDate: d(-540),
      renewalDate: d(190),
      notes: 'Flagship engineering & AI university partner. Joint academic governance committee meets monthly.',
    },
    {
      id: 'univ-2',
      name: 'Pacific Tech Institute',
      partnershipStatus: 'Renewal Due',
      contactPerson: 'Prof. Rajesh Kulkarni',
      email: 'r.kulkarni@pacifictech.edu',
      phone: '+1 (415) 555-0148',
      location: 'San Francisco, CA',
      tier: 'Strategic',
      partnershipStartDate: d(-695),
      renewalDate: d(35),
      notes: 'Executive FinTech & Cybersecurity partner. Multi-year renewal agreement currently under legal review.',
    },
    {
      id: 'univ-3',
      name: 'Sterling School of Management',
      partnershipStatus: 'Active',
      contactPerson: 'Dean Clara Thornton',
      email: 'c.thornton@sterlingmgmt.edu',
      phone: '+44 20 7946 0821',
      location: 'London, UK',
      tier: 'Premier',
      partnershipStartDate: d(-380),
      renewalDate: d(350),
      notes: 'Executive management and healthcare analytics programs delivered across EMEA and North America.',
    },
  ]

  // 2. EXACTLY 6 PROGRAMS
  const programs: Program[] = [
    {
      id: 'prog-1',
      code: 'NB-AIML-26',
      name: 'PG Diploma in Applied AI & Machine Learning',
      universityId: 'univ-1',
      category: 'Data & AI',
      programManager: 'Sarah Chen',
      startDate: d(-140),
      endDate: d(75),
      certificationDeadline: d(68),
      enrollmentTarget: 100,
      deliveryStatus: 'At Risk',
      completionProgress: 64,
      description: 'Applied deep learning, MLOps, and production AI systems co-delivered with Northbridge Engineering faculty.',
    },
    {
      id: 'prog-2',
      code: 'NB-CLD-26',
      name: 'M.Sc. in Cloud & Distributed Systems',
      universityId: 'univ-1',
      category: 'Cloud Engineering',
      programManager: 'David Miller',
      startDate: d(-160),
      endDate: d(95),
      certificationDeadline: d(88),
      enrollmentTarget: 80,
      deliveryStatus: 'Active',
      completionProgress: 74,
      description: 'Enterprise cloud architecture, Kubernetes orchestration, distributed databases, and site reliability engineering.',
    },
    {
      id: 'prog-3',
      code: 'PT-FIN-26',
      name: 'Executive Certificate in FinTech & Risk Analytics',
      universityId: 'univ-2',
      category: 'FinTech',
      programManager: 'Priya Nair',
      startDate: d(-165),
      endDate: d(16),
      certificationDeadline: d(9), // Approaching certification deadline scenario!
      enrollmentTarget: 90,
      deliveryStatus: 'At Risk',
      completionProgress: 86,
      description: 'Algorithmic risk modeling, payment rails, regulatory compliance, and quantitative credit analytics.',
    },
    {
      id: 'prog-4',
      code: 'PT-CYB-26',
      name: 'Professional Diploma in Cybersecurity Operations',
      universityId: 'univ-2',
      category: 'Cybersecurity',
      programManager: 'David Miller',
      startDate: d(-110),
      endDate: d(105),
      certificationDeadline: d(98),
      enrollmentTarget: 75,
      deliveryStatus: 'Active',
      completionProgress: 56,
      description: 'SOC operations, cloud security posture, incident response playbooks, and offensive security labs.',
    },
    {
      id: 'prog-5',
      code: 'SM-DPM-26',
      name: 'MBA Essentials in Digital Product Management',
      universityId: 'univ-3',
      category: 'Product Management',
      programManager: 'Sarah Chen',
      startDate: d(-125),
      endDate: d(60),
      certificationDeadline: d(52),
      enrollmentTarget: 95,
      deliveryStatus: 'Active',
      completionProgress: 68,
      description: 'Product strategy, experimentation, B2B SaaS growth metrics, and cross-functional executive roadmapping.',
    },
    {
      id: 'prog-6',
      code: 'SM-HDA-26',
      name: 'Postgraduate Program in Healthcare Data Analytics',
      universityId: 'univ-3',
      category: 'Healthcare Analytics',
      programManager: 'Priya Nair',
      startDate: d(-135),
      endDate: d(80),
      certificationDeadline: d(72),
      enrollmentTarget: 80,
      deliveryStatus: 'Active',
      completionProgress: 71,
      description: 'Clinical outcomes modeling, FHIR interoperability, hospital capacity analytics, and biostatistics.',
    },
  ]

  // 3. EXACTLY 30 FACULTY MEMBERS
  const facultySpecs: Array<[string, string, string, string, string, 'Active' | 'Guest' | 'On Leave']> = [
    ['Dr. Marcus Vance', 'Associate Professor', 'Applied Statistics & AI', 'univ-1', 'Statistical Learning & Bayesian Inference', 'Active'],
    ['Prof. Lin Wei-Chen', 'Chair of AI Systems', 'Computer Science', 'univ-1', 'Deep Learning & Foundation Models', 'Active'],
    ['Dr. Hannah Lindqvist', 'Senior Lecturer', 'Machine Learning', 'univ-1', 'MLOps & Model Evaluation', 'Active'],
    ['Prof. Robert Alcott', 'Professor', 'Distributed Computing', 'univ-1', 'Cloud Native Architecture', 'Active'],
    ['Dr. Vikramaditya Rao', 'Associate Professor', 'Systems Engineering', 'univ-1', 'Kubernetes & High Availability', 'Active'],
    ['Dr. Sofia Castellanos', 'Assistant Professor', 'Data Engineering', 'univ-1', 'Streaming Pipelines & Lakehouses', 'Active'],
    ['Prof. Arthur Pendelton', 'Visiting Faculty', 'Computer Science', 'univ-1', 'Compiler & Runtime Optimization', 'Guest'],
    ['Dr. Amara Osei', 'Senior Lecturer', 'AI Governance', 'univ-1', 'Responsible AI & Evaluation', 'Active'],
    ['Dr. Kevin Takahashi', 'Associate Professor', 'Systems Security', 'univ-1', 'Distributed Consensus & Reliability', 'Active'],
    ['Prof. Margaret Sterling', 'Professor', 'Mathematics', 'univ-1', 'Optimization & Linear Algebra', 'Active'],

    ['Prof. Rajesh Kulkarni', 'Program Chair', 'Financial Engineering', 'univ-2', 'Quantitative Credit Risk', 'Active'],
    ['Dr. Elena Rostova', 'Associate Professor', 'FinTech Systems', 'univ-2', 'Digital Banking & Payment Rails', 'Active'],
    ['Dr. Derek Morales', 'Senior Lecturer', 'Risk Analytics', 'univ-2', 'Basel IV & Stress Testing', 'Active'],
    ['Prof. Catherine Wu', 'Professor', 'Information Security', 'univ-2', 'Zero-Trust Cloud Security', 'Active'],
    ['Dr. Omar Al-Mansoor', 'Associate Professor', 'Cyber Defense', 'univ-2', 'Threat Hunting & SOC Architecture', 'Active'],
    ['Dr. Tessa Gallagher', 'Assistant Professor', 'Cryptography', 'univ-2', 'Identity & Cryptographic Protocols', 'Active'],
    ['Prof. Alan K. Mercer', 'Industry Fellow', 'FinTech Regulation', 'univ-2', 'RegTech & Compliance Frameworks', 'Guest'],
    ['Dr. Priya Subramanian', 'Senior Lecturer', 'Quantitative Methods', 'univ-2', 'Time Series Forecasting', 'Active'],
    ['Dr. Nathan Kowalski', 'Associate Professor', 'Network Security', 'univ-2', 'Incident Response & Forensics', 'Active'],
    ['Prof. Beatrice Holloway', 'Visiting Professor', 'Corporate Finance', 'univ-2', 'Venture Valuation & Treasury', 'Guest'],

    ['Dean Clara Thornton', 'Dean of Executive Ed', 'Management Strategy', 'univ-3', 'Digital Transformation Strategy', 'Active'],
    ['Prof. Jonathan Mercer', 'Professor', 'Product Management', 'univ-3', 'Enterprise SaaS Roadmapping', 'Active'],
    ['Dr. Anika Lindstrom', 'Associate Professor', 'Innovation & Design', 'univ-3', 'Product Discovery & Experimentation', 'Active'],
    ['Dr. Samuel Boateng', 'Senior Lecturer', 'Growth Analytics', 'univ-3', 'Pricing & Retention Modeling', 'Active'],
    ['Prof. Harishankar Iyer', 'Chair of Health Informatics', 'Biostatistics', 'univ-3', 'Clinical Outcomes Analytics', 'Active'],
    ['Dr. Rachel Goldstein', 'Associate Professor', 'Healthcare Operations', 'univ-3', 'Hospital Capacity & Workforce Optimization', 'Active'],
    ['Dr. Mateo Silva', 'Assistant Professor', 'Health Data Systems', 'univ-3', 'FHIR & Healthcare Interoperability', 'Active'],
    ['Prof. Fiona MacLeod', 'Visiting Faculty', 'Leadership', 'univ-3', 'Executive Stakeholder Alignment', 'Guest'],
    ['Dr. Chloe Dubois', 'Senior Lecturer', 'Marketing Science', 'univ-3', 'Customer Segmentation & Attribution', 'Active'],
    ['Dr. Benjamin Adler', 'Associate Professor', 'Epidemiology & Data', 'univ-3', 'Real-World Evidence & Survival Models', 'On Leave'],
  ]

  const faculty: Faculty[] = facultySpecs.map(([name, title, department, universityId, specialization, status], idx) => ({
    id: `fac-${idx + 1}`,
    name,
    email: `${name.toLowerCase().replace(/[^a-z\s]/g, '').trim().replace(/\s+/g, '.')}@faculty.uniflow.edu`,
    title,
    department,
    universityId,
    specialization,
    status,
    rating: Number((4.4 + (idx % 6) * 0.1).toFixed(1)),
  }))

  // 4. EXACTLY 12 COHORTS (2 per program)
  const cohorts: Cohort[] = [
    {
      id: 'coh-1',
      code: 'AIML-2026-A',
      name: 'Applied AI — Fall Executive Cohort A',
      programId: 'prog-1',
      leadFacultyId: 'fac-2',
      supportFacultyIds: ['fac-1', 'fac-3'],
      startDate: d(-140),
      endDate: d(75),
      certificationDate: d(68),
      capacity: 50,
      status: 'Active',
      progress: 68,
      certificationStatus: 'On Track',
    },
    {
      id: 'coh-2',
      code: 'AIML-2026-B',
      name: 'Applied AI — Fall Weekend Cohort B',
      programId: 'prog-1',
      leadFacultyId: 'fac-1', // Dr. Marcus Vance — missed session scenario
      supportFacultyIds: ['fac-3', 'fac-8'],
      startDate: d(-125),
      endDate: d(75),
      certificationDate: d(68),
      capacity: 50,
      status: 'At Risk',
      progress: 60,
      certificationStatus: 'In Review',
    },
    {
      id: 'coh-3',
      code: 'CLD-2026-A',
      name: 'Cloud Systems — Cohort A',
      programId: 'prog-2',
      leadFacultyId: 'fac-4',
      supportFacultyIds: ['fac-5', 'fac-6'],
      startDate: d(-160),
      endDate: d(95),
      certificationDate: d(88),
      capacity: 45,
      status: 'Active',
      progress: 76,
      certificationStatus: 'On Track',
    },
    {
      id: 'coh-4',
      code: 'CLD-2026-B',
      name: 'Cloud Systems — Cohort B',
      programId: 'prog-2',
      leadFacultyId: 'fac-5',
      supportFacultyIds: ['fac-6', 'fac-9'],
      startDate: d(-145),
      endDate: d(95),
      certificationDate: d(88),
      capacity: 40,
      status: 'Active',
      progress: 72,
      certificationStatus: 'On Track',
    },
    {
      id: 'coh-5',
      code: 'FIN-2026-A',
      name: 'FinTech & Risk — Leadership Cohort A',
      programId: 'prog-3',
      leadFacultyId: 'fac-11',
      supportFacultyIds: ['fac-12', 'fac-17'],
      startDate: d(-165),
      endDate: d(16),
      certificationDate: d(9),
      capacity: 50,
      status: 'Active',
      progress: 90,
      certificationStatus: 'In Review',
    },
    {
      id: 'coh-6',
      code: 'FIN-2026-B',
      name: 'FinTech & Risk — Evening Cohort B',
      programId: 'prog-3',
      leadFacultyId: 'fac-12',
      supportFacultyIds: ['fac-13', 'fac-18'],
      startDate: d(-165),
      endDate: d(16),
      certificationDate: d(9),
      capacity: 45,
      status: 'At Risk', // Poor attendance scenario (~63-65%)!
      progress: 81,
      certificationStatus: 'At Risk',
    },
    {
      id: 'coh-7',
      code: 'CYB-2026-A',
      name: 'Cybersecurity Ops — Cohort A',
      programId: 'prog-4',
      leadFacultyId: 'fac-14',
      supportFacultyIds: ['fac-15', 'fac-16'],
      startDate: d(-110),
      endDate: d(105),
      certificationDate: d(98),
      capacity: 40,
      status: 'Active',
      progress: 58,
      certificationStatus: 'On Track',
    },
    {
      id: 'coh-8',
      code: 'CYB-2026-B',
      name: 'Cybersecurity Ops — Cohort B',
      programId: 'prog-4',
      leadFacultyId: 'fac-15',
      supportFacultyIds: ['fac-19', 'fac-16'],
      startDate: d(-95),
      endDate: d(105),
      certificationDate: d(98),
      capacity: 40,
      status: 'Active',
      progress: 54,
      certificationStatus: 'On Track',
    },
    {
      id: 'coh-9',
      code: 'DPM-2026-A',
      name: 'Digital Product Mgmt — EMEA Cohort A',
      programId: 'prog-5',
      leadFacultyId: 'fac-22',
      supportFacultyIds: ['fac-23', 'fac-28'],
      startDate: d(-125),
      endDate: d(60),
      certificationDate: d(52),
      capacity: 50,
      status: 'Active',
      progress: 72,
      certificationStatus: 'On Track',
    },
    {
      id: 'coh-10',
      code: 'DPM-2026-B',
      name: 'Digital Product Mgmt — Americas Cohort B',
      programId: 'prog-5',
      leadFacultyId: 'fac-23',
      supportFacultyIds: ['fac-24', 'fac-29'],
      startDate: d(-115),
      endDate: d(60),
      certificationDate: d(52),
      capacity: 50,
      status: 'Active',
      progress: 64,
      certificationStatus: 'In Review',
    },
    {
      id: 'coh-11',
      code: 'HDA-2026-A',
      name: 'Healthcare Analytics — Clinical Cohort A',
      programId: 'prog-6',
      leadFacultyId: 'fac-25',
      supportFacultyIds: ['fac-26', 'fac-27'],
      startDate: d(-135),
      endDate: d(80),
      certificationDate: d(72),
      capacity: 45,
      status: 'Active',
      progress: 74,
      certificationStatus: 'On Track',
    },
    {
      id: 'coh-12',
      code: 'HDA-2026-B',
      name: 'Healthcare Analytics — Operations Cohort B',
      programId: 'prog-6',
      leadFacultyId: 'fac-26',
      supportFacultyIds: ['fac-27', 'fac-30'],
      startDate: d(-120),
      endDate: d(80),
      certificationDate: d(72),
      capacity: 40,
      status: 'Active',
      progress: 68,
      certificationStatus: 'On Track',
    },
  ]

  // 5. EXACTLY 500 LEARNERS (sum of counts = 500)
  // Profiles tune each cohort realistically so health engine reflects real operational scenarios!
  const cohortLearnerProfiles: Array<{
    cohortId: string
    programId: string
    count: number
    attBase: number
    attSpread: number
    asgBase: number
    asgSpread: number
    engBase: number
    certMix: 'high' | 'mid' | 'finA' | 'finB' | 'early'
    enrollMinOffset: number
    enrollMaxOffset: number
  }> = [
    { cohortId: 'coh-1', programId: 'prog-1', count: 48, attBase: 86, attSpread: 11, asgBase: 84, asgSpread: 12, engBase: 83, certMix: 'mid', enrollMinOffset: -185, enrollMaxOffset: -135 },
    { cohortId: 'coh-2', programId: 'prog-1', count: 44, attBase: 76, attSpread: 13, asgBase: 74, asgSpread: 14, engBase: 73, certMix: 'early', enrollMinOffset: -155, enrollMaxOffset: -105 },
    { cohortId: 'coh-3', programId: 'prog-2', count: 40, attBase: 90, attSpread: 8, asgBase: 89, asgSpread: 9, engBase: 87, certMix: 'high', enrollMinOffset: -195, enrollMaxOffset: -140 },
    { cohortId: 'coh-4', programId: 'prog-2', count: 36, attBase: 87, attSpread: 9, asgBase: 85, asgSpread: 10, engBase: 84, certMix: 'high', enrollMinOffset: -160, enrollMaxOffset: -110 },
    { cohortId: 'coh-5', programId: 'prog-3', count: 46, attBase: 85, attSpread: 10, asgBase: 84, asgSpread: 10, engBase: 82, certMix: 'finA', enrollMinOffset: -190, enrollMaxOffset: -145 },
    // Scenario: Cohort FIN-2026-B showing poor attendance (~63.5%)
    { cohortId: 'coh-6', programId: 'prog-3', count: 42, attBase: 63.5, attSpread: 13, asgBase: 67, asgSpread: 14, engBase: 64, certMix: 'finB', enrollMinOffset: -170, enrollMaxOffset: -120 },
    { cohortId: 'coh-7', programId: 'prog-4', count: 38, attBase: 89, attSpread: 8, asgBase: 88, asgSpread: 9, engBase: 86, certMix: 'mid', enrollMinOffset: -130, enrollMaxOffset: -75 },
    { cohortId: 'coh-8', programId: 'prog-4', count: 34, attBase: 86, attSpread: 9, asgBase: 85, asgSpread: 10, engBase: 83, certMix: 'mid', enrollMinOffset: -100, enrollMaxOffset: -35 },
    { cohortId: 'coh-9', programId: 'prog-5', count: 48, attBase: 84, attSpread: 10, asgBase: 81, asgSpread: 12, engBase: 81, certMix: 'mid', enrollMinOffset: -140, enrollMaxOffset: -85 },
    { cohortId: 'coh-10', programId: 'prog-5', count: 44, attBase: 78, attSpread: 12, asgBase: 72, asgSpread: 13, engBase: 74, certMix: 'early', enrollMinOffset: -95, enrollMaxOffset: -20 },
    { cohortId: 'coh-11', programId: 'prog-6', count: 42, attBase: 91, attSpread: 7, asgBase: 90, asgSpread: 8, engBase: 89, certMix: 'high', enrollMinOffset: -145, enrollMaxOffset: -90 },
    { cohortId: 'coh-12', programId: 'prog-6', count: 38, attBase: 88, attSpread: 8, asgBase: 86, asgSpread: 9, engBase: 85, certMix: 'high', enrollMinOffset: -80, enrollMaxOffset: -12 },
  ]

  const learners: Learner[] = []
  let seq = 1
  for (const prof of cohortLearnerProfiles) {
    for (let i = 0; i < prof.count; i++) {
      const first = FIRST_NAMES[(seq * 7 + i * 3) % FIRST_NAMES.length]
      const last = LAST_NAMES[(seq * 11 + i * 5) % LAST_NAMES.length]
      const att = Number(
        Math.min(100, Math.max(42, prof.attBase + (rand() - 0.5) * 2 * prof.attSpread)).toFixed(1)
      )
      const asg = Number(
        Math.min(100, Math.max(40, prof.asgBase + (rand() - 0.5) * 2 * prof.asgSpread)).toFixed(1)
      )
      const eng = Number(
        Math.min(100, Math.max(44, prof.engBase + (rand() - 0.5) * 18)).toFixed(1)
      )

      const enrollOffset = Math.round(
        prof.enrollMinOffset + rand() * (prof.enrollMaxOffset - prof.enrollMinOffset)
      )

      let certificationStatus: LearnerCertStatus = 'In Progress'
      if (prof.certMix === 'high') {
        const r = rand()
        certificationStatus = r < 0.45 ? 'Certified' : r < 0.85 ? 'Eligible' : 'In Progress'
      } else if (prof.certMix === 'mid') {
        const r = rand()
        certificationStatus = r < 0.24 ? 'Certified' : r < 0.66 ? 'Eligible' : r < 0.92 ? 'In Progress' : 'Pending Review'
      } else if (prof.certMix === 'finA') {
        const r = rand()
        certificationStatus = r < 0.52 ? 'Certified' : r < 0.84 ? 'Eligible' : 'Pending Review'
      } else if (prof.certMix === 'finB') {
        // 14+ learners pending review / at risk right before certification deadline!
        if (att < 62) certificationStatus = 'At Risk'
        else if (i % 3 === 0) certificationStatus = 'Pending Review'
        else if (i % 3 === 1) certificationStatus = 'Eligible'
        else certificationStatus = 'Certified'
      } else {
        const r = rand()
        certificationStatus = att < 68 ? 'At Risk' : r < 0.16 ? 'Certified' : r < 0.48 ? 'Eligible' : 'In Progress'
      }

      const learnerStatus =
        att < 68 || certificationStatus === 'At Risk'
          ? 'At Risk'
          : certificationStatus === 'Certified'
          ? 'Completed'
          : 'Active'

      learners.push({
        id: `lrn-${seq}`,
        studentCode: `UF-${String(2026000 + seq)}`,
        name: `${first} ${last}`,
        email: `${first.toLowerCase()}.${last.toLowerCase()}.${seq}@learners.uniflow.edu`,
        programId: prof.programId,
        cohortId: prof.cohortId,
        enrolledAt: d(enrollOffset),
        attendanceRate: att,
        assignmentCompletion: asg,
        engagementScore: eng,
        certificationStatus,
        status: learnerStatus,
      })
      seq++
    }
  }

  // 6. EXACTLY 50 ACADEMIC EVENTS (spread around today across all 6 event types)
  const featuredEvents: AcademicEvent[] = [
    // Scenario 1: University delaying an examination
    {
      id: 'evt-1',
      title: 'Mid-Term Applied AI Capstone Examination (Delayed +10d)',
      type: 'Examination',
      programId: 'prog-1',
      cohortId: 'coh-1',
      facultyId: 'fac-2',
      date: d(4),
      startTime: '10:00',
      endTime: '12:30',
      status: 'Delayed',
      location: 'Proctored Exam Portal — Northbridge',
      notes: 'Delayed by Northbridge Academic Senate pending external rubric sign-off. Revised window requested.',
      scenarioTag: 'exam-delay',
    },
    // Scenario 3: Faculty member missing a scheduled session
    {
      id: 'evt-2',
      title: 'Applied Statistics & Bayesian Labs — Live Session',
      type: 'Faculty Session',
      programId: 'prog-1',
      cohortId: 'coh-2',
      facultyId: 'fac-1', // Dr. Marcus Vance
      date: d(-2),
      startTime: '14:00',
      endTime: '16:00',
      status: 'Missed',
      location: 'Zoom Webinar Room B',
      notes: 'Dr. Marcus Vance missed scheduled live session due to flight cancellation without 24h escalation. Makeup lab required.',
      scenarioTag: 'missed-faculty',
    },
    // Scenario 4: Program approaching certification deadline
    {
      id: 'evt-3',
      title: 'FinTech & Risk Final Certification Clearance Deadline',
      type: 'Certification Deadline',
      programId: 'prog-3',
      cohortId: 'coh-6',
      facultyId: 'fac-11',
      date: d(9),
      startTime: '17:00',
      endTime: '18:00',
      status: 'Scheduled',
      location: 'Pacific Tech Registrar Portal',
      notes: 'Hard cutoff for grade verification and digital credential issuance. 14 learners in FIN-2026-B pending capstone review.',
      scenarioTag: 'cert-deadline',
    },
    // Scenario 2: Attendance intervention meeting for FIN-2026-B
    {
      id: 'evt-4',
      title: 'Cohort FIN-2026-B Attendance Recovery Workshop',
      type: 'University Meeting',
      programId: 'prog-3',
      cohortId: 'coh-6',
      facultyId: 'fac-12',
      date: d(1),
      startTime: '11:00',
      endTime: '12:00',
      status: 'Scheduled',
      location: 'Teams Executive Bridge',
      notes: 'Joint intervention review between Program Ops and Pacific Tech faculty to remediate 63.5% attendance.',
      scenarioTag: 'poor-attendance',
    },
    // Intentional scheduling conflict pair (evt-5 & evt-6 overlap for Dr. Elena Rostova fac-12!)
    {
      id: 'evt-5',
      title: 'Payment Rails & Open Banking Architecture',
      type: 'Lecture',
      programId: 'prog-3',
      cohortId: 'coh-5',
      facultyId: 'fac-12',
      date: d(2),
      startTime: '15:00',
      endTime: '17:00',
      status: 'Scheduled',
      location: 'Virtual Auditorium 3',
      notes: 'Core module lecture on ISO 20022 and instant settlement rails.',
    },
    {
      id: 'evt-6',
      title: 'FinTech Capstone Architecture Clinic (Conflict)',
      type: 'Faculty Session',
      programId: 'prog-3',
      cohortId: 'coh-6',
      facultyId: 'fac-12',
      date: d(2),
      startTime: '16:00',
      endTime: '17:30',
      status: 'Scheduled',
      location: 'Zoom Lab Room 4',
      notes: 'Overlaps with Payment Rails lecture for Dr. Elena Rostova — reschedule to clear conflict.',
    },
    {
      id: 'evt-7',
      title: 'Northbridge Joint Academic Governance Board',
      type: 'University Meeting',
      programId: 'prog-1',
      facultyId: 'fac-2',
      date: d(3),
      startTime: '09:30',
      endTime: '11:00',
      status: 'Scheduled',
      location: 'Executive Zoom Room',
      notes: 'Agenda: Mid-Term exam delay remediation and Q1 cohort readiness.',
    },
    {
      id: 'evt-8',
      title: 'Kubernetes Multi-Region Failover Lab',
      type: 'Lecture',
      programId: 'prog-2',
      cohortId: 'coh-3',
      facultyId: 'fac-4',
      date: d(0),
      startTime: '10:00',
      endTime: '12:00',
      status: 'Scheduled',
      location: 'Cloud Sandbox Lab 1',
      notes: 'Hands-on active-active cluster resilience workshop.',
    },
    {
      id: 'evt-9',
      title: 'SOC Incident Triage & SIEM Playbook Assignment Due',
      type: 'Assignment',
      programId: 'prog-4',
      cohortId: 'coh-7',
      facultyId: 'fac-14',
      date: d(0),
      startTime: '18:00',
      endTime: '19:00',
      status: 'Scheduled',
      location: 'UniFlow LMS Submission',
      notes: 'Module 4 graded lab deliverable.',
    },
    {
      id: 'evt-10',
      title: 'Product Discovery & Pricing Experiment Review',
      type: 'Faculty Session',
      programId: 'prog-5',
      cohortId: 'coh-9',
      facultyId: 'fac-22',
      date: d(1),
      startTime: '14:00',
      endTime: '15:30',
      status: 'Scheduled',
      location: 'Sterling Virtual Seminar',
      notes: 'Live case teardown with Sterling faculty.',
    },
  ]

  const extraEventTemplates: Array<{
    title: string
    type: AcademicEventType
    programId: string
    cohortId?: string
    facultyId?: string
    dayOffset: number
    startTime: string
    endTime: string
    status: AcademicEvent['status']
    location: string
  }> = [
    { title: 'Transformer Fine-Tuning & LoRA Lab', type: 'Lecture', programId: 'prog-1', cohortId: 'coh-1', facultyId: 'fac-2', dayOffset: -12, startTime: '10:00', endTime: '12:00', status: 'Completed', location: 'Virtual Studio A' },
    { title: 'MLOps Pipeline Evaluation Deliverable', type: 'Assignment', programId: 'prog-1', cohortId: 'coh-1', facultyId: 'fac-3', dayOffset: -8, startTime: '17:00', endTime: '18:00', status: 'Completed', location: 'LMS Portal' },
    { title: 'AI Governance & Model Bias Seminar', type: 'Faculty Session', programId: 'prog-1', cohortId: 'coh-2', facultyId: 'fac-8', dayOffset: 5, startTime: '13:00', endTime: '14:30', status: 'Scheduled', location: 'Zoom Room 2' },
    { title: 'Capstone Proposal Defense — AIML-B', type: 'Examination', programId: 'prog-1', cohortId: 'coh-2', facultyId: 'fac-3', dayOffset: 11, startTime: '10:00', endTime: '12:00', status: 'Scheduled', location: 'Northbridge Assessment Hub' },
    { title: 'Distributed Consensus (Raft & Paxos)', type: 'Lecture', programId: 'prog-2', cohortId: 'coh-3', facultyId: 'fac-9', dayOffset: -9, startTime: '11:00', endTime: '13:00', status: 'Completed', location: 'Virtual Studio B' },
    { title: 'Service Mesh & Zero-Downtime Deployment', type: 'Lecture', programId: 'prog-2', cohortId: 'coh-4', facultyId: 'fac-5', dayOffset: -4, startTime: '14:00', endTime: '16:00', status: 'Completed', location: 'Cloud Lab 2' },
    { title: 'Observability & OpenTelemetry Assignment', type: 'Assignment', programId: 'prog-2', cohortId: 'coh-4', facultyId: 'fac-6', dayOffset: 3, startTime: '18:00', endTime: '19:00', status: 'Scheduled', location: 'LMS Portal' },
    { title: 'Cloud Systems Midterm Practical Exam', type: 'Examination', programId: 'prog-2', cohortId: 'coh-3', facultyId: 'fac-4', dayOffset: 8, startTime: '09:00', endTime: '11:30', status: 'Scheduled', location: 'Proctored Sandbox' },
    { title: 'Northbridge Cloud Curriculum Review', type: 'University Meeting', programId: 'prog-2', facultyId: 'fac-4', dayOffset: 14, startTime: '15:00', endTime: '16:00', status: 'Scheduled', location: 'Teams Bridge' },
    { title: 'Credit Scoring & PD/LGD Modeling', type: 'Lecture', programId: 'prog-3', cohortId: 'coh-5', facultyId: 'fac-11', dayOffset: -11, startTime: '10:00', endTime: '12:00', status: 'Completed', location: 'Virtual Auditorium 1' },
    { title: 'Basel IV Stress Testing Assignment', type: 'Assignment', programId: 'prog-3', cohortId: 'coh-6', facultyId: 'fac-13', dayOffset: -5, startTime: '17:00', endTime: '18:00', status: 'Delayed', location: 'LMS Portal' },
    { title: 'FinTech Capstone Oral Jury — Cohort A', type: 'Examination', programId: 'prog-3', cohortId: 'coh-5', facultyId: 'fac-11', dayOffset: 5, startTime: '10:00', endTime: '13:00', status: 'Scheduled', location: 'Pacific Tech Jury Room' },
    { title: 'FinTech Capstone Oral Jury — Cohort B', type: 'Examination', programId: 'prog-3', cohortId: 'coh-6', facultyId: 'fac-13', dayOffset: 6, startTime: '14:00', endTime: '17:00', status: 'Scheduled', location: 'Pacific Tech Jury Room' },
    { title: 'Pacific Tech Partnership Renewal Sync', type: 'University Meeting', programId: 'prog-3', facultyId: 'fac-11', dayOffset: 7, startTime: '11:00', endTime: '12:00', status: 'Scheduled', location: 'Executive Zoom' },
    { title: 'FinTech Cohort A Certification Sign-off', type: 'Certification Deadline', programId: 'prog-3', cohortId: 'coh-5', facultyId: 'fac-11', dayOffset: 9, startTime: '15:00', endTime: '16:00', status: 'Scheduled', location: 'Registrar Portal' },
    { title: 'Zero-Trust IAM & Cloud Posture Lab', type: 'Lecture', programId: 'prog-4', cohortId: 'coh-7', facultyId: 'fac-14', dayOffset: -7, startTime: '09:30', endTime: '11:30', status: 'Completed', location: 'Cyber Range 1' },
    { title: 'Threat Hunting with MITRE ATT&CK', type: 'Lecture', programId: 'prog-4', cohortId: 'coh-8', facultyId: 'fac-15', dayOffset: -3, startTime: '13:00', endTime: '15:00', status: 'Completed', location: 'Cyber Range 2' },
    { title: 'Red-Team Simulation Walkthrough', type: 'Faculty Session', programId: 'prog-4', cohortId: 'coh-7', facultyId: 'fac-19', dayOffset: 4, startTime: '15:00', endTime: '16:30', status: 'Scheduled', location: 'Cyber Range Live' },
    { title: 'Incident Forensics Graded Report', type: 'Assignment', programId: 'prog-4', cohortId: 'coh-8', facultyId: 'fac-19', dayOffset: 10, startTime: '18:00', endTime: '19:00', status: 'Scheduled', location: 'LMS Portal' },
    { title: 'Cybersecurity Mid-Program Practical', type: 'Examination', programId: 'prog-4', cohortId: 'coh-7', facultyId: 'fac-14', dayOffset: 15, startTime: '10:00', endTime: '12:30', status: 'Scheduled', location: 'Proctored Range' },
    { title: 'B2B SaaS Growth & Cohort Retention', type: 'Lecture', programId: 'prog-5', cohortId: 'coh-9', facultyId: 'fac-24', dayOffset: -10, startTime: '14:00', endTime: '16:00', status: 'Completed', location: 'Sterling Live Room' },
    { title: 'PRD & Roadmap Prioritization Case', type: 'Assignment', programId: 'prog-5', cohortId: 'coh-10', facultyId: 'fac-23', dayOffset: -1, startTime: '17:00', endTime: '18:00', status: 'Completed', location: 'LMS Portal' },
    { title: 'Executive Stakeholder Alignment Workshop', type: 'Faculty Session', programId: 'prog-5', cohortId: 'coh-10', facultyId: 'fac-28', dayOffset: 3, startTime: '12:00', endTime: '13:30', status: 'Scheduled', location: 'Zoom Seminar C' },
    { title: 'Sterling Faculty Calibration Meeting', type: 'University Meeting', programId: 'prog-5', facultyId: 'fac-21', dayOffset: 6, startTime: '09:00', endTime: '10:00', status: 'Scheduled', location: 'Teams Executive' },
    { title: 'Product Strategy Simulation Exam', type: 'Examination', programId: 'prog-5', cohortId: 'coh-9', facultyId: 'fac-22', dayOffset: 13, startTime: '11:00', endTime: '13:00', status: 'Scheduled', location: 'Assessment Portal' },
    { title: 'FHIR Interoperability & EHR Pipelines', type: 'Lecture', programId: 'prog-6', cohortId: 'coh-11', facultyId: 'fac-27', dayOffset: -6, startTime: '11:00', endTime: '13:00', status: 'Completed', location: 'Health Data Studio' },
    { title: 'Hospital Capacity Simulation Lab', type: 'Lecture', programId: 'prog-6', cohortId: 'coh-12', facultyId: 'fac-26', dayOffset: 0, startTime: '14:00', endTime: '16:00', status: 'Scheduled', location: 'Health Data Studio' },
    { title: 'Clinical Survival Modeling Assignment', type: 'Assignment', programId: 'prog-6', cohortId: 'coh-11', facultyId: 'fac-25', dayOffset: 4, startTime: '18:00', endTime: '19:00', status: 'Scheduled', location: 'LMS Portal' },
    { title: 'Biostatistics Office Hours', type: 'Faculty Session', programId: 'prog-6', cohortId: 'coh-12', facultyId: 'fac-25', dayOffset: 7, startTime: '15:00', endTime: '16:30', status: 'Scheduled', location: 'Zoom Room 5' },
    { title: 'Healthcare Outcomes Mid-Term Exam', type: 'Examination', programId: 'prog-6', cohortId: 'coh-11', facultyId: 'fac-25', dayOffset: 16, startTime: '10:00', endTime: '12:00', status: 'Scheduled', location: 'Proctored Portal' },
    { title: 'Neural Architecture & Evaluation Clinic', type: 'Lecture', programId: 'prog-1', cohortId: 'coh-1', facultyId: 'fac-2', dayOffset: 12, startTime: '10:00', endTime: '12:00', status: 'Scheduled', location: 'Virtual Studio A' },
    { title: 'Applied Statistics Makeup Workshop', type: 'Faculty Session', programId: 'prog-1', cohortId: 'coh-2', facultyId: 'fac-1', dayOffset: 6, startTime: '10:00', endTime: '12:00', status: 'Scheduled', location: 'Zoom Room B' },
    { title: 'Distributed Tracing Deep Dive', type: 'Lecture', programId: 'prog-2', cohortId: 'coh-3', facultyId: 'fac-6', dayOffset: 10, startTime: '13:00', endTime: '15:00', status: 'Scheduled', location: 'Cloud Lab 1' },
    { title: 'Cloud Cost & FinOps Architecture', type: 'Faculty Session', programId: 'prog-2', cohortId: 'coh-4', facultyId: 'fac-4', dayOffset: 17, startTime: '11:00', endTime: '12:30', status: 'Scheduled', location: 'Virtual Studio B' },
    { title: 'RegTech Compliance Audit Review', type: 'Faculty Session', programId: 'prog-3', cohortId: 'coh-5', facultyId: 'fac-17', dayOffset: 3, startTime: '16:00', endTime: '17:30', status: 'Scheduled', location: 'Zoom Room 3' },
    { title: 'Cryptographic Key Management Lab', type: 'Lecture', programId: 'prog-4', cohortId: 'coh-8', facultyId: 'fac-16', dayOffset: 8, startTime: '14:00', endTime: '16:00', status: 'Scheduled', location: 'Cyber Range 2' },
    { title: 'AI Product Monetization Workshop', type: 'Lecture', programId: 'prog-5', cohortId: 'coh-9', facultyId: 'fac-29', dayOffset: 14, startTime: '10:00', endTime: '12:00', status: 'Scheduled', location: 'Sterling Live Room' },
    { title: 'DPM Cohort B Case Submission', type: 'Assignment', programId: 'prog-5', cohortId: 'coh-10', facultyId: 'fac-23', dayOffset: 18, startTime: '18:00', endTime: '19:00', status: 'Scheduled', location: 'LMS Portal' },
    { title: 'Real-World Evidence Seminar', type: 'Lecture', programId: 'prog-6', cohortId: 'coh-11', facultyId: 'fac-25', dayOffset: 19, startTime: '13:00', endTime: '15:00', status: 'Scheduled', location: 'Health Data Studio' },
    { title: 'AIML Certification Audit Milestone', type: 'Certification Deadline', programId: 'prog-1', cohortId: 'coh-1', facultyId: 'fac-2', dayOffset: 24, startTime: '17:00', endTime: '18:00', status: 'Scheduled', location: 'Northbridge Registrar' },
  ]

  const events: AcademicEvent[] = [
    ...featuredEvents,
    ...extraEventTemplates.map((tpl, i) => ({
      id: `evt-${i + 11}`,
      title: tpl.title,
      type: tpl.type,
      programId: tpl.programId,
      cohortId: tpl.cohortId,
      facultyId: tpl.facultyId,
      date: d(tpl.dayOffset),
      startTime: tpl.startTime,
      endTime: tpl.endTime,
      status: tpl.status,
      location: tpl.location,
      notes: `${tpl.type} scheduled under ${programs.find((p) => p.id === tpl.programId)?.code ?? 'UniFlow'}.`,
    })),
  ]

  // 7. EXACTLY 25 OPERATIONAL ISSUES (including all 4 core scenarios with resolution histories)
  const featuredIssues: RiskIssue[] = [
    {
      id: 'iss-1',
      code: 'ISS-001',
      title: 'Northbridge University delayed Mid-Term Applied AI Examination by 10 days',
      description: 'External examination committee at Northbridge University requested revised proctoring rubrics, pushing the scheduled Mid-Term Capstone Exam back by 10 days and compressing subsequent capstone sprint timelines.',
      category: 'Examination Delay',
      priority: 'Critical',
      status: 'In Progress',
      escalationStatus: 'Escalated to Dean',
      owner: 'Sarah Chen',
      programId: 'prog-1',
      cohortId: 'coh-1',
      resolutionDeadline: d(3),
      createdAt: iso(-5, 3),
      scenarioTag: 'exam-delay',
      resolutionHistory: [
        { id: 'rh-1a', timestamp: iso(-5, 3), actor: 'Sarah Chen', action: 'Logged Issue', note: 'Received formal notice from Northbridge Exam Office regarding rubric audit hold.' },
        { id: 'rh-1b', timestamp: iso(-3, 2), actor: 'Dr. Eleanor Vance', action: 'Escalated to Dean', note: 'Expedited review requested with Academic Senate chair to lock revised exam slot.' },
        { id: 'rh-1c', timestamp: iso(-1, 1), actor: 'Sarah Chen', action: 'Status Updated', note: 'Draft communication prepared for 92 affected learners pending final senate sign-off.' },
      ],
    },
    {
      id: 'iss-2',
      code: 'ISS-002',
      title: 'Cohort FIN-2026-B attendance dropped to 63.5% across recent modules',
      description: 'Evening cohort learners in FinTech & Risk Analytics experienced sharp attendance decline over 3 consecutive weeks due to quarter-end banking workloads, putting certification eligibility at risk.',
      category: 'Attendance Drop',
      priority: 'Critical',
      status: 'Open',
      escalationStatus: 'Executive Escalation',
      owner: 'Priya Nair',
      programId: 'prog-3',
      cohortId: 'coh-6',
      resolutionDeadline: d(2),
      createdAt: iso(-6, 4),
      scenarioTag: 'poor-attendance',
      resolutionHistory: [
        { id: 'rh-2a', timestamp: iso(-6, 4), actor: 'Priya Nair', action: 'Logged Issue', note: 'Automated attendance monitor flagged FIN-2026-B below 70% threshold.' },
        { id: 'rh-2b', timestamp: iso(-4, 2), actor: 'Priya Nair', action: 'Executive Escalation', note: 'Scheduled recovery workshop and async makeup credit policy proposal with Pacific Tech.' },
      ],
    },
    {
      id: 'iss-3',
      code: 'ISS-003',
      title: 'Dr. Marcus Vance missed scheduled Applied Statistics live faculty session',
      description: 'Lead instructor for AIML-2026-B missed the scheduled 2-hour live Bayesian Labs session without 24-hour escalation notice. 44 learners waited 25 minutes before session cancellation.',
      category: 'Faculty Absence',
      priority: 'High',
      status: 'In Progress',
      escalationStatus: 'Watchlist',
      owner: 'Sarah Chen',
      programId: 'prog-1',
      cohortId: 'coh-2',
      resolutionDeadline: d(4),
      createdAt: iso(-2, 2),
      scenarioTag: 'missed-faculty',
      resolutionHistory: [
        { id: 'rh-3a', timestamp: iso(-2, 2), actor: 'Academic Ops Desk', action: 'Logged Issue', note: 'Session marked Missed in Academic Calendar; apology and recorded prep pack sent to AIML-2026-B.' },
        { id: 'rh-3b', timestamp: iso(-1, 4), actor: 'Sarah Chen', action: 'Mitigation Started', note: 'Tentative makeup workshop slotted on calendar; backup TA assigned for weekend office hours.' },
      ],
    },
    {
      id: 'iss-4',
      code: 'ISS-004',
      title: 'FinTech & Risk certification deadline in 9 days with 14 pending capstones',
      description: 'Pacific Tech Registrar requires finalized gradebooks 48 hours prior to the certification cutoff. 14 learners across FIN-2026-B still require capstone oral jury evaluation and attendance waivers.',
      category: 'Certification Risk',
      priority: 'Critical',
      status: 'Open',
      escalationStatus: 'Escalated to Dean',
      owner: 'Priya Nair',
      programId: 'prog-3',
      cohortId: 'coh-6',
      resolutionDeadline: d(5),
      createdAt: iso(-4, 5),
      scenarioTag: 'cert-deadline',
      resolutionHistory: [
        { id: 'rh-4a', timestamp: iso(-4, 5), actor: 'Priya Nair', action: 'Logged Issue', note: 'Pre-certification audit surfaced 14 pending capstone clearances in FIN-2026-B.' },
        { id: 'rh-4b', timestamp: iso(-2, 1), actor: 'Prof. Rajesh Kulkarni', action: 'Escalated to Dean', note: 'Added 2 extra jury panels to accelerate final evaluations ahead of deadline.' },
      ],
    },
  ]

  const extraIssueSpecs: Array<{
    title: string
    category: RiskIssue['category']
    priority: RiskIssue['priority']
    status: RiskIssue['status']
    escalationStatus: RiskIssue['escalationStatus']
    owner: string
    programId: string
    cohortId?: string
    deadlineOffset: number
    createdOffset: number
  }> = [
    { title: 'Dr. Elena Rostova double-booked across FIN-2026-A and FIN-2026-B sessions', category: 'Faculty Absence', priority: 'High', status: 'Open', escalationStatus: 'Watchlist', owner: 'Priya Nair', programId: 'prog-3', cohortId: 'coh-6', deadlineOffset: 1, createdOffset: -2 },
    { title: 'Assignment submission lag in DPM-2026-B Americas cohort (72%)', category: 'Curriculum', priority: 'High', status: 'In Progress', escalationStatus: 'Watchlist', owner: 'Sarah Chen', programId: 'prog-5', cohortId: 'coh-10', deadlineOffset: 6, createdOffset: -5 },
    { title: 'Pacific Tech annual partnership renewal addendum awaiting legal redlines', category: 'University Escalation', priority: 'High', status: 'In Progress', escalationStatus: 'Watchlist', owner: 'Jonathan Brooks', programId: 'prog-3', deadlineOffset: 14, createdOffset: -12 },
    { title: 'GPU sandbox quota throttling during AIML-2026-B evening labs', category: 'LMS / Tech', priority: 'Medium', status: 'Mitigated', escalationStatus: 'None', owner: 'David Miller', programId: 'prog-1', cohortId: 'coh-2', deadlineOffset: 5, createdOffset: -8 },
    { title: 'Delayed grading turnaround on Basel IV Stress Testing lab', category: 'Curriculum', priority: 'Medium', status: 'Open', escalationStatus: 'None', owner: 'Priya Nair', programId: 'prog-3', cohortId: 'coh-6', deadlineOffset: 4, createdOffset: -3 },
    { title: 'LMS SSO token expiry affecting Sterling UK enterprise learners', category: 'LMS / Tech', priority: 'Medium', status: 'In Progress', escalationStatus: 'None', owner: 'Sarah Chen', programId: 'prog-5', cohortId: 'coh-9', deadlineOffset: 3, createdOffset: -4 },
    { title: 'Backup faculty coverage needed while Dr. Benjamin Adler is on leave', category: 'Faculty Absence', priority: 'Medium', status: 'Mitigated', escalationStatus: 'None', owner: 'Priya Nair', programId: 'prog-6', cohortId: 'coh-12', deadlineOffset: 10, createdOffset: -9 },
    { title: 'Cyber Range VPN latency reported by 6 APAC learners in CYB-2026-B', category: 'LMS / Tech', priority: 'Medium', status: 'Open', escalationStatus: 'None', owner: 'David Miller', programId: 'prog-4', cohortId: 'coh-8', deadlineOffset: 5, createdOffset: -3 },
    { title: 'Northbridge digital badge metadata mismatch on M.Sc. credential preview', category: 'Certification Risk', priority: 'Low', status: 'In Progress', escalationStatus: 'None', owner: 'David Miller', programId: 'prog-2', cohortId: 'coh-3', deadlineOffset: 18, createdOffset: -7 },
    { title: 'Late onboarding of 3 corporate-sponsored learners in DPM-2026-B', category: 'Attendance Drop', priority: 'Low', status: 'Open', escalationStatus: 'None', owner: 'Sarah Chen', programId: 'prog-5', cohortId: 'coh-10', deadlineOffset: 7, createdOffset: -5 },
    { title: 'Healthcare dataset de-identification sign-off needed for Module 6', category: 'University Escalation', priority: 'Medium', status: 'Mitigated', escalationStatus: 'None', owner: 'Priya Nair', programId: 'prog-6', cohortId: 'coh-11', deadlineOffset: 9, createdOffset: -11 },
    { title: 'Kubernetes cluster provisioning timeout in CLD-2026-B lab environment', category: 'LMS / Tech', priority: 'High', status: 'Resolved', escalationStatus: 'None', owner: 'David Miller', programId: 'prog-2', cohortId: 'coh-4', deadlineOffset: -3, createdOffset: -14 },
    { title: 'Guest speaker contract delay for Sterling Product Strategy series', category: 'University Escalation', priority: 'Medium', status: 'Resolved', escalationStatus: 'None', owner: 'Sarah Chen', programId: 'prog-5', cohortId: 'coh-9', deadlineOffset: -6, createdOffset: -18 },
    { title: 'SIEM lab license pool reached 95% capacity during CYB-2026-A sprint', category: 'LMS / Tech', priority: 'High', status: 'Resolved', escalationStatus: 'None', owner: 'David Miller', programId: 'prog-4', cohortId: 'coh-7', deadlineOffset: -5, createdOffset: -16 },
    { title: 'FHIR sandbox API rate limit triggered during weekend lab', category: 'LMS / Tech', priority: 'Medium', status: 'Resolved', escalationStatus: 'None', owner: 'Priya Nair', programId: 'prog-6', cohortId: 'coh-11', deadlineOffset: -8, createdOffset: -19 },
    { title: 'Exam proctoring browser compatibility issue on macOS Ventura', category: 'Examination Delay', priority: 'Medium', status: 'Resolved', escalationStatus: 'None', owner: 'Sarah Chen', programId: 'prog-1', cohortId: 'coh-1', deadlineOffset: -10, createdOffset: -22 },
    { title: 'Initial cohort welcome kit dispatch delayed for 4 international learners', category: 'Curriculum', priority: 'Low', status: 'Resolved', escalationStatus: 'None', owner: 'Jonathan Brooks', programId: 'prog-2', cohortId: 'coh-3', deadlineOffset: -12, createdOffset: -25 },
    { title: 'Attendance sync webhook lag between Zoom and UniFlow LMS', category: 'LMS / Tech', priority: 'High', status: 'Resolved', escalationStatus: 'None', owner: 'David Miller', programId: 'prog-4', cohortId: 'coh-7', deadlineOffset: -4, createdOffset: -15 },
    { title: 'Syllabus citation update requested by Sterling Quality Assurance board', category: 'Curriculum', priority: 'Low', status: 'Resolved', escalationStatus: 'None', owner: 'Priya Nair', programId: 'prog-6', cohortId: 'coh-12', deadlineOffset: -7, createdOffset: -20 },
    { title: 'Capstone mentor pairing imbalance in CLD-2026-A', category: 'Faculty Absence', priority: 'Low', status: 'Resolved', escalationStatus: 'None', owner: 'David Miller', programId: 'prog-2', cohortId: 'coh-3', deadlineOffset: -9, createdOffset: -21 },
    { title: 'Learner billing invoice sync discrepancy for corporate cohort seats', category: 'University Escalation', priority: 'Medium', status: 'Resolved', escalationStatus: 'None', owner: 'Jonathan Brooks', programId: 'prog-5', cohortId: 'coh-9', deadlineOffset: -11, createdOffset: -24 },
  ]

  const issues: RiskIssue[] = [
    ...featuredIssues,
    ...extraIssueSpecs.map((sp, i) => {
      const code = `ISS-${String(i + 5).padStart(3, '0')}`
      const history = [
        {
          id: `rh-${i + 5}-1`,
          timestamp: iso(sp.createdOffset, 3),
          actor: sp.owner,
          action: 'Logged Issue',
          note: `Operational issue raised under ${sp.category} and assigned to ${sp.owner}.`,
        },
      ]
      if (sp.status === 'Resolved') {
        history.push({
          id: `rh-${i + 5}-2`,
          timestamp: iso(sp.deadlineOffset - 1, 1),
          actor: sp.owner,
          action: 'Resolved',
          note: 'Root cause remediated, verified with cohort coordinator, and closed within SLA.',
        })
      } else if (sp.status === 'In Progress' || sp.status === 'Mitigated') {
        history.push({
          id: `rh-${i + 5}-2`,
          timestamp: iso(sp.createdOffset + 2, 2),
          actor: sp.owner,
          action: sp.status === 'Mitigated' ? 'Mitigation Applied' : 'Investigation Active',
          note: 'Action plan active with faculty and delivery leads; tracking daily progress.',
        })
      }
      return {
        id: `iss-${i + 5}`,
        code,
        title: sp.title,
        description: `${sp.title}. Tracked by UniFlow Program Delivery Operations for timely mitigation before downstream academic milestones are affected.`,
        category: sp.category,
        priority: sp.priority,
        status: sp.status,
        escalationStatus: sp.escalationStatus,
        owner: sp.owner,
        programId: sp.programId,
        cohortId: sp.cohortId,
        resolutionDeadline: d(sp.deadlineOffset),
        createdAt: iso(sp.createdOffset, 3),
        resolutionHistory: history,
      }
    }),
  ]

  // 8. OPERATIONAL TASKS (18 realistic tasks tied to programs & scenarios)
  const tasks: TaskItem[] = [
    {
      id: 'tsk-1',
      title: 'Confirm revised Northbridge Mid-Term Exam date with Registrar',
      description: 'Lock final proctored window and publish updated timetable to AIML-2026-A and AIML-2026-B.',
      programId: 'prog-1',
      cohortId: 'coh-1',
      assignee: 'Sarah Chen',
      category: 'University Liaison',
      priority: 'Urgent',
      status: 'In Progress',
      dueDate: d(1),
      createdAt: iso(-4, 2),
    },
    {
      id: 'tsk-2',
      title: 'Send 1:1 attendance recovery outreach to 18 low-attendance FIN-2026-B learners',
      description: 'Share recorded session checklist and async credit catch-up form before certification review.',
      programId: 'prog-3',
      cohortId: 'coh-6',
      assignee: 'Priya Nair',
      category: 'Learner Support',
      priority: 'Urgent',
      status: 'In Progress',
      dueDate: d(1),
      createdAt: iso(-3, 4),
    },
    {
      id: 'tsk-3',
      title: 'Confirm makeup Bayesian Labs slot with Dr. Marcus Vance',
      description: 'Verify Zoom room availability and send calendar update to all 44 AIML-2026-B learners.',
      programId: 'prog-1',
      cohortId: 'coh-2',
      assignee: 'Sarah Chen',
      category: 'Faculty Coordination',
      priority: 'High',
      status: 'To Do',
      dueDate: d(2),
      createdAt: iso(-2, 1),
    },
    {
      id: 'tsk-4',
      title: 'Complete pre-certification capstone audit for FinTech Cohort A & B',
      description: 'Validate grading completeness for all 88 FinTech learners ahead of Pacific Tech cutoff.',
      programId: 'prog-3',
      cohortId: 'coh-6',
      assignee: 'Priya Nair',
      category: 'Certification',
      priority: 'Urgent',
      status: 'In Progress',
      dueDate: d(4),
      createdAt: iso(-3, 2),
    },
    {
      id: 'tsk-5',
      title: 'Resolve Dr. Elena Rostova schedule conflict on Payment Rails vs Clinic',
      description: 'Move FinTech Capstone Architecture Clinic by 90 minutes to eliminate double booking.',
      programId: 'prog-3',
      cohortId: 'coh-6',
      assignee: 'Priya Nair',
      category: 'Academic Ops',
      priority: 'High',
      status: 'To Do',
      dueDate: d(1),
      createdAt: iso(-1, 3),
    },
    {
      id: 'tsk-6',
      title: 'Prepare Pacific Tech annual partnership renewal deck & KPI pack',
      description: 'Export university-wise MIS report covering 2026 enrollment, attendance, and certification rate.',
      programId: 'prog-3',
      assignee: 'Jonathan Brooks',
      category: 'University Liaison',
      priority: 'High',
      status: 'In Progress',
      dueDate: d(6),
      createdAt: iso(-7, 2),
    },
    {
      id: 'tsk-7',
      title: 'Audit DPM-2026-B pending PRD case submissions',
      description: 'Coordinate office hours with Dr. Anika Lindstrom to lift assignment completion above 80%.',
      programId: 'prog-5',
      cohortId: 'coh-10',
      assignee: 'Sarah Chen',
      category: 'Learner Support',
      priority: 'High',
      status: 'To Do',
      dueDate: d(4),
      createdAt: iso(-3, 1),
    },
    {
      id: 'tsk-8',
      title: 'Provision additional Cloud Sandbox quotas for CLD-2026-A midterm',
      description: 'Ensure 40 dedicated multi-region sandbox accounts are verified 48h prior to exam.',
      programId: 'prog-2',
      cohortId: 'coh-3',
      assignee: 'David Miller',
      category: 'Academic Ops',
      priority: 'Medium',
      status: 'To Do',
      dueDate: d(5),
      createdAt: iso(-4, 1),
    },
    {
      id: 'tsk-9',
      title: 'Validate APAC VPN relay fix for CYB-2026-B Cyber Range labs',
      description: 'Confirm latency below 80ms with affected learners prior to Red-Team walkthrough.',
      programId: 'prog-4',
      cohortId: 'coh-8',
      assignee: 'David Miller',
      category: 'Academic Ops',
      priority: 'Medium',
      status: 'Blocked',
      dueDate: d(3),
      createdAt: iso(-3, 2),
    },
    {
      id: 'tsk-10',
      title: 'Collect Sterling faculty calibration feedback ahead of Q1 term',
      description: 'Consolidate rubric alignment notes from Dean Clara Thornton and module chairs.',
      programId: 'prog-5',
      cohortId: 'coh-9',
      assignee: 'Sarah Chen',
      category: 'Faculty Coordination',
      priority: 'Medium',
      status: 'To Do',
      dueDate: d(6),
      createdAt: iso(-5, 1),
    },
    {
      id: 'tsk-11',
      title: 'Publish Module 6 de-identified clinical dataset to HDA-2026-A',
      description: 'Upload approved CSV/FHIR bundles and verify access permissions for 42 learners.',
      programId: 'prog-6',
      cohortId: 'coh-11',
      assignee: 'Priya Nair',
      category: 'Academic Ops',
      priority: 'Medium',
      status: 'In Progress',
      dueDate: d(5),
      createdAt: iso(-6, 3),
    },
    {
      id: 'tsk-12',
      title: 'Assign substitute lecturer for Dr. Benjamin Adler Epidemiology module',
      description: 'Confirm Dr. Harishankar Iyer coverage for HDA-2026-B remaining workshops.',
      programId: 'prog-6',
      cohortId: 'coh-12',
      assignee: 'Priya Nair',
      category: 'Faculty Coordination',
      priority: 'Medium',
      status: 'Completed',
      dueDate: d(-1),
      createdAt: iso(-9, 2),
    },
    {
      id: 'tsk-13',
      title: 'Verify Northbridge digital diploma template XML fields',
      description: 'Test credential issuance payload with Northbridge registrar sandbox.',
      programId: 'prog-2',
      cohortId: 'coh-3',
      assignee: 'David Miller',
      category: 'Certification',
      priority: 'Low',
      status: 'To Do',
      dueDate: d(12),
      createdAt: iso(-6, 1),
    },
    {
      id: 'tsk-14',
      title: 'Export Weekly Executive Delivery MIS pack for leadership review',
      description: 'Compile program health scorecard, cohort attendance, and open escalations.',
      assignee: 'Jonathan Brooks',
      category: 'Academic Ops',
      priority: 'Medium',
      status: 'Completed',
      dueDate: d(-2),
      createdAt: iso(-6, 2),
    },
    {
      id: 'tsk-15',
      title: 'Complete Zoom-to-LMS attendance webhook patch verification',
      description: 'Verified real-time sync across all 12 active cohorts.',
      programId: 'prog-4',
      cohortId: 'coh-7',
      assignee: 'David Miller',
      category: 'Academic Ops',
      priority: 'High',
      status: 'Completed',
      dueDate: d(-4),
      createdAt: iso(-12, 2),
    },
    {
      id: 'tsk-16',
      title: 'Schedule FinTech oral capstone jury panels with Pacific Tech faculty',
      description: 'Confirmed 4 faculty panelists across Cohort A and Cohort B oral defense days.',
      programId: 'prog-3',
      cohortId: 'coh-5',
      assignee: 'Priya Nair',
      category: 'Certification',
      priority: 'High',
      status: 'Completed',
      dueDate: d(-2),
      createdAt: iso(-8, 1),
    },
    {
      id: 'tsk-17',
      title: 'Onboard 3 corporate-sponsored learners into DPM-2026-B LMS group',
      description: 'Grant access to recorded orientation and pair with peer study group.',
      programId: 'prog-5',
      cohortId: 'coh-10',
      assignee: 'Sarah Chen',
      category: 'Learner Support',
      priority: 'Low',
      status: 'Completed',
      dueDate: d(-3),
      createdAt: iso(-7, 2),
    },
    {
      id: 'tsk-18',
      title: 'Review Q4 faculty satisfaction survey results across all 30 instructors',
      description: 'Summarize top curriculum recommendations for upcoming governance reviews.',
      assignee: 'Jonathan Brooks',
      category: 'Faculty Coordination',
      priority: 'Low',
      status: 'To Do',
      dueDate: d(10),
      createdAt: iso(-4, 2),
    },
  ]

  // 9. RECENT ACTIVITY LOGS
  const activities: ActivityLog[] = [
    {
      id: 'act-1',
      timestamp: iso(0, 1),
      actor: 'Priya Nair',
      action: 'Escalated Issue',
      entityType: 'Issue',
      entityName: 'ISS-004 · FinTech Certification Risk',
      details: 'Escalated 14 pending capstone clearances in FIN-2026-B ahead of 9-day deadline.',
    },
    {
      id: 'act-2',
      timestamp: iso(0, 2),
      actor: 'Sarah Chen',
      action: 'Updated Calendar',
      entityType: 'Calendar',
      entityName: 'Mid-Term Applied AI Examination',
      details: 'Marked Delayed (+10 days) per Northbridge Academic Senate rubric hold.',
    },
    {
      id: 'act-3',
      timestamp: iso(0, 4),
      actor: 'System Health Engine',
      action: 'Flagged Critical',
      entityType: 'Program',
      entityName: 'Executive Certificate in FinTech & Risk Analytics',
      details: 'Cohort FIN-2026-B attendance dropped to 63.5% with certification deadline in 9 days.',
    },
    {
      id: 'act-4',
      timestamp: iso(-1, 2),
      actor: 'Sarah Chen',
      action: 'Scheduled Makeup',
      entityType: 'Calendar',
      entityName: 'Applied Statistics Makeup Workshop',
      details: 'Slotted recovery lab for AIML-2026-B following Dr. Marcus Vance missed session.',
    },
    {
      id: 'act-5',
      timestamp: iso(-1, 5),
      actor: 'David Miller',
      action: 'Resolved Issue',
      entityType: 'Issue',
      entityName: 'ISS-016 · Kubernetes Sandbox Timeout',
      details: 'Cluster provisioning fix verified across CLD-2026-B lab nodes.',
    },
    {
      id: 'act-6',
      timestamp: iso(-2, 1),
      actor: 'Priya Nair',
      action: 'Updated Attendance',
      entityType: 'Cohort',
      entityName: 'FIN-2026-B',
      details: 'Imported Week 11 attendance sheet; 18 learners flagged for outreach.',
    },
    {
      id: 'act-7',
      timestamp: iso(-2, 4),
      actor: 'Jonathan Brooks',
      action: 'Generated Report',
      entityType: 'Report',
      entityName: 'Weekly Executive Delivery MIS',
      details: 'Exported portfolio health & university partnership renewal metrics.',
    },
    {
      id: 'act-8',
      timestamp: iso(-3, 3),
      actor: 'David Miller',
      action: 'Allocated Learners',
      entityType: 'Cohort',
      entityName: 'CYB-2026-B',
      details: 'Completed late corporate seat allocation (34 learners active).',
    },
  ]

  return {
    version: 1,
    seededAt: new Date().toISOString(),
    universities,
    programs,
    faculty,
    cohorts,
    learners,
    events,
    tasks,
    issues,
    activities,
    settings: DEFAULT_SETTINGS,
  }
}
