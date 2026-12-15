import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { MyTeam } from './MyTeam'

const {
  useMyTeam,
  useTeamMemberDetails,
  usePerformance,
  useTeamRollup,
  useReceivedTeamReports,
} = vi.hoisted(() => ({
  useMyTeam: vi.fn(),
  useTeamMemberDetails: vi.fn(),
  usePerformance: vi.fn(),
  useTeamRollup: vi.fn(),
  useReceivedTeamReports: vi.fn(),
}))

vi.mock('@/features/people/hooks/usePerformance', () => ({
  useMyTeam,
  useTeamMemberDetails,
  usePerformance,
}))
vi.mock('@/features/people/components/reviews/MonthlyFeedbackForm', () => ({
  MonthlyFeedbackForm: ({ base }: { base: string }) => (
    <p>Feedback for {base}</p>
  ),
}))
vi.mock('@/features/people/components/reviews/QuarterlyReviewForm', () => ({
  QuarterlyReviewForm: ({ base }: { base: string }) => <p>Review for {base}</p>,
}))
vi.mock('@/features/people/hooks/useReports', () => ({
  useTeamRollup,
  useReceivedTeamReports,
}))
vi.mock('@/features/people/components/performance/PerformanceCards', () => ({
  PerformanceCards: ({
    base,
    firstName,
  }: {
    base: string
    firstName?: string
  }) => (
    <div>
      Cards for {base} ({firstName})
    </div>
  ),
}))

const members = [
  {
    staffId: 's-2',
    fullName: 'Ada Obi',
    jobTitle: 'Designer',
    reportId: 'r-1',
    goalsWaiting: 2,
    goalReportsToRead: 0,
    relation: 'report' as const,
    departmentName: null,
  },
  {
    staffId: 's-3',
    fullName: 'Bayo Lawal',
    jobTitle: 'Engineer',
    reportId: null,
    goalsWaiting: 0,
    goalReportsToRead: 0,
    relation: 'report' as const,
    departmentName: null,
  },
  {
    staffId: 's-4',
    fullName: 'Hauwa Sani',
    jobTitle: 'Researcher',
    reportId: 'r-9',
    goalsWaiting: 1,
    goalReportsToRead: 0,
    relation: 'report' as const,
    departmentName: null,
  },
]

