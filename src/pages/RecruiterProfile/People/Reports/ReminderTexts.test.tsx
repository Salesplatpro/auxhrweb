import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ReminderTexts as Texts } from '@/features/people/reportTypes'

import { ReminderTexts } from './ReminderTexts'

const mocks = vi.hoisted(() => ({
  useReminderTexts: vi.fn(),
  saveReminderText: vi.fn(),
  mutate: vi.fn(),
}))

vi.mock('@/features/people/hooks/useReports', () => ({
  useReminderTexts: mocks.useReminderTexts,
}))
vi.mock('@/features/people/services/reportService', () => ({
  saveReminderText: mocks.saveReminderText,
}))
vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: vi.fn() }))

const texts: Texts = {
  defaultText: 'Your report for the week of {week} is due on {due}.',
  placeholders: ['name', 'week', 'due'],
  company: 'Hi {name}, your report is due {due}.',
  departments: [{ id: 'd-1', name: 'Operations', text: null }],
}

describe('ReminderTexts', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.useReminderTexts.mockReturnValue({
      texts,
      isLoading: false,
      hasError: false,
      mutate: mocks.mutate,
    })
  })

  it('says the text changes the email only, and saves a department line', async () => {
    mocks.saveReminderText.mockResolvedValue(texts)
    render(
      <MemoryRouter>
        <ReminderTexts />
      </MemoryRouter>,
    )
    expect(screen.getByText(/so this text changes the email only/)).toBeTruthy()
    const operations = screen.getByLabelText(
      'Operations',
    ) as HTMLTextAreaElement
    expect(operations.placeholder).toBe(texts.company)
    fireEvent.change(operations, {
      target: { value: '{name}, Operations closes reports {due}.' },
    })
    fireEvent.click(screen.getAllByRole('button', { name: 'Save' })[1]!)
    await waitFor(() =>
      expect(mocks.saveReminderText).toHaveBeenCalledWith(
        'o-1',
        'd-1',
        '{name}, Operations closes reports {due}.',
      ),
    )
  })
})
