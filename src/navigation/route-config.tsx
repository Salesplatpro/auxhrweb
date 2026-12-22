import React from 'react'
import { Navigate, RouteObject } from 'react-router-dom'

import CustomerStories from '@/components/features/landing/customerStories'
import Explore from '@/components/features/landing/Explore'
import {
  AboutUs,
  ContactPage,
  Features,
  ForTalentsPage,
  PricingPage,
  PrivacyPage,
  TermsPage,
  Testimonials,
} from '@/components/features/landing/landingPageComponents'
import Faq from '@/components/features/landing/landingPageComponents/FAQ/Faq'
import Solutions from '@/components/features/landing/Solutions'
import ProtectedRoute from '@/components/routing/ProtectedRoute'
import RequireActiveCompany from '@/components/routing/RequireActiveCompany'
import RequireEmailVerified from '@/components/routing/RequireEmailVerified'
import RequireOnboarded from '@/components/routing/RequireOnboarded'
import RequirePeopleAccess from '@/components/routing/RequirePeopleAccess'
import RequirePermission from '@/components/routing/RequirePermission'
import RoleHome from '@/components/routing/RoleHome'
import ApplicationTestPage from '@/features/application-tests/ApplicationTestPage'
import ApplyWizardEntry from '@/features/apply-wizard/ApplyWizardEntry'
import ApplyWizardLayout from '@/features/apply-wizard/ApplyWizardLayout'
import ApplyStep from '@/features/apply-wizard/steps/ApplyStep'
import PrescreeningStep from '@/features/apply-wizard/steps/PrescreeningStep'
import ProfileStep from '@/features/apply-wizard/steps/ProfileStep'
import SignupStep from '@/features/apply-wizard/steps/SignupStep'
import VerifyStep from '@/features/apply-wizard/steps/VerifyStep'
import {
  ChangePasswordPage,
  ForgotPasswordPage,
  JoinCompanyInvitePage,
  LoginPage,
  ResetPasswordPage,
  SignupPage,
  SsoCompletePage,
} from '@/features/auth/pages'
import { VERIFY_EMAIL_PATH } from '@/features/auth/utils/dashboardPath'
import { ChecksConsentPage } from '@/features/checks/ChecksConsentPage'
import { OrderChecksPage } from '@/features/checks/OrderChecksPage'
import { VerificationSummaryPage } from '@/features/checks/VerificationSummaryPage'
import AccountEmailVerification from '@/features/email-verification/pages/AccountEmailVerification'
import JoinStaffPage from '@/features/join-staff/JoinStaffPage'
import { FormerEmployment } from '@/features/my-work/account/FormerEmployment'
import { MyWork } from '@/features/my-work/MyWork'
import { MyWorkDocument } from '@/features/my-work/MyWorkDocument'
import { MyFirst90Days } from '@/features/my-work/onboarding/MyFirst90Days'
import { WhatChanged } from '@/features/my-work/onboarding/WhatChanged'
import CompanyDonePage from '@/features/onboarding/company/CompanyDonePage'
import CompanySetupPage from '@/features/onboarding/company/CompanySetupPage'
import { ONBOARDING_PATHS } from '@/features/onboarding/paths'
import ProfileBuilderPage from '@/features/onboarding/profile/ProfileBuilderPage'
import ProfileDonePage from '@/features/onboarding/profile/ProfileDonePage'
import JoinWithCodePage from '@/features/organizations/pages/JoinWithCodePage'
import PreAssessmentPage from '@/features/pre-assessment/page'
import { RefereePage } from '@/features/references/RefereePage'
import { RefereesPage } from '@/features/references/RefereesPage'
import { RoleFitBuilderPage } from '@/features/role-fit/RoleFitBuilderPage'
import { SignDocument } from '@/features/sign-document/SignDocument'
import { Unsubscribe } from '@/features/unsubscribe/Unsubscribe'
import { VerifyDocument } from '@/features/verify-document/VerifyDocument'
import { LandingPage } from '@/LandingPage'
import { MainLayout, Resources } from '@/pages'
import AdminProfileSidebar from '@/pages/AdminProfile/AdminProfileSidebar'
import AiModels from '@/pages/AdminProfile/AiModels/AiModels'
import AiUsage from '@/pages/AdminProfile/AiUsage/AiUsage'
import Applications from '@/pages/AdminProfile/Applications/Applications'
import AdminJobDetail from '@/pages/AdminProfile/JobDetail/AdminJobDetail'
import Jobs from '@/pages/AdminProfile/Jobs/Jobs'
import OrganizationDetail from '@/pages/AdminProfile/Organizations/OrganizationDetail'
import Organizations from '@/pages/AdminProfile/Organizations/Organizations'
import Overview from '@/pages/AdminProfile/Overview/Overview'
import Recruiters from '@/pages/AdminProfile/Recruiters/Recruiters'
import AdminRoles from '@/pages/AdminProfile/Roles/Roles'
import SupportInbox from '@/pages/AdminProfile/Support/SupportInbox'
import SupportRequestPage from '@/pages/AdminProfile/Support/SupportRequest'
import AdminTalentDetail from '@/pages/AdminProfile/Talents/TalentDetail'
import Talents from '@/pages/AdminProfile/Talents/Talents'
import PostedJob from '@/pages/Home/Jobs/PostedJob'
import VerifyPaymentPage from '@/pages/Pricing/Verify'
import {
  Chat,
  MyJobPosts,
  Profile as RecruiterProfilePage,
  Shortlist,
} from '@/pages/RecruiterProfile'
import { ComingSoonPage } from '@/pages/RecruiterProfile/ComingSoon/ComingSoonPage'
import { ActivityLog } from '@/pages/RecruiterProfile/Company/ActivityLog'
import Company from '@/pages/RecruiterProfile/Company/Company'
import { TeamRoles } from '@/pages/RecruiterProfile/Company/TeamRoles'
import AllApplications from '@/pages/RecruiterProfile/Dashboard/AllApplications'
import Dashboard from '@/pages/RecruiterProfile/Dashboard/Dashboard'
import { EditJobTab } from '@/pages/RecruiterProfile/EditJob'
import RecruiterGuide from '@/pages/RecruiterProfile/Guide/Guide'
import JobDetail from '@/pages/RecruiterProfile/JobDetail'
import { ApplicantsRedirect } from '@/pages/RecruiterProfile/JobDetail/ApplicantsRedirect'
import { AccessLog } from '@/pages/RecruiterProfile/People/AccessLog'
import { AdviceSettings } from '@/pages/RecruiterProfile/People/AdviceSettings'
import { AiEfficiency } from '@/pages/RecruiterProfile/People/AiEfficiency'
import { ApiAccess } from '@/pages/RecruiterProfile/People/ApiAccess'
import { Benefits } from '@/pages/RecruiterProfile/People/Benefits'
import { CapacityForecast } from '@/pages/RecruiterProfile/People/CapacityForecast'
import {
  CoachedPersonPage,
  CoachingList,
} from '@/pages/RecruiterProfile/People/Coaching'
import { CommissionPlanEditor } from '@/pages/RecruiterProfile/People/CommissionPlanEditor'
import { CommissionPlans } from '@/pages/RecruiterProfile/People/CommissionPlans'
import { CompanyPriorities } from '@/pages/RecruiterProfile/People/CompanyPriorities'
import { CompanyProfile } from '@/pages/RecruiterProfile/People/CompanyProfile'
import { DocumentPreviewPage } from '@/pages/RecruiterProfile/People/DocumentPreviewPage'
import { EmployeeDetail } from '@/pages/RecruiterProfile/People/EmployeeDetail'
import { Employees } from '@/pages/RecruiterProfile/People/Employees'
import { Entities } from '@/pages/RecruiterProfile/People/Entities'
import { Feedback360 } from '@/pages/RecruiterProfile/People/Feedback360'
import { Calibration } from '@/pages/RecruiterProfile/People/Goals/Calibration'
import { ConnectedTools } from '@/pages/RecruiterProfile/People/Goals/ConnectedTools'
import { CycleSetup } from '@/pages/RecruiterProfile/People/Goals/CycleSetup'
import { GoalCycles } from '@/pages/RecruiterProfile/People/Goals/GoalCycles'
import { GoalTree } from '@/pages/RecruiterProfile/People/Goals/GoalTree'
import { ReviewSetup } from '@/pages/RecruiterProfile/People/Goals/ReviewSetup'
import { StrategyMap } from '@/pages/RecruiterProfile/People/Goals/StrategyMap'
import { HeadcountCost } from '@/pages/RecruiterProfile/People/HeadcountCost'
import { HrAdmins } from '@/pages/RecruiterProfile/People/HrAdmins'
import { HrSystem } from '@/pages/RecruiterProfile/People/HrSystem'
import { ImportStaff } from '@/pages/RecruiterProfile/People/ImportStaff'
import { LeadershipView } from '@/pages/RecruiterProfile/People/LeadershipView'
import { EndEmploymentRecord } from '@/pages/RecruiterProfile/People/Onboarding/EndEmploymentRecord'
import { OnboardingList } from '@/pages/RecruiterProfile/People/Onboarding/OnboardingList'
import { OnboardingPlanPage } from '@/pages/RecruiterProfile/People/Onboarding/OnboardingPlanPage'
import { OnboardingReviewPage } from '@/pages/RecruiterProfile/People/Onboarding/OnboardingReviewPage'
import { OnboardingTemplates } from '@/pages/RecruiterProfile/People/Onboarding/OnboardingTemplates'
import { OrgChart } from '@/pages/RecruiterProfile/People/OrgChart'
import { PayList } from '@/pages/RecruiterProfile/People/PayList'
import { QuarterlyReview } from '@/pages/RecruiterProfile/People/QuarterlyReview'
import { ReminderChannels } from '@/pages/RecruiterProfile/People/Reports/ReminderChannels'
import { ReminderTexts } from '@/pages/RecruiterProfile/People/Reports/ReminderTexts'
import { ReportDetail } from '@/pages/RecruiterProfile/People/Reports/ReportDetail'
import { ReportQuestions } from '@/pages/RecruiterProfile/People/Reports/ReportQuestions'
import { ReportSettings } from '@/pages/RecruiterProfile/People/Reports/ReportSettings'
import { ReportStatus } from '@/pages/RecruiterProfile/People/Reports/ReportStatus'
import { Retention } from '@/pages/RecruiterProfile/People/Retention'
import { RevenueComparison } from '@/pages/RecruiterProfile/People/RevenueComparison'
import { ScheduledReports } from '@/pages/RecruiterProfile/People/ScheduledReports'
import { SingleSignOn } from '@/pages/RecruiterProfile/People/SingleSignOn'
import { ImportOrganogram } from '@/pages/RecruiterProfile/People/Structure/ImportOrganogram'
import { Levels } from '@/pages/RecruiterProfile/People/Structure/Levels'
import { RoleAndLines } from '@/pages/RecruiterProfile/People/Structure/RoleAndLines'
import { RoleDescriptions } from '@/pages/RecruiterProfile/People/Structure/RoleDescriptions'
import RecruiterPlanPage from '@/pages/RecruiterProfile/Plan/RecruiterPlanPage'
import { JobLive } from '@/pages/RecruiterProfile/PostJobs/JobLive/JobLive'
import PostJobTab from '@/pages/RecruiterProfile/PostJobs/PostJobTab'
import RecruiterProfileSidebar from '@/pages/RecruiterProfile/RecruiterProfileSidebar'
import { CampaignDetail } from '@/pages/RecruiterProfile/Scout/CampaignDetail'
import { CampaignForm } from '@/pages/RecruiterProfile/Scout/CampaignForm'
import { RunResults } from '@/pages/RecruiterProfile/Scout/RunResults'
import { ScoutCampaigns } from '@/pages/RecruiterProfile/Scout/ScoutCampaigns'
import { UploadStep } from '@/pages/RecruiterProfile/Scout/UploadStep'
import { TalentSearch } from '@/pages/RecruiterProfile/TalentSearch/TalentSearch'
import { SupportPage } from '@/pages/Support'
import AiInterviewPage from '@/pages/TalentProfile/AiInterview/AiInterviewPage'
import { ApplicationPipeline } from '@/pages/TalentProfile/ApplicationPipeline'
import ApplicationDetail from '@/pages/TalentProfile/Applications/ApplicationDetail'
import ApplicationSent from '@/pages/TalentProfile/Applications/ApplicationSent'
import TalentDashboardHome from '@/pages/TalentProfile/Dashboard/TalentDashboardHome'
import Inbox from '@/pages/TalentProfile/Inbox/InboxList'
import Job from '@/pages/TalentProfile/Job/Job'
import TalentJobDetail from '@/pages/TalentProfile/Job/JobDetail/TalentJobDetail'
import { RedirectJobToApplication } from '@/pages/TalentProfile/Job/PipelineRedirects'
import Notifications from '@/pages/TalentProfile/Notifications/NotificationsList'
import TalentProfileSidebar from '@/pages/TalentProfile/TalentProfileSidebar'
import { paths } from '@/paths'

