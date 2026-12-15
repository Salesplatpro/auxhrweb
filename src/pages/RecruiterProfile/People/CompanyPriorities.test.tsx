import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  CompanyPrioritiesState,
  CompanyPriority,
} from '@/features/people/companyPriorityTypes'

import { CompanyPriorities } from './CompanyPriorities'

const mocks = vi.hoisted(() => ({
  state: null as unknown,
  mutate: vi.fn(),
  share: vi.fn(),
  save: vi.fn(),
  upload: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/hooks/useCompanyPriorities', () => ({
  useCompanyPriorities: () => ({
    state: mocks.state,
    isLoading: false,
    hasError: false,
    mutate: mocks.mutate,
  }),
  shareCompanyPriorities: mocks.share,
}))
vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/services/companyPriorityService', () => ({
  saveCompanyPriorities: mocks.save,
  uploadCompanyDocument: mocks.upload,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const priority = (
  id: string,
  title: string,
  extra: Partial<CompanyPriority> = {},
): CompanyPriority => ({
  id,
  title,
  status: 'proposed',
  included: true,
  aiGenerated: true,
  edited: false,
  source: { documentId: 'd-1', name: 'Strategy 2026.pdf', location: 'page 4' },
  addedByName: null,
  decidedByName: null,
  decidedAt: null,
  ...extra,
})

const state = (
  extra: Partial<CompanyPrioritiesState> = {},
): CompanyPrioritiesState => ({
  canManage: true,
  version: 4,
  documents: [
    {
      id: 'd-1',
      fileName: 'Strategy 2026.pdf',
      fileSize: 2.4 * 1024 * 1024,
      mimeType: 'application/pdf',
      documentType: 'strategy',
      addedByName: 'Halima Bello',
      createdAt: '2026-11-12T10:00:00Z',
    },
  ],
  priorities: [
    priority('p-1', 'Reach 120 paying customers by June 2027.'),
    priority('p-2', 'Keep staff turnover below 10%.', {
      source: { documentId: 'd-1', name: 'Strategy 2026.pdf', location: null },
    }),
    priority('p-3', 'Open an office in Abuja.', {
      aiGenerated: false,
      source: null,
      addedByName: 'Tunde Bakare',
    }),
  ],
  ...extra,
})

const show = () =>
  render(
    <MemoryRouter>
      <CompanyPriorities />
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  mocks.share.mockResolvedValue(undefined)
})

describe('CompanyPriorities', () => {
  it('shows each document read and where every priority came from', () => {
    mocks.state = state()
    show()
    expect(screen.getByText('1 file read')).toBeTruthy()
    expect(screen.getByText('2.4 MB')).toBeTruthy()
    expect(screen.getByText('PDF')).toBeTruthy()
    expect(screen.getByText('From Strategy 2026.pdf, page 4')).toBeTruthy()
    expect(screen.getByText('From Strategy 2026.pdf')).toBeTruthy()
    expect(screen.getByText('Added by Tunde Bakare')).toBeTruthy()
    expect(
      screen.getByText('3 of 3 priorities will be used for company goals.'),
    ).toBeTruthy()
  })

  it('confirms with the ticks, edits and new priorities on screen', async () => {
    mocks.state = state()
    mocks.save.mockResolvedValue(state({ version: 5 }))
    show()

    fireEvent.click(screen.getByLabelText('Keep staff turnover below 10%.'))
    expect(
      screen.getByText('2 of 3 priorities will be used for company goals.'),
    ).toBeTruthy()

    fireEvent.click(screen.getAllByText('Edit')[0]!)
    fireEvent.change(
      screen.getByDisplayValue('Reach 120 paying customers by June 2027.'),
      {
        target: { value: 'Reach 150 paying customers by June 2027.' },
      },
    )
    fireEvent.click(screen.getByText('Done'))

    fireEvent.click(screen.getByText('+ Add a priority'))
    fireEvent.change(
      screen.getByPlaceholderText('Write the priority as one sentence'),
      { target: { value: 'Hire 12 engineers.' } },
    )
    fireEvent.click(screen.getByText('Done'))

    fireEvent.click(screen.getByRole('button', { name: 'Confirm priorities' }))
    await waitFor(() =>
      expect(mocks.save).toHaveBeenCalledWith('o-1', {
        version: 4,
        confirm: true,
        priorities: [
          {
            id: 'p-1',
            title: 'Reach 150 paying customers by June 2027.',
            included: true,
          },
          {
            id: 'p-2',
            title: 'Keep staff turnover below 10%.',
            included: false,
          },
          { id: 'p-3', title: 'Open an office in Abuja.', included: true },
          { id: null, title: 'Hire 12 engineers.', included: true },
        ],
      }),
    )
    expect(mocks.share).toHaveBeenCalledWith('o-1', state({ version: 5 }))
  })

  it('saves a draft without confirming and drops an empty new priority', async () => {
    mocks.state = state()
    mocks.save.mockResolvedValue(state({ version: 5 }))
    show()

    fireEvent.click(screen.getByText('+ Add a priority'))
    fireEvent.click(screen.getByText('Cancel'))
    fireEvent.click(screen.getByText('Save draft'))

    await waitFor(() =>
      expect(mocks.save).toHaveBeenCalledWith(
        'o-1',
        expect.objectContaining({ confirm: false, version: 4 }),
      ),
    )
    expect(mocks.save.mock.calls[0]![1].priorities).toHaveLength(3)
    expect(mocks.notify).toHaveBeenCalledWith('success', 'Draft saved.')
  })

  it('will not confirm when every priority is unticked', () => {
    mocks.state = state({
      priorities: [
        priority('p-1', 'Reach 120 paying customers.', { included: false }),
      ],
    })
    show()
    expect(
      (
        screen.getByRole('button', {
          name: 'Confirm priorities',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true)
  })

  it('saves unsaved changes before reading another document', async () => {
    mocks.state = state()
    mocks.save.mockResolvedValue(state({ version: 5 }))
    mocks.upload.mockResolvedValue(state({ version: 6 }))
    show()

    fireEvent.click(screen.getByLabelText('Keep staff turnover below 10%.'))
    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement
    const file = new File(['x'], 'Sales plan 2027.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    fireEvent.change(input, { target: { files: [file] } })

    await waitFor(() => expect(mocks.upload).toHaveBeenCalledWith('o-1', file))
    expect(mocks.save).toHaveBeenCalledWith(
      'o-1',
      expect.objectContaining({ confirm: false }),
    )
    expect(mocks.save.mock.invocationCallOrder[0]!).toBeLessThan(
      mocks.upload.mock.invocationCallOrder[0]!,
    )
  })

  it('refuses a file type it cannot read', () => {
    mocks.state = state()
    show()
    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement
    fireEvent.change(input, {
      target: { files: [new File(['x'], 'notes.txt', { type: 'text/plain' })] },
    })
    expect(mocks.upload).not.toHaveBeenCalled()
  })
})
