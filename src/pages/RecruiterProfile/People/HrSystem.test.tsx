import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { HrDifference, HrSystemView } from '@/features/people/types'

import { HrSystem } from './HrSystem'

const mocks = vi.hoisted(() => ({
  fetchHrSystem: vi.fn(),
  fetchHrDifferences: vi.fn(),
  connectHrSystem: vi.fn(),
  saveRecordsMode: vi.fn(),
  decideHrDifference: vi.fn(),
  disconnectHrSystem: vi.fn(),
  testHrSystem: vi.fn(),
}))

vi.mock('@/features/people/services/hrSystemService', () => ({
  hrSystemKey: (orgId: string) => `hr/${orgId}`,
  hrDifferencesKey: (orgId: string) => `hr/${orgId}/differences`,
  ...mocks,
}))
vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: vi.fn() }))

const view = (overrides: Partial<HrSystemView> = {}): HrSystemView => ({
  mode: 'auxhr',
  syncHours: 6,
  bringsIn: 'People and reporting lines',
  systems: [
    {
      provider: 'bamboohr',
      label: 'BambooHR',
      connectFields: [
        { key: 'companyDomain', label: 'Company domain' },
        { key: 'apiKey', label: 'API key', secret: true },
      ],
    },
    { provider: 'workday', label: 'Workday', connectFields: [] },
  ],
  connection: null,
  openDifferences: 0,
  lastUpload: null,
  ...overrides,
})

const difference: HrDifference = {
  id: 'd-1',
  staffId: 's-1',
  staffName: 'Ada Obi',
  field: 'jobTitle',
  auxhrValue: 'Analyst',
  hrValue: 'Senior Analyst',
  createdAt: '2026-12-21T09:00:00Z',
}

const show = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter>
        <HrSystem />
      </MemoryRouter>
    </SWRConfig>,
  )

describe('HrSystem', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('connects BambooHR with the key in a password field and saves the HR system as the record', async () => {
    mocks.fetchHrSystem.mockResolvedValue(view())
    mocks.connectHrSystem.mockResolvedValue(
      view({
        connection: {
          provider: 'bamboohr',
          settings: { companyDomain: 'acme' },
          status: 'connected',
          lastSyncedAt: null,
          lastError: null,
          lastSummary: null,
        },
      }),
    )
    mocks.saveRecordsMode.mockResolvedValue(view({ mode: 'hr_system' }))
    show()
    fireEvent.click(
      (await screen.findAllByRole('button', { name: 'Connect' }))[0]!,
    )
    expect((screen.getByLabelText('API key') as HTMLInputElement).type).toBe(
      'password',
    )
    fireEvent.change(screen.getByLabelText('Company domain'), {
      target: { value: 'acme' },
    })
    fireEvent.change(screen.getByLabelText('API key'), {
      target: { value: 'secret' },
    })
    fireEvent.click(screen.getAllByRole('button', { name: 'Connect' }).at(-1)!)
    await waitFor(() =>
      expect(mocks.connectHrSystem).toHaveBeenCalledWith('o-1', 'bamboohr', {
        companyDomain: 'acme',
        apiKey: 'secret',
      }),
    )
    expect(await screen.findByText('Connected')).toBeTruthy()

    fireEvent.click(screen.getByLabelText(/Connect my existing HR system/))
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() =>
      expect(mocks.saveRecordsMode).toHaveBeenCalledWith('o-1', 'hr_system'),
    )
  })

  it('lets HR use the HR system value for a difference', async () => {
    mocks.fetchHrSystem.mockResolvedValue(
      view({ mode: 'hr_system', openDifferences: 1 }),
    )
    mocks.fetchHrDifferences.mockResolvedValue([difference])
    mocks.decideHrDifference.mockResolvedValue([])
    show()
    expect(
      await screen.findByText('1 differences wait for you to decide.'),
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Review' }))
    expect(await screen.findByText('Senior Analyst')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Use HR system' }))
    await waitFor(() =>
      expect(mocks.decideHrDifference).toHaveBeenCalledWith(
        'o-1',
        'd-1',
        'apply',
      ),
    )
    expect(await screen.findByText('Nothing to decide')).toBeTruthy()
  })
})
