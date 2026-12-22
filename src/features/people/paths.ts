export const peoplePaths = {
  employees: '/recruiterDashboard/people/employees',
  employee: (staffId: string) =>
    `/recruiterDashboard/people/employees/${staffId}`,
  importStaff: '/recruiterDashboard/people/employees/import',
  hrSystem: '/recruiterDashboard/people/employees/hr-system',
  employeeDocument: (staffId: string, documentId: string) =>
    `/recruiterDashboard/people/employees/${staffId}/documents/${documentId}`,
  onboardingPlan: (staffId: string) =>
    `/recruiterDashboard/people/employees/${staffId}/onboarding`,
  onboardingReview: (staffId: string, day: number) =>
    `/recruiterDashboard/people/employees/${staffId}/onboarding/reviews/${day}`,
  endEmployment: (staffId: string) =>
    `/recruiterDashboard/people/employees/${staffId}/end`,
  onboarding: '/recruiterDashboard/people/onboarding',
  onboardingTemplates: '/recruiterDashboard/people/onboarding/templates',
  accessLog: '/recruiterDashboard/people/access-log',
  hrAdmins: '/recruiterDashboard/people/hr-admins',
  benefits: '/recruiterDashboard/people/benefits',
  commissionPlans: '/recruiterDashboard/people/commission-plans',
  newCommissionPlan: '/recruiterDashboard/people/commission-plans/new',
  commissionPlan: (planId: string) =>
    `/recruiterDashboard/people/commission-plans/${planId}`,
  headcountCost: '/recruiterDashboard/people/headcount-cost',
  payList: '/recruiterDashboard/people/pay',
  companyProfile: '/recruiterDashboard/people/company-profile',
  companyPriorities: '/recruiterDashboard/people/company-profile/priorities',
  orgChart: '/recruiterDashboard/people/org-chart',
  levels: '/recruiterDashboard/people/org-chart/levels',
  entities: '/recruiterDashboard/people/org-chart/entities',
  singleSignOn: '/recruiterDashboard/people/org-chart/sso',
  apiAccess: '/recruiterDashboard/people/org-chart/api-access',
  retention: '/recruiterDashboard/people/org-chart/retention',
  adviceSettings: '/recruiterDashboard/people/org-chart/advice',
  aiEfficiency: '/recruiterDashboard/people/org-chart/ai-efficiency',
  coachingList: '/recruiterDashboard/people/coaching',
  coaching: (staffId: string) =>
    `/recruiterDashboard/people/coaching/${staffId}`,
  roleDescriptions: '/recruiterDashboard/people/org-chart/roles',
  importOrganogram: '/recruiterDashboard/people/org-chart/import',
  roleAndLines: (staffId: string) =>
    `/recruiterDashboard/people/employees/${staffId}/role-and-reporting-line`,
  quarterlyReview: '/recruiterDashboard/people/quarterly-review',
  revenueComparison: '/recruiterDashboard/people/quarterly-review/revenue',
  capacityForecast: '/recruiterDashboard/people/quarterly-review/capacity',
  feedback360: '/recruiterDashboard/people/quarterly-review/feedback-360',
  scheduledReports:
    '/recruiterDashboard/people/quarterly-review/scheduled-reports',
  leadership: '/recruiterDashboard/people/leadership',
  leadershipDepartment: (departmentId: string) =>
    `/recruiterDashboard/people/leadership/${departmentId}`,
  goalCycles: '/recruiterDashboard/people/goal-cycles',
  connectedTools: '/recruiterDashboard/people/goal-cycles/connected-tools',
  newGoalCycle: '/recruiterDashboard/people/goal-cycles/new',
  editGoalCycle: (cycleId: string) =>
    `/recruiterDashboard/people/goal-cycles/${cycleId}/edit`,
  goalTree: (cycleId: string) =>
    `/recruiterDashboard/people/goal-cycles/${cycleId}/tree`,
  strategyMap: (cycleId: string) =>
    `/recruiterDashboard/people/goal-cycles/${cycleId}/strategy-map`,
  goalCycleReview: (cycleId: string) =>
    `/recruiterDashboard/people/goal-cycles/${cycleId}/review`,
  goalCycleCalibration: (cycleId: string) =>
    `/recruiterDashboard/people/goal-cycles/${cycleId}/calibration`,
  weeklyReports: '/recruiterDashboard/people/weekly-reports',
  weeklyReportsIn: (departmentId: string) =>
    `/recruiterDashboard/people/weekly-reports?departmentId=${departmentId}`,
  weeklyReport: (staffId: string, week: string) =>
    `/recruiterDashboard/people/weekly-reports/${staffId}?week=${week}`,
  reportSettings: '/recruiterDashboard/people/weekly-reports/settings',
  reportQuestions: '/recruiterDashboard/people/weekly-reports/questions',
  reminderChannels: '/recruiterDashboard/people/weekly-reports/channels',
  reminderTexts: '/recruiterDashboard/people/weekly-reports/reminder-text',
}

export const myWorkPath = '/talentDashboard/my-work'

export const myPlanPath = `${myWorkPath}/first-90-days`

export const myFormerWorkPath = `${myWorkPath}/former`

export const myPlanChangesPath = `${myPlanPath}/changes`

export const myWorkDocumentPath = (documentId: string) =>
  `${myWorkPath}/documents/${documentId}`

export const joinStaffPath = (token: string) => `/join-staff/${token}`
