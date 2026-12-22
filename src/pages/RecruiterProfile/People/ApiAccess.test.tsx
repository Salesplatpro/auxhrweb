import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ApiAccessView } from '@/features/people/apiAccessTypes'

import { ApiAccess } from './ApiAccess'

const mocks = vi.hoisted(() => ({
  fetchApiAccess: vi.fn(),
  createApiKey: vi.fn(),
  revokeApiKey: vi.fn(),
  addWebhook: vi.fn(),
  removeWebhook: vi.fn(),
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/services/apiAccessService', async (original) => ({
  ...(await original<object>()),
  ...mocks,
}))

const view: ApiAccessView = {
  keys: [
    {
      id: 'k-1',
      name: 'Payroll link',
      scopes: ['people', 'departments'],
      scopeLabel: 'Read people and departments',
      keyPrefix: 'auxhr_key_ab12',
      lastUsedAt: null,
      status: 'active',
    },
    {
      id: 'k-2',
      name: 'Old import test',
      scopes: ['people'],
      scopeLabel: 'Read people',
      keyPrefix: 'auxhr_key_cd34',
      lastUsedAt: null,
      status: 'revoked',
    },
  ],
  webhooks: [
    {
      id: 'w-1',
      event: 'report_late',
      eventLabel: 'Report late',
      url: 'https://hr.example.com/late',
      lastStatus: 'retrying',
      lastDeliveryAt: '2026-12-22T07:00:00.000Z',
    },
  ],
  scopes: [
    { key: 'people', label: 'Read people' },
    { key: 'departments', label: 'Read departments' },
    { key: 'department_totals', label: 'Read department totals' },
  ],
  limits: { keys: 20 },
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <SWRConfig value={{ provider: () => new Map() }}>
        <ApiAccess />
      </SWRConfig>
    </MemoryRouter>,
  )

describe('ApiAccess', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchApiAccess.mockResolvedValue(view)
    mocks.createApiKey.mockResolvedValue({ key: 'auxhr_key_secret', view })
    mocks.revokeApiKey.mockResolvedValue(view)
    mocks.addWebhook.mockResolvedValue({
      secret: 'whsec_secret',
      webhook: view.webhooks[0],
    })
    mocks.removeWebhook.mockResolvedValue({})
  })

  it('lists keys with their scope and status, and webhooks with the last delivery', async () => {
    renderPage()
    await screen.findByText('Payroll link')
    expect(screen.getByText('Read people and departments')).toBeTruthy()
    expect(screen.getByText('Revoked')).toBeTruthy()
    expect(screen.getByText('https://hr.example.com/late')).toBeTruthy()
    expect(screen.getByText('Failed, retrying')).toBeTruthy()
    expect(screen.getByText(/cannot read pay, ratings/i)).toBeTruthy()
  })

  it('creates a key with the chosen scope and shows it once', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Create a key' }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText('Name'), {
      target: { value: 'Board dashboard' },
    })
    fireEvent.click(within(dialog).getByLabelText('Read department totals'))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create key' }))
    await waitFor(() =>
      expect(mocks.createApiKey).toHaveBeenCalledWith('o-1', {
        name: 'Board dashboard',
        scopes: ['department_totals'],
      }),
    )
    await screen.findByText('auxhr_key_secret')
  })

  it('will not create a key without a scope', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Create a key' }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText('Name'), {
      target: { value: 'x' },
    })
    const confirm = within(dialog).getByRole('button', { name: 'Create key' })
    expect((confirm as HTMLButtonElement).disabled).toBe(true)
  })

  it('revokes a key after asking', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Revoke' }))
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Revoke',
      }),
    )
    await waitFor(() =>
      expect(mocks.revokeApiKey).toHaveBeenCalledWith('o-1', 'k-1'),
    )
  })

  it('adds a webhook and shows its secret once', async () => {
    renderPage()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Add a webhook' }),
    )
    const dialog = await screen.findByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText('Address'), {
      target: { value: 'https://hr.example.com/go' },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add webhook' }))
    await waitFor(() =>
      expect(mocks.addWebhook).toHaveBeenCalledWith('o-1', {
        event: 'goal_approved',
        url: 'https://hr.example.com/go',
      }),
    )
    await screen.findByText('whsec_secret')
  })
})
