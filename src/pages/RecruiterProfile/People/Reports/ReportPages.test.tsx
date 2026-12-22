import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  QuestionSets,
  ReportDetail as Detail,
  ReportSettings as Settings,
  WhatsappSettings,
} from '@/features/people/reportTypes'

import { ReminderChannels } from './ReminderChannels'
import { ReportDetail } from './ReportDetail'
import { ReportQuestions } from './ReportQuestions'
import { ReportSettings } from './ReportSettings'

const mocks = vi.hoisted(() => ({
  useReportDetail: vi.fn(),
  useReportSettings: vi.fn(),
  useQuestionSets: vi.fn(),
  useWhatsapp: vi.fn(),
  saveReportSettings: vi.fn(),
  saveQuestionSet: vi.fn(),
  connectWhatsapp: vi.fn(),
  updateWhatsapp: vi.fn(),
  disconnectWhatsapp: vi.fn(),
  sendWhatsappTest: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/hooks/useReports', () => ({
  useReportDetail: mocks.useReportDetail,
  useReportSettings: mocks.useReportSettings,
  useQuestionSets: mocks.useQuestionSets,
  useWhatsapp: mocks.useWhatsapp,
}))
vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/services/reportService', () => ({
  saveReportSettings: mocks.saveReportSettings,
  saveQuestionSet: mocks.saveQuestionSet,
  connectWhatsapp: mocks.connectWhatsapp,
  updateWhatsapp: mocks.updateWhatsapp,
  disconnectWhatsapp: mocks.disconnectWhatsapp,
  sendWhatsappTest: mocks.sendWhatsappTest,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const at = (path: string, route: string, element: React.ReactElement) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={route} element={element} />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.clearAllMocks()
})

const detail: Detail = {
  weekStart: '2026-11-23',
  weekEnd: '2026-11-29',
  person: {
    staffId: 's-1',
    fullName: 'Ifeoma Nnadi',
    jobTitle: 'Product Designer',
    managerName: 'Amaka Obi',
    dottedManagerName: null,
    departmentName: 'Design',
    levelName: 'Team member',
  },
  status: 'sent',
  savedAt: null,
  report: {
    id: 'r-1',
    weekStart: '2026-11-23',
    did: 'Finished the hand-off checklist',
    blocked: 'Waiting on the final brand colours',
    nextWeek: 'Review the checklist with Tunde',
    textVersion: 1,
    submittedAt: '2026-11-27T15:12:00.000Z',
    managerNote: 'Good progress. Share the checklist.',
    managerNoteByName: 'Amaka Obi',
    managerNoteAt: '2026-11-28T08:10:00.000Z',
    noteVersion: 1,
    advice: null,
    adviceItems: null,
    adviceAt: null,
    workload: 'about_right',
    answers: {
      questions: [
        { id: 'q-1', label: 'Were you on call?', type: 'yes_no', answer: true },
      ],
      goals: [],
    },
    recipientName: 'Amaka Obi',
    isLate: false,
  },
  absence: null,
  teamReport: null,
  goals: {
    cycle: { name: 'Q1 2027 OKR', framework: 'okr' },
    goals: [
      {
        id: 'g-1',
        title: 'Publish the hand-off checklist',
        status: 'approved',
        progress: 55,
      },
      {
        id: 'g-2',
        title: 'Document the design token rules',
        status: 'returned',
        progress: 0,
      },
    ],
  },
}

describe('ReportDetail', () => {
  it('shows the report, goals, details and the manager comment', () => {
    mocks.useReportDetail.mockReturnValue({ detail, isLoading: false })
    at('/r/s-1?week=2026-11-23', '/r/:staffId', <ReportDetail />)

    expect(mocks.useReportDetail).toHaveBeenCalledWith(
      'o-1',
      's-1',
      '2026-11-23',
    )
    expect(
      screen.getByText('Ifeoma Nnadi, week of 23 to 29 Nov 2026'),
    ).toBeTruthy()
    expect(
      screen.getByText('This view is recorded in the access log.'),
    ).toBeTruthy()
    expect(screen.getByText('Finished the hand-off checklist')).toBeTruthy()
    expect(screen.getByText('Were you on call?')).toBeTruthy()
    expect(screen.getByText('Yes')).toBeTruthy()
    expect(screen.getByText('Changes asked for')).toBeTruthy()
    expect(screen.getByText('Team member')).toBeTruthy()
    expect(screen.getByText('Visible to Ifeoma')).toBeTruthy()
    expect(screen.getByText('Good progress. Share the checklist.')).toBeTruthy()
  })

  it('explains a week with no report sent yet', () => {
    mocks.useReportDetail.mockReturnValue({
      detail: { ...detail, status: 'not_started', report: null },
      isLoading: false,
    })
    at('/r/s-1', '/r/:staffId', <ReportDetail />)
    expect(screen.getByText('Ifeoma has not started this report.')).toBeTruthy()
    expect(screen.queryByText('Manager comment')).toBeNull()
  })
})

