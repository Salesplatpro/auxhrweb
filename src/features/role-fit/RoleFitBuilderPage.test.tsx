import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { RoleFitBuilderPage } from './RoleFitBuilderPage'
import type { RoleFitQuestion, RoleFitTest } from './types'

const service = vi.hoisted(() => ({
  fetchRoleFitTest: vi.fn(),
  saveRoleFitSettings: vi.fn(),
  draftRoleFitQuestions: vi.fn(),
  addRoleFitQuestion: vi.fn(),
  updateRoleFitQuestion: vi.fn(),
  deleteRoleFitQuestion: vi.fn(),
  replaceRoleFitQuestion: vi.fn(),
  fetchRoleFitPreview: vi.fn(),
  publishRoleFitTest: vi.fn(),
}))
const { notifyMock } = vi.hoisted(() => ({ notifyMock: vi.fn() }))

vi.mock('./roleFitService', () => ({
  ...service,
  roleFitKey: (jobId: string) => `/jobs/${jobId}/role-fit-test`,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: notifyMock }))

const question = (overrides: Partial<RoleFitQuestion>): RoleFitQuestion => ({
  id: 'q1',
  position: 1,
  skill: 'Forecasting',
  kind: 'multiple_choice',
  question: 'Which deal should you forecast?',
  options: ['A', 'B', 'C', 'D'],
  correctOption: 1,
  guide: null,
  minutes: 2,
  ...overrides,
})

const test: RoleFitTest = {
  id: 't1',
  jobId: 'job-1',
  roleName: 'Sales Manager',
  skills: ['Forecasting', 'Negotiation'],
  status: 'draft',
  passMark: 70,
  timeLimitMinutes: 35,
  randomOrder: true,
  retakesAllowed: false,
  publishedAt: '2026-12-01T10:00:00Z',
  live: true,
  questions: [
    question({}),
    question({
      id: 'q2',
      position: 2,
      skill: 'Negotiation',
      kind: 'short_answer',
      question: 'A buyer asks for 15 percent off.',
      options: [],
      correctOption: null,
      guide: 'Trades the discount for a longer contract.',
      minutes: 5,
    }),
  ],
}

const renderPage = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter initialEntries={['/jobs/job-1/role-fit-test']}>
        <Routes>
          <Route
            path="/jobs/:jobId/role-fit-test"
            element={<RoleFitBuilderPage />}
          />
        </Routes>
      </MemoryRouter>
    </SWRConfig>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  service.fetchRoleFitTest.mockResolvedValue(test)
})

describe('RoleFitBuilderPage', () => {
  it('lists the questions and warns that edits are not live yet', async () => {
    renderPage()
    const table = await screen.findByRole('table', { name: 'Questions' })
    expect(
      within(table).getByText('Which deal should you forecast?'),
    ).toBeTruthy()
    expect(within(table).getByText('Short answer')).toBeTruthy()
    expect(screen.getByText('2 questions, 7 minutes in total')).toBeTruthy()
    expect(screen.getByText(/Your changes are not live yet/)).toBeTruthy()
  })

  it('publishes the test', async () => {
    service.publishRoleFitTest.mockResolvedValue({
      ...test,
      status: 'published',
    })
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Publish test' }))
    await waitFor(() =>
      expect(service.publishRoleFitTest).toHaveBeenCalledWith('job-1'),
    )
    expect(
      await screen.findByRole('button', { name: 'Published' }),
    ).toBeTruthy()
  })

  it('drafts questions with AI and says how many were added', async () => {
    service.draftRoleFitQuestions.mockResolvedValue({
      ...test,
      questions: [...test.questions, question({ id: 'q3', position: 3 })],
    })
    renderPage()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Draft questions with AI' }),
    )
    await waitFor(() =>
      expect(notifyMock).toHaveBeenCalledWith(
        'success',
        expect.stringContaining('AuxHR drafted 1 questions'),
      ),
    )
  })

  it('saves an edited question', async () => {
    service.updateRoleFitQuestion.mockResolvedValue(test)
    renderPage()
    const table = await screen.findByRole('table', { name: 'Questions' })
    fireEvent.click(within(table).getAllByRole('button', { name: 'Edit' })[0]!)
    fireEvent.change(
      screen.getByDisplayValue('Which deal should you forecast?'),
      {
        target: { value: 'Which deal closes this quarter?' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save question' }))
    await waitFor(() =>
      expect(service.updateRoleFitQuestion).toHaveBeenCalledWith(
        'job-1',
        'q1',
        expect.objectContaining({
          question: 'Which deal closes this quarter?',
          correctOption: 1,
        }),
      ),
    )
  })

  it('does not save a new question until it is complete', async () => {
    renderPage()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Add a question' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save question' }))
    expect(await screen.findByText('Write the question.')).toBeTruthy()
    expect(service.addRoleFitQuestion).not.toHaveBeenCalled()
  })

  it('saves the scoring rules', async () => {
    service.saveRoleFitSettings.mockResolvedValue({ ...test, passMark: 80 })
    renderPage()
    fireEvent.change(await screen.findByDisplayValue('70'), {
      target: { value: '80' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save rules' }))
    await waitFor(() =>
      expect(service.saveRoleFitSettings).toHaveBeenCalledWith(
        'job-1',
        expect.objectContaining({ passMark: 80, timeLimitMinutes: 35 }),
      ),
    )
  })
})