describe('MyTeam', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    usePerformance.mockReturnValue({ performance: null, isNotFound: false })
    useTeamRollup.mockReturnValue({ rollup: null, hasError: false })
    useReceivedTeamReports.mockReturnValue({ reports: [] })
  })

  it('says why the tab is there and lists direct reports with their week and goals', () => {
    useMyTeam.mockReturnValue({
      team: { weekStart: '2026-11-02', members, departments: [] },
      isLoading: false,
    })
    render(<MyTeam managerStaffId="m-1" />)

    expect(
      screen.getByText('You see this tab because 3 people report to you.'),
    ).toBeTruthy()
    expect(screen.getByText('Your direct reports')).toBeTruthy()
    expect(screen.getAllByText("This week's report")).toHaveLength(3)
    expect(screen.getAllByText('Submitted')).toHaveLength(2)
    expect(screen.getByText('Not yet')).toBeTruthy()
    expect(screen.getByText('2 goals waiting for approval')).toBeTruthy()
    expect(screen.getByText('1 goal waiting for approval')).toBeTruthy()
    expect(screen.getByText('Goals approved')).toBeTruthy()
  })

  it('opens one person with the goals to approve, and comes back with either Back to team button', () => {
    useMyTeam.mockReturnValue({
      team: { weekStart: '2026-11-02', members, departments: [] },
      isLoading: false,
    })
    render(<MyTeam managerStaffId="m-1" />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Open' })[0]!)
    expect(
      screen.getByText('Ada Obi · 2 goals waiting for approval'),
    ).toBeTruthy()
    expect(
      screen.getByText(
        'Read each goal. Change anything you want, then approve.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByText('Cards for /my-work/m-1/team/s-2 (Ada)'),
    ).toBeTruthy()
    expect(
      screen.getAllByRole('button', { name: 'Back to team' }),
    ).toHaveLength(2)

    fireEvent.click(screen.getAllByRole('button', { name: 'Back to team' })[1]!)
    expect(screen.getByText('Your direct reports')).toBeTruthy()
  })

  it('handles an empty team and a failed load', () => {
    useMyTeam.mockReturnValue({
      team: { weekStart: '2026-11-02', members: [], departments: [] },
      isLoading: false,
    })
    const first = render(<MyTeam managerStaffId="m-1" />)
    expect(screen.getByText('Nobody reports to you right now.')).toBeTruthy()
    expect(screen.queryByText(/You see this tab/)).toBeNull()
    first.unmount()

    useMyTeam.mockReturnValue({ team: null, hasError: true })
    render(<MyTeam managerStaffId="m-1" />)
    expect(screen.getByText("Couldn't load your team")).toBeTruthy()
  })

  it('groups people by the departments the user heads, shows empty ones, and opens their details', () => {
    useTeamMemberDetails.mockReturnValue({
      details: {
        staffId: 's-5',
        fullName: 'Kemi Ade',
        jobTitle: 'Analyst',
        department: 'Sales',
        managerName: 'Bola Boss',
        email: 'kemi@example.com',
        phone: null,
        startDate: '2026-01-05',
        status: 'active',
        joinedAt: '2026-01-06T00:00:00.000Z',
      },
      isLoading: false,
    })
    useMyTeam.mockReturnValue({
      team: {
        weekStart: '2026-11-02',
        members: [
          {
            staffId: 's-5',
            fullName: 'Kemi Ade',
            jobTitle: 'Analyst',
            reportId: null,
            goalsWaiting: 0,
            goalReportsToRead: 0,
            relation: 'department',
            departmentName: 'Sales',
          },
        ],
        departments: [
          { id: 'd-1', name: 'Sales' },
          { id: 'd-2', name: 'Support' },
        ],
      },
      isLoading: false,
    })
    render(<MyTeam managerStaffId="m-1" />)

    expect(
      screen.getByText('You see this tab because you head Sales, Support.'),
    ).toBeTruthy()
    expect(screen.queryByText('Your direct reports')).toBeNull()
    expect(screen.getByText('No one is in Support yet.')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    expect(useTeamMemberDetails).toHaveBeenCalledWith('m-1', 's-5')
    expect(screen.getByText('kemi@example.com')).toBeTruthy()
    expect(screen.getByText('Bola Boss')).toBeTruthy()
  })

  it("doesn't show details for a direct report outside the user's departments", () => {
    useMyTeam.mockReturnValue({
      team: { weekStart: '2026-11-02', members, departments: [] },
      isLoading: false,
    })
    render(<MyTeam managerStaffId="m-1" />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Open' })[0]!)

    expect(screen.queryByText('Details')).toBeNull()
    expect(useTeamMemberDetails).not.toHaveBeenCalled()
  })

  it('shows the team report roll-up and opens a person from it', () => {
    useMyTeam.mockReturnValue({
      team: { weekStart: '2026-11-23', members, departments: [] },
      isLoading: false,
    })
    const row = {
      jobTitle: 'Designer',
      savedAt: null,
      reportId: null,
      submittedAt: null,
      workload: null,
      blocker: null,
      goalProgress: null,
      sentWeeks: 0,
      dottedManagerName: null,
    }
    useTeamRollup.mockReturnValue({
      rollup: {
        weekStart: '2026-11-23',
        weekEnd: '2026-11-29',
        weeks: 1,
        dueWeekday: 5,
        cutoffTime: '17:00',
        stats: {
          total: 3,
          sent: 2,
          late: ['Bayo Lawal'],
          notSent: ['Hauwa Sani'],
          heavy: ['Bayo Lawal'],
          averageProgress: 52,
        },
        rows: [
          {
            ...row,
            staffId: 's-2',
            fullName: 'Ada Obi',
            status: 'sent',
            reportId: 'r-1',
            submittedAt: '2026-11-27T15:12:00.000Z',
            workload: 'about_right',
            blocker: '',
            goalProgress: 55,
            sentWeeks: 1,
          },
          {
            ...row,
            staffId: 's-3',
            fullName: 'Bayo Lawal',
            status: 'late',
            reportId: 'r-2',
            submittedAt: '2026-11-28T08:40:00.000Z',
            workload: 'heavy',
            blocker: 'Waiting on brand colours',
            goalProgress: 40,
            sentWeeks: 1,
          },
          {
            ...row,
            staffId: 's-4',
            fullName: 'Hauwa Sani',
            status: 'not_started',
            goalProgress: 62,
            dottedManagerName: 'Chidi Eze',
          },
        ],
      },
      hasError: false,
    })
    render(<MyTeam managerStaffId="m-1" />)

    expect(screen.getByText('Team report')).toBeTruthy()
    expect(screen.getByText('2 of 3')).toBeTruthy()
    expect(screen.getByText('1 still missing')).toBeTruthy()
    expect(screen.getByText('Bayo Lawal. Needs a check-in.')).toBeTruthy()
    expect(screen.getByText('Waiting on brand colours')).toBeTruthy()
    expect(screen.getByText('Dotted line to Chidi Eze')).toBeTruthy()
    expect(screen.getByText('Not submitted')).toBeTruthy()
    expect(useTeamRollup).toHaveBeenCalledWith('m-1', undefined, 1)

    fireEvent.click(screen.getByRole('button', { name: /Last 4 weeks/ }))
    expect(useTeamRollup).toHaveBeenLastCalledWith('m-1', undefined, 4)
    fireEvent.click(screen.getByRole('button', { name: /Last week/ }))
    expect(useTeamRollup).toHaveBeenLastCalledWith('m-1', '2026-11-16', 1)

    fireEvent.click(screen.getByRole('button', { name: /Bayo Lawal/ }))
    expect(screen.getByText('Bayo Lawal · Goals approved')).toBeTruthy()
  })

  it('shows the workload trend from recent reports on a person', () => {
    useMyTeam.mockReturnValue({
      team: { weekStart: '2026-11-23', members, departments: [] },
      isLoading: false,
    })
    usePerformance.mockReturnValue({
      performance: {
        reports: {
          items: [
            { id: 'r-2', weekStart: '2026-11-23', workload: 'heavy' },
            { id: 'r-1', weekStart: '2026-11-16', workload: null },
          ],
          total: 2,
        },
      },
      isNotFound: false,
    })
    render(<MyTeam managerStaffId="m-1" />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Open' })[0]!)
    expect(screen.getByText('Workload trend')).toBeTruthy()
    expect(screen.getByText('Week 48')).toBeTruthy()
    expect(screen.getByText('Heavy')).toBeTruthy()
    expect(screen.getByText('No answer')).toBeTruthy()
    expect(screen.getByText('Direct report')).toBeTruthy()
  })

  it('says the manager has no access when the person is outside their line', () => {
    useMyTeam.mockReturnValue({
      team: { weekStart: '2026-11-23', members, departments: [] },
      isLoading: false,
    })
    usePerformance.mockReturnValue({ performance: null, isNotFound: true })
    render(<MyTeam managerStaffId="m-1" />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Open' })[0]!)
    expect(
      screen.getByText('You do not have access to this person'),
    ).toBeTruthy()
    expect(screen.queryByText(/Cards for/)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Back to My team' }))
    expect(screen.getByText('Your direct reports')).toBeTruthy()
  })

  it('shows team reports sent by managers below', () => {
    useMyTeam.mockReturnValue({
      team: { weekStart: '2026-11-23', members, departments: [] },
      isLoading: false,
    })
    useReceivedTeamReports.mockReturnValue({
      reports: [
        {
          id: 't-1',
          weekStart: '2026-11-23',
          fromName: 'Tunde Bello',
          teamProgress: 'Shipped the checkout',
          risks: '',
          decisions: 'Approve the extra designer',
          recognition: [
            { staffId: 's-2', fullName: 'Ada Obi', why: 'Covered support' },
          ],
          recipientName: 'Amaka Obi',
          isLate: true,
          submittedAt: '2026-11-28T08:40:00.000Z',
        },
      ],
    })
    render(<MyTeam managerStaffId="m-1" />)

    expect(screen.getByText('Team reports sent to you')).toBeTruthy()
    expect(screen.getByText('Tunde Bello')).toBeTruthy()
    expect(screen.getByText('Shipped the checkout')).toBeTruthy()
    expect(screen.getByText('Ada Obi: Covered support')).toBeTruthy()
    expect(screen.getByText('Approve the extra designer')).toBeTruthy()
    expect(screen.getByText('Late')).toBeTruthy()
    expect(screen.queryByText('Risks')).toBeNull()
  })

  it('opens the quarterly review and monthly feedback for one person', () => {
    useMyTeam.mockReturnValue({
      team: { weekStart: '2026-11-23', members, departments: [] },
      isLoading: false,
    })
    render(<MyTeam managerStaffId="m-1" />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Open' })[0]!)
    fireEvent.click(
      screen.getByRole('button', { name: 'Open quarterly review' }),
    )
    expect(screen.getByText('Review for /my-work/m-1/team/s-2')).toBeTruthy()
  })
})