const settings: Settings = {
  dueWeekday: 5,
  cutoffTime: '17:00',
  firstReminderEnabled: true,
  firstReminderWeekday: 4,
  firstReminderTime: '15:00',
  secondReminderEnabled: true,
  secondReminderTime: '14:00',
  lateNoticeEnabled: true,
  allowNoReport: true,
  noReportReasons: ['annual_leave', 'sick_leave', 'public_holiday', 'other'],
}

describe('ReportSettings', () => {
  it('describes the reminders and saves a change', async () => {
    const mutate = vi.fn()
    mocks.useReportSettings.mockReturnValue({
      settings,
      isLoading: false,
      mutate,
    })
    mocks.saveReportSettings.mockImplementation((_org, next) =>
      Promise.resolve(next),
    )
    at('/s', '/s', <ReportSettings />)

    expect(
      screen.getByText('Thursday at 3:00 pm, to people who have not sent.'),
    ).toBeTruthy()
    expect(
      screen.getByText('Friday at 2:00 pm, to people who have not sent.'),
    ).toBeTruthy()

    fireEvent.click(
      screen.getByRole('switch', {
        name: 'Second reminder before the cut-off',
      }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }))
    await waitFor(() =>
      expect(mocks.saveReportSettings).toHaveBeenCalledWith(
        'o-1',
        expect.objectContaining({ secondReminderEnabled: false }),
      ),
    )
    expect(mutate).toHaveBeenCalled()
  })

  it('needs at least one reason when no report weeks are allowed', () => {
    mocks.useReportSettings.mockReturnValue({
      settings: { ...settings, noReportReasons: ['other'] },
      isLoading: false,
      mutate: vi.fn(),
    })
    at('/s', '/s', <ReportSettings />)
    const reasons = screen.getByRole('group', { name: 'Reasons offered' })
    fireEvent.click(
      within(reasons).getByRole('button', { name: 'Other, with a note' }),
    )
    expect(screen.getByText('Choose at least one reason.')).toBeTruthy()
    expect(
      (
        screen.getByRole('button', {
          name: 'Save settings',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true)
  })
})

const sets: QuestionSets = {
  core: [
    { id: 'did', label: 'What did you finish this week?', type: 'text' },
    { id: 'blocked', label: 'Anything blocking you?', type: 'text' },
    { id: 'nextWeek', label: 'What will you do next week?', type: 'text' },
    { id: 'workload', label: 'How was your workload?', type: 'choice' },
  ],
  departments: [
    {
      departmentId: 'd-1',
      name: 'Engineering',
      people: 3,
      custom: true,
      startsOn: null,
      updatedByName: 'Halima Bello',
      questions: [
        {
          id: 'q-1',
          label: 'Were you on call this week?',
          type: 'yes_no',
          hint: null,
          choices: [],
        },
      ],
    },
  ],
  everyoneElse: {
    departmentId: null,
    name: 'Everyone else',
    people: 4,
    custom: false,
    startsOn: null,
    updatedByName: null,
    questions: [],
  },
  nextWeek: '2026-11-30',
}

describe('ReportQuestions', () => {
  it('adds a list question to a department and saves it', async () => {
    mocks.useQuestionSets.mockReturnValue({
      sets,
      isLoading: false,
      mutate: vi.fn(),
    })
    mocks.saveQuestionSet.mockResolvedValue(sets.departments[0])
    at('/q', '/q', <ReportQuestions />)

    expect(screen.getByText('Engineering weekly report')).toBeTruthy()
    expect(screen.getAllByText('Locked')).toHaveLength(4)
    expect(screen.getByText('3 people, Custom, 1 question')).toBeTruthy()
    expect(screen.getByText('4 people, Default questions')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Add a question' }))
    fireEvent.change(screen.getByLabelText('Question'), {
      target: { value: 'Which squad were you in?' },
    })
    const type = screen.getByRole('group', { name: 'Answer type' })
    fireEvent.click(
      within(type).getByRole('button', { name: 'List of choices' }),
    )
    const save = screen.getByRole('button', { name: 'Save question' })
    expect((save as HTMLButtonElement).disabled).toBe(true)
    const choices = screen.getByRole('textbox', { name: 'Choices' })
    fireEvent.change(choices, { target: { value: 'Payments' } })
    fireEvent.keyDown(choices, { key: 'Enter' })
    fireEvent.change(choices, { target: { value: 'Growth' } })
    fireEvent.keyDown(choices, { key: 'Enter' })
    fireEvent.click(save)

    fireEvent.click(screen.getByRole('button', { name: 'Save questions' }))
    await waitFor(() =>
      expect(mocks.saveQuestionSet).toHaveBeenCalledWith('o-1', 'd-1', [
        sets.departments[0]!.questions[0],
        {
          label: 'Which squad were you in?',
          type: 'choice',
          hint: null,
          choices: ['Payments', 'Growth'],
        },
      ]),
    )
  })

  it('removes a question and switches to the company default', () => {
    mocks.useQuestionSets.mockReturnValue({
      sets,
      isLoading: false,
      mutate: vi.fn(),
    })
    at('/q', '/q', <ReportQuestions />)
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(
      screen.getByText(
        'No questions yet. This department uses the default questions.',
      ),
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    expect(screen.getByText('Everyone else weekly report')).toBeTruthy()
  })
})

const whatsapp: WhatsappSettings = {
  connected: true,
  reachable: true,
  account: {
    displayPhone: '+234 800 000 0000',
    displayName: 'Kosana Tech Ltd People Team',
    nameStatus: 'APPROVED',
    messagingLimitTier: 'TIER_1K',
    qualityRating: 'GREEN',
    fallbackToEmail: true,
    connectedAt: '2026-11-02T09:00:00.000Z',
    connectedByName: 'Halima Bello',
  },
  templates: [
    {
      key: 'reportReminder',
      name: 'Weekly report reminder',
      when: 'Before the due day, to people who have not sent',
      language: 'English',
      status: 'APPROVED',
    },
    {
      key: 'goalApproval',
      name: 'Goal needs your approval',
      when: 'When a goal is waiting for a manager',
      language: 'English',
      status: 'PENDING',
    },
  ],
  consent: { agreed: 1031, notAgreed: 217, total: 1248 },
  deliveries: [
    {
      kind: 'report_week_reminder',
      label: 'Friday report reminder',
      sent: 1248,
      delivered: 1236,
      read: 1102,
      fellBack: 12,
      failed: 0,
    },
  ],
}

describe('ReminderChannels', () => {
  it('asks for the WhatsApp details when no number is connected', async () => {
    const mutate = vi.fn()
    mocks.useWhatsapp.mockReturnValue({
      whatsapp: { ...whatsapp, connected: false, account: null },
      isLoading: false,
      mutate,
    })
    mocks.connectWhatsapp.mockResolvedValue(whatsapp)
    at('/c', '/c', <ReminderChannels />)

    const connect = screen.getByRole('button', { name: 'Connect number' })
    expect((connect as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Phone number ID'), {
      target: { value: '111' },
    })
    fireEvent.change(screen.getByLabelText('Business account ID'), {
      target: { value: '222' },
    })
    fireEvent.change(screen.getByLabelText('Access token'), {
      target: { value: 'secret' },
    })
    fireEvent.click(connect)
    await waitFor(() =>
      expect(mocks.connectWhatsapp).toHaveBeenCalledWith('o-1', {
        phoneNumberId: '111',
        businessAccountId: '222',
        accessToken: 'secret',
      }),
    )
    expect(mutate).toHaveBeenCalledWith(whatsapp, { revalidate: false })
  })

  it('shows the number, templates, consent and deliveries, and saves the email fallback', async () => {
    const mutate = vi.fn()
    mocks.useWhatsapp.mockReturnValue({ whatsapp, isLoading: false, mutate })
    mocks.updateWhatsapp.mockResolvedValue(whatsapp)
    at('/c', '/c', <ReminderChannels />)

    expect(screen.getByText('+234 800 000 0000')).toBeTruthy()
    expect(screen.getByText('1,000 messages a day')).toBeTruthy()
    expect(screen.getByText('In review')).toBeTruthy()
    expect(screen.getByText('1,031 of 1,248')).toBeTruthy()
    expect(screen.getByText('217 people')).toBeTruthy()
    expect(screen.getByText('Friday report reminder')).toBeTruthy()
    expect(screen.getByText('1,102')).toBeTruthy()

    const save = screen.getByRole('button', { name: 'Save changes' })
    expect((save as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(
      screen.getByRole('switch', { name: 'Send by email when WhatsApp fails' }),
    )
    fireEvent.click(save)
    await waitFor(() =>
      expect(mocks.updateWhatsapp).toHaveBeenCalledWith('o-1', false),
    )
  })
})
