export const peoplePaths = {
  employees: '/recruiterDashboard/people/employees',
  employee: (staffId: string) =>
    `/recruiterDashboard/people/employees/${staffId}`,
  importStaff: '/recruiterDashboard/people/employees/import',
  defaultChecklist: '/recruiterDashboard/people/employees/default-checklist',
  employeeDocument: (staffId: string, documentId: string) =>
    `/recruiterDashboard/people/employees/${staffId}/documents/${documentId}`,
  accessLog: '/recruiterDashboard/people/access-log',
  hrAdmins: '/recruiterDashboard/people/hr-admins',
  benefits: '/recruiterDashboard/people/benefits',
  commissionPlans: '/recruiterDashboard/people/commission-plans',
  newCommissionPlan: '/recruiterDashboard/people/commission-plans/new',
  commissionPlan: (planId: string) =>
    `/recruiterDashboard/people/commission-plans/${planId}`,
  headcountCost: '/recruiterDashboard/people/headcount-cost',
  companyProfile: '/recruiterDashboard/people/company-profile',
  companyPriorities: '/recruiterDashboard/people/company-profile/priorities',
  orgChart: '/recruiterDashboard/people/org-chart',
  levels: '/recruiterDashboard/people/org-chart/levels',
  importOrganogram: '/recruiterDashboard/people/org-chart/import',
  roleAndLines: (staffId: string) =>
    `/recruiterDashboard/people/employees/${staffId}/role-and-reporting-line`,
  quarterlyReview: '/recruiterDashboard/people/quarterly-review',
  goalCycles: '/recruiterDashboard/people/goal-cycles',
  newGoalCycle: '/recruiterDashboard/people/goal-cycles/new',
  editGoalCycle: (cycleId: string) =>
    `/recruiterDashboard/people/goal-cycles/${cycleId}/edit`,
  goalTree: (cycleId: string) =>
    `/recruiterDashboard/people/goal-cycles/${cycleId}/tree`,
  weeklyReports: '/recruiterDashboard/people/weekly-reports',
  weeklyReport: (staffId: string, week: string) =>
    `/recruiterDashboard/people/weekly-reports/${staffId}?week=${week}`,
  reportSettings: '/recruiterDashboard/people/weekly-reports/settings',
  reportQuestions: '/recruiterDashboard/people/weekly-reports/questions',
  reminderChannels: '/recruiterDashboard/people/weekly-reports/channels',
}

export const myWorkPath = '/talentDashboard/my-work'

export const myWorkDocumentPath = (documentId: string) =>
  `${myWorkPath}/documents/${documentId}`

export const joinStaffPath = (token: string) => `/join-staff/${token}`