import { RootLayout } from './RootLayout'
import { RouteErrorPage } from './RouteErrorPage'

export const routeConfig: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        path: '/',
        element: <MainLayout />,
        errorElement: <RouteErrorPage />,
        children: [
          {
            path: '/',
            element: <LandingPage />,
          },
          {
            path: 'explore',
            element: <Explore />,
          },
          {
            path: 'solution',
            element: <Solutions />,
          },
          {
            path: 'features',
            element: <Features />,
          },
          {
            path: paths.forTalents,
            element: <ForTalentsPage />,
          },
          {
            path: 'resources',
            element: <Resources />,
          },
          {
            path: 'customerstories',
            element: <CustomerStories />,
          },
          {
            path: 'pricing',
            element: <PricingPage />,
          },
          {
            path: 'about-us',
            element: <AboutUs />,
          },
          {
            path: paths.contact,
            element: <ContactPage />,
          },
          {
            path: paths.login,
            element: <LoginPage />,
          },
          {
            path: paths.register,
            element: <SignupPage />,
          },
          {
            path: 'join-company/:token',
            element: <JoinCompanyInvitePage />,
          },
          {
            path: paths.verifyEmail,
            element: <AccountEmailVerification />,
          },
          {
            element: <ProtectedRoute allowedRoles={['recruiter']} />,
            children: [
              {
                element: (
                  <RequireEmailVerified redirectTo={VERIFY_EMAIL_PATH} />
                ),
                children: [
                  { path: 'join-team', element: <JoinWithCodePage /> },
                ],
              },
            ],
          },
          {
            path: paths.forgotPassword,
            element: <ForgotPasswordPage />,
          },
          {
            path: paths.ssoComplete,
            element: <SsoCompletePage />,
          },
          {
            path: paths.resetPassword,
            element: <ResetPasswordPage />,
          },
          {
            path: 'faq',
            element: <Faq />,
          },
          {
            path: 'testimonials',
            element: <Testimonials />,
          },
          {
            path: 'job/postedjob/:jobId',
            element: <PostedJob />,
          },
          {
            path: paths.privacyPolicy,
            element: <PrivacyPage />,
          },
          {
            path: paths.termsConditions,
            element: <TermsPage />,
          },
        ],
      },
      {
        path: '/payment/verify',
        element: <VerifyPaymentPage />,
      },
      {
        path: '/sign/:token',
        element: <SignDocument />,
      },
      {
        path: '/reference/:token',
        element: <RefereePage />,
      },
      {
        path: '/verify',
        element: <Navigate to="/verify-document" replace />,
      },
      {
        path: '/verify-document',
        element: <VerifyDocument />,
      },
      {
        path: '/unsubscribe',
        element: <Unsubscribe />,
      },
      {
        path: '/join-staff/:token',
        element: <JoinStaffPage />,
      },
      {
        path: '/apply/:jobId',
        element: <ApplyWizardLayout />,
        children: [
          {
            index: true,
            element: <ApplyWizardEntry />,
          },
          {
            path: 'signup',
            element: <SignupStep />,
          },
          {
            element: <ProtectedRoute allowedRoles={['talent']} />,
            children: [
              {
                path: 'verify',
                element: <VerifyStep />,
              },
              {
                element: <RequireEmailVerified redirectTo="verify" />,
                children: [
                  {
                    path: 'profile',
                    element: <ProfileStep />,
                  },
                  {
                    path: 'prescreen',
                    element: <PrescreeningStep />,
                  },
                  {
                    path: 'details',
                    element: <ApplyStep />,
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        path: '/talentDashboard',
        element: <ProtectedRoute allowedRoles={['talent']} />,
        children: [
          {
            element: <RequireOnboarded />,
            children: [
              {
                path: 'applications/:applicationId/test/:kind',
                element: <ApplicationTestPage />,
              },
              {
                path: 'applications/:applicationId/references',
                element: <RefereesPage />,
              },
              {
                path: 'applications/:applicationId/checks',
                element: <ChecksConsentPage />,
              },
              {
                path: '',
                element: <TalentProfileSidebar />,
                children: [
                  {
                    index: true,
                    element: <TalentDashboardHome />,
                  },
                  {
                    path: paths.changePassword,
                    element: <ChangePasswordPage />,
                  },
                  {
                    path: 'talentProfile',
                    element: <ProfileBuilderPage mode="edit" />,
                  },
                  {
                    path: 'talentQuiz',
                    element: <PreAssessmentPage />,
                  },
                  {
                    path: 'my-work',
                    element: <MyWork />,
                  },
                  {
                    path: 'my-work/former',
                    element: <FormerEmployment />,
                  },
                  {
                    path: 'my-work/first-90-days',
                    element: <MyFirst90Days />,
                  },
                  {
                    path: 'my-work/first-90-days/changes',
                    element: <WhatChanged />,
                  },
                  {
                    path: 'my-work/documents/:documentId',
                    element: <MyWorkDocument />,
                  },
                  {
                    path: 'job',
                    element: <Job />,
                  },
                  {
                    path: 'support',
                    element: <SupportPage />,
                  },
                  {
                    path: 'chat',
                    element: <Inbox />,
                  },
                  {
                    path: 'Chat',
                    element: <Navigate to="/talentDashboard/chat" replace />,
                  },
                  {
                    path: 'notification',
                    element: <Notifications />,
                  },
                  {
                    path: 'Notification',
                    element: (
                      <Navigate to="/talentDashboard/notification" replace />
                    ),
                  },
                  {
                    path: 'job/:jobId',
                    element: <TalentJobDetail />,
                  },
                  {
                    path: 'applications/:applicationId',
                    element: <ApplicationDetail />,
                  },
                  {
                    path: 'applications/:applicationId/sent',
                    element: <ApplicationSent />,
                  },
                  {
                    path: 'applicationPipeline',
                    element: <ApplicationPipeline />,
                  },
                  {
                    path: 'interview/:interviewId',
                    element: <AiInterviewPage />,
                  },
                  {
                    path: 'applicationPipeline/personalizedTest/:jobId/:talentId',
                    element: <RedirectJobToApplication />,
                  },
                  {
                    path: 'applicationPipeline/:jobId',
                    element: <RedirectJobToApplication />,
                  },
                  {
                    path: 'applicationPipeline/personalityTest/:jobId',
                    element: <RedirectJobToApplication />,
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        path: ONBOARDING_PATHS.profile,
        element: <ProtectedRoute allowedRoles={['talent']} />,
        children: [
          {
            element: <RequireEmailVerified redirectTo={VERIFY_EMAIL_PATH} />,
            children: [
              { index: true, element: <ProfileBuilderPage /> },
              { path: 'done', element: <ProfileDonePage /> },
            ],
          },
        ],
      },
      {
        path: ONBOARDING_PATHS.company,
        element: <ProtectedRoute allowedRoles={['recruiter']} />,
        children: [
          {
            element: <RequireEmailVerified redirectTo={VERIFY_EMAIL_PATH} />,
            children: [
              { index: true, element: <CompanySetupPage /> },
              { path: 'done', element: <CompanyDonePage /> },
            ],
          },
        ],
      },
      {
        path: '/recruiterDashboard',
        element: <ProtectedRoute allowedRoles={['recruiter']} />,
        children: [
          {
            element: <RequireOnboarded />,
            children: [
              {
                path: '',
                element: <RecruiterProfileSidebar />,
                children: [
                  {
                    index: true,
                    element: <Navigate to="dashboard" replace />,
                  },
                  {
                    path: 'dashboard',
                    element: (
                      <RequirePermission area="jobs" fallback={<RoleHome />} />
                    ),
                    children: [{ index: true, element: <Dashboard /> }],
                  },
                  {
                    path: 'guide',
                    element: <RecruiterGuide />,
                  },
                  {
                    path: 'pre-screening',
                    element: (
                      <ComingSoonPage
                        title="Pre-Screening"
                        description="Review pre-screening results across all your job posts."
                      />
                    ),
                  },
                  {
                    path: 'ai-configuration',
                    element: (
                      <ComingSoonPage
                        title="AI Configuration"
                        description="Set how AI screens applicants for your company."
                      />
                    ),
                  },
                  {
                    path: paths.changePassword,
                    element: <ChangePasswordPage />,
                  },
                  {
                    path: 'support',
                    element: <SupportPage />,
                  },
                  {
                    path: 'company',
                    element: <Company />,
                  },
                  {
                    path: 'company/activity',
                    element: <ActivityLog />,
                  },
                  {
                    path: 'company/roles',
                    element: <TeamRoles />,
                  },
                  {
                    path: 'company/new',
                    element: <Navigate to={ONBOARDING_PATHS.company} replace />,
                  },
                  {
                    path: 'company/:id/edit',
                    element: (
                      <Navigate to="/recruiterDashboard/company" replace />
                    ),
                  },
                  {
                    element: <RequireActiveCompany />,
                    children: [
                      {
                        element: <RequirePermission area="jobs" />,
                        children: [
                          {
                            path: 'dashboard/allapplications',
                            element: <AllApplications />,
                          },
                          {
                            path: 'postjob',
                            element: <PostJobTab />,
                          },
                          {
                            path: 'postjob/:jobId',
                            element: <PostJobTab step="screening" />,
                          },
                          {
                            path: 'postjob/:jobId/details',
                            element: <PostJobTab step="details" />,
                          },
                          {
                            path: 'postjob/:jobId/review',
                            element: <PostJobTab step="review" />,
                          },
                          {
                            path: 'postjob/:jobId/live',
                            element: <JobLive />,
                          },
                          {
                            path: 'myJobPosts',
                            element: <MyJobPosts />,
                          },
                          {
                            path: 'scout',
                            children: [
                              { index: true, element: <ScoutCampaigns /> },
                              { path: 'new', element: <CampaignForm /> },
                              {
                                path: ':campaignId',
                                element: <CampaignDetail />,
                              },
                              {
                                path: ':campaignId/edit',
                                element: <CampaignForm />,
                              },
                              {
                                path: ':campaignId/upload',
                                element: <UploadStep />,
                              },
                              {
                                path: ':campaignId/runs/:runId',
                                element: <RunResults />,
                              },
                            ],
                          },
                          {
                            path: 'talent-search',
                            element: <TalentSearch />,
                          },
                          {
                            path: 'singleJobPost/:jobId',
                            element: <ApplicantsRedirect />,
                          },
                          {
                            path: 'editJob/:jobId',
                            element: <EditJobTab />,
                          },
                          {
                            path: 'jobdetail/:jobId',
                            element: <JobDetail />,
                          },
                          {
                            path: 'jobs/:jobId/role-fit-test',
                            element: <RoleFitBuilderPage />,
                          },
                          {
                            path: 'shortlist',
                            element: <Shortlist />,
                          },
                          {
                            path: 'chat',
                            element: <Chat />,
                          },
                        ],
                      },
                      {
                        path: 'checks/:applicationId',
                        element: <RequirePermission area="candidates" />,
                        children: [
                          { index: true, element: <VerificationSummaryPage /> },
                          { path: 'order', element: <OrderChecksPage /> },
                        ],
                      },
                      {
                        path: 'people/coaching',
                        children: [
                          { index: true, element: <CoachingList /> },
                          { path: ':staffId', element: <CoachedPersonPage /> },
                        ],
                      },
                      {
                        path: 'people/pay',
                        element: <RequirePermission area="pay" />,
                        children: [{ index: true, element: <PayList /> }],
                      },
                      {
                        path: 'people/quarterly-review',
                        element: (
                          <RequirePermission
                            area="performance"
                            levels={['all', 'summary']}
                          />
                        ),
                        children: [
                          { index: true, element: <QuarterlyReview /> },
                          { path: 'revenue', element: <RevenueComparison /> },
                          { path: 'capacity', element: <CapacityForecast /> },
                          { path: 'feedback-360', element: <Feedback360 /> },
                          {
                            path: 'scheduled-reports',
                            element: <ScheduledReports />,
                          },
                        ],
                      },
                      {
                        path: 'people/leadership',
                        element: (
                          <RequirePermission
                            area="performance"
                            levels={['all', 'summary']}
                            fallback={<RequirePeopleAccess level="scoped" />}
                          />
                        ),
                        children: [
                          { index: true, element: <LeadershipView /> },
                          {
                            path: ':departmentId',
                            element: <LeadershipView />,
                          },
                        ],
                      },
                      {
                        path: 'people',
                        element: <RequirePeopleAccess />,
                        children: [
                          {
                            index: true,
                            element: <Navigate to="employees" replace />,
                          },
                          { path: 'employees', element: <Employees /> },
                          {
                            element: <RequirePeopleAccess level="manage" />,
                            children: [
                              {
                                path: 'onboarding/templates',
                                element: <OnboardingTemplates />,
                              },
                              {
                                path: 'employees/import',
                                element: <ImportStaff />,
                              },
                              {
                                path: 'employees/hr-system',
                                element: <HrSystem />,
                              },
                            ],
                          },
                          {
                            path: 'employees/:staffId',
                            element: <EmployeeDetail />,
                          },
                          {
                            path: 'employees/:staffId/onboarding',
                            element: <OnboardingPlanPage />,
                          },
                          {
                            path: 'employees/:staffId/onboarding/reviews/:day',
                            element: <OnboardingReviewPage />,
                          },
                          {
                            element: <RequirePeopleAccess level="scoped" />,
                            children: [
                              {
                                path: 'onboarding',
                                element: <OnboardingList />,
                              },
                              {
                                path: 'employees/:staffId/end',
                                element: <EndEmploymentRecord />,
                              },
                            ],
                          },
                          {
                            path: 'employees/:staffId/documents/:documentId',
                            element: <DocumentPreviewPage />,
                          },
                          {
                            element: <RequirePeopleAccess level="manage" />,
                            children: [
                              {
                                path: 'company-profile',
                                element: <CompanyProfile />,
                              },
                              {
                                path: 'company-profile/priorities',
                                element: <CompanyPriorities />,
                              },
                              { path: 'org-chart', element: <OrgChart /> },
                              { path: 'org-chart/levels', element: <Levels /> },
                              {
                                path: 'org-chart/ai-efficiency',
                                element: <AiEfficiency />,
                              },
                              {
                                path: 'org-chart/entities',
                                element: <Entities />,
                              },
                              {
                                path: 'org-chart/sso',
                                element: <SingleSignOn />,
                              },
                              {
                                path: 'org-chart/api-access',
                                element: <ApiAccess />,
                              },
                              {
                                path: 'org-chart/retention',
                                element: <Retention />,
                              },
                              {
                                path: 'org-chart/advice',
                                element: <AdviceSettings />,
                              },
                              {
                                path: 'org-chart/roles',
                                element: <RoleDescriptions />,
                              },
                              {
                                path: 'org-chart/import',
                                element: <ImportOrganogram />,
                              },
                              {
                                path: 'employees/:staffId/role-and-reporting-line',
                                element: <RoleAndLines />,
                              },
                            ],
                          },
                          {
                            element: (
                              <RequirePeopleAccess
                                level="manage"
                                capability="goals"
                              />
                            ),
                            children: [
                              {
                                path: 'goal-cycles',
                                element: <GoalCycles />,
                              },
                              {
                                path: 'goal-cycles/connected-tools',
                                element: <ConnectedTools />,
                              },
                              {
                                path: 'goal-cycles/new',
                                element: <CycleSetup />,
                              },
                              {
                                path: 'goal-cycles/:cycleId/edit',
                                element: <CycleSetup />,
                              },
                              {
                                path: 'goal-cycles/:cycleId/tree',
                                element: <GoalTree />,
                              },
                              {
                                path: 'goal-cycles/:cycleId/strategy-map',
                                element: <StrategyMap />,
                              },
                              {
                                path: 'goal-cycles/:cycleId/review',
                                element: <ReviewSetup />,
                              },
                              {
                                path: 'goal-cycles/:cycleId/calibration',
                                element: <Calibration />,
                              },
                            ],
                          },
                          {
                            element: (
                              <RequirePeopleAccess
                                level="manage"
                                capability="reports"
                              />
                            ),
                            children: [
                              {
                                path: 'weekly-reports/settings',
                                element: <ReportSettings />,
                              },
                              {
                                path: 'weekly-reports/questions',
                                element: <ReportQuestions />,
                              },
                            ],
                          },
                          {
                            element: (
                              <RequirePeopleAccess
                                level="manage"
                                capability="reminders"
                              />
                            ),
                            children: [
                              {
                                path: 'weekly-reports/channels',
                                element: <ReminderChannels />,
                              },
                              {
                                path: 'weekly-reports/reminder-text',
                                element: <ReminderTexts />,
                              },
                            ],
                          },
                          {
                            element: (
                              <RequirePeopleAccess
                                level="scoped"
                                capability="reports"
                              />
                            ),
                            children: [
                              {
                                path: 'weekly-reports',
                                element: <ReportStatus />,
                              },
                              {
                                path: 'weekly-reports/:staffId',
                                element: <ReportDetail />,
                              },
                            ],
                          },
                          {
                            element: <RequirePeopleAccess level="creator" />,
                            children: [
                              { path: 'benefits', element: <Benefits /> },
                              {
                                path: 'commission-plans',
                                element: <CommissionPlans />,
                              },
                              {
                                path: 'commission-plans/new',
                                element: <CommissionPlanEditor />,
                              },
                              {
                                path: 'commission-plans/:planId',
                                element: <CommissionPlanEditor />,
                              },
                              {
                                path: 'headcount-cost',
                                element: <HeadcountCost />,
                              },
                              { path: 'access-log', element: <AccessLog /> },
                              { path: 'hr-admins', element: <HrAdmins /> },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                  {
                    path: 'profile',
                    element: <RecruiterProfilePage />,
                  },
                  {
                    path: 'plan',
                    element: <RecruiterPlanPage />,
                  },
                  {
                    path: 'notifications',
                    element: <Notifications />,
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        path: '/adminDashboard',
        element: <ProtectedRoute allowedRoles={['admin']} />,
        children: [
          {
            path: '',
            element: <AdminProfileSidebar />,
            children: [
              {
                index: true,
                element: <Overview />,
              },
              {
                path: 'talents',
                element: <Talents />,
              },
              {
                path: 'recruiters',
                element: <Recruiters />,
              },
              {
                path: 'organizations',
                element: <Organizations />,
              },
              {
                path: 'organizations/:organizationId',
                element: <OrganizationDetail />,
              },
              {
                path: 'jobs',
                element: <Jobs />,
              },
              {
                path: 'jobs/:jobId',
                element: <AdminJobDetail />,
              },
              {
                path: 'talents/:talentId',
                element: <AdminTalentDetail />,
              },
              {
                path: 'applications',
                element: <Applications />,
              },
              {
                path: 'roles',
                element: <AdminRoles />,
              },
              {
                path: 'ai-models',
                element: <AiModels />,
              },
              {
                path: 'ai-usage',
                element: <AiUsage />,
              },
              {
                path: 'support',
                element: <SupportInbox />,
              },
              {
                path: 'support/:requestId',
                element: <SupportRequestPage />,
              },
              {
                path: 'notifications',
                element: <Notifications />,
              },
            ],
          },
        ],
      },
    ],
  },
]
