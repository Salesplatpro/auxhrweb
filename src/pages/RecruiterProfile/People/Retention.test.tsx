import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { RetentionView } from '@/features/people/retentionTypes'

import { Retention } from './Retention'

const mocks = vi.hoisted(() => ({
  fetchRetention: vi.fn(),
  saveRetention: vi.fn(),
  setLegalReview: vi.fn(),
  previewRetention: vi.fn(),
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/services/retentionService', async (original) => ({
  ...(await original<object>()),
  ...mocks,
}))

const ALL = ['delete', 'archive_then_delete', 'keep'] as const

const view = (patch: Partial<RetentionView> = {}): RetentionView => ({
  organization: { id: 'o-1', name: 'Kosana Tech' },
  isOwner: true,
  archiveHoldYears: 1,
  legalReview: { reviewed: false, at: null, by: null },
  rules: [
    {
      kind: 'weekly_reports',
      label: 'Weekly reports',
      years: 2,
      action: 'delete',
      legalBasis: 'Managing performance',
      actions: [...ALL],
      saved: false,
    },
    {
      kind: 'access_log',
      label: 'Access log',
      years: 7,
      action: 'keep',
      legalBasis: 'Security and audit',
      actions: ['delete', 'keep'],
      saved: true,
    },
  ],
  ...patch,
})

const renderPage = () =>
  render(
    <MemoryRouter>
      <SWRConfig value={{ provider: () => new Map() }}>
        <Retention />
      </SWRConfig>
    </MemoryRouter>,
  )

describe('Retention', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchRetention.mockResolvedValue(view())
    mocks.saveRetention.mockResolvedValue(view())
    mocks.setLegalReview.mockResolvedValue(view())
  })

  it('shows what is in force and what is only a suggestion', async () => {
    renderPage()
    await screen.findByText('Retention rules, Kosana Tech')
    expect(screen.getByText('In force')).toBeTruthy()
    expect(screen.getByLabelText('Use this rule')).toBeTruthy()
    expect(screen.getByText('Pending')).toBeTruthy()
  })

  it('saves only the rules the owner chose to use', async () => {
    renderPage()
    fireEvent.click(await screen.findByLabelText('Use this rule'))
    fireEvent.click(screen.getByRole('button', { name: 'Save rules' }))
    await waitFor(() =>
      expect(mocks.saveRetention).toHaveBeenCalledWith('o-1', [
        {
          kind: 'weekly_reports',
          years: 2,
          action: 'delete',
          legalBasis: 'Managing performance',
        },
        {
          kind: 'access_log',
          years: 7,
          action: 'keep',
          legalBasis: 'Security and audit',
        },
      ]),
    )
  })

  it('lets HR read the rules but not change them', async () => {
    mocks.fetchRetention.mockResolvedValue(view({ isOwner: false }))
    renderPage()
    await screen.findByText('Not set, nothing removed')
    expect(screen.queryByRole('button', { name: 'Save rules' })).toBeNull()
    expect(screen.queryByLabelText('Use this rule')).toBeNull()
    expect(
      screen.queryByRole('button', { name: 'Mark review done' }),
    ).toBeNull()
  })

  it('marks the legal review done and says who did', async () => {
    mocks.setLegalReview.mockResolvedValue(
      view({
        legalReview: {
          reviewed: true,
          at: '2026-12-22T09:00:00.000Z',
          by: 'Philip Kosana',
        },
      }),
    )
    renderPage()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Mark review done' }),
    )
    await screen.findByText(/Marked done by Philip Kosana/)
    expect(mocks.setLegalReview).toHaveBeenCalledWith('o-1', true)
    expect(screen.getByText('Reviewed')).toBeTruthy()
  })

  it('counts what the rules would remove without removing it', async () => {
    mocks.previewRetention.mockResolvedValue({
      dryRun: true,
      records: { weekly_reports: 12, access_log: 0 },
      archiveExpired: 3,
      webhookDeliveries: 40,
    })
    renderPage()
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Check what would be removed',
      }),
    )
    await screen.findByText('Weekly reports: 12 to remove')
    expect(screen.getByText('Archived copies past their hold: 3')).toBeTruthy()
  })
})
