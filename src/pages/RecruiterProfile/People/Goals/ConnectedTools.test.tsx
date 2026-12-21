import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ConnectedTools as Data } from '@/features/people/goalTypes'

import { ConnectedTools } from './ConnectedTools'

const mocks = vi.hoisted(() => ({
  fetchConnectedTools: vi.fn(),
  connectTool: vi.fn(),
  disconnectTool: vi.fn(),
  sendSupportRequest: vi.fn(),
}))

vi.mock('@/features/people/services/goalService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchConnectedTools: mocks.fetchConnectedTools,
  connectTool: mocks.connectTool,
  disconnectTool: mocks.disconnectTool,
}))
vi.mock('@/features/support/services/supportService', () => ({
  sendSupportRequest: mocks.sendSupportRequest,
}))
vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: vi.fn() }))

const data: Data = {
  refreshHours: 6,
  tools: [
    {
      provider: 'datadog',
      label: 'Datadog',
      usedFor: 'API response time, uptime',
      connectFields: [
        { key: 'site', label: 'Datadog site', options: ['datadoghq.com'] },
        { key: 'apiKey', label: 'API key', secret: true },
      ],
      status: 'failing',
      settings: { site: 'datadoghq.com' },
      keyResults: 9,
      lastSyncedAt: null,
      lastError: 'Datadog answered with an error (502)',
    },
    {
      provider: 'jira',
      label: 'Jira',
      usedFor: 'Tickets closed, bugs fixed in time',
      connectFields: [
        { key: 'site', label: 'Jira site', hint: 'yourcompany' },
        { key: 'apiToken', label: 'API token', secret: true },
      ],
      status: 'not_connected',
      settings: {},
      keyResults: 0,
      lastSyncedAt: null,
      lastError: null,
    },
  ],
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <ConnectedTools />
      </SWRConfig>
    </MemoryRouter>,
  )

describe('ConnectedTools', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchConnectedTools.mockResolvedValue(data)
  })

  it('lists each tool with its status, problem and the fixed rules', async () => {
    renderPage()
    expect(await screen.findByText('Not answering')).toBeTruthy()
    expect(
      screen.getByText('Datadog answered with an error (502)'),
    ).toBeTruthy()
    expect(screen.getByText('Not connected')).toBeTruthy()
    expect(screen.getByText('9')).toBeTruthy()
    expect(screen.getByText('6 hours')).toBeTruthy()
  })

  it('connects a tool with its key in a password field', async () => {
    mocks.connectTool.mockResolvedValue(data)
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Connect' }))
    const token = screen.getByLabelText('API token') as HTMLInputElement
    expect(token.type).toBe('password')
    fireEvent.change(screen.getByLabelText('Jira site'), {
      target: { value: 'acme' },
    })
    fireEvent.change(token, { target: { value: 'secret-token' } })
    fireEvent.click(screen.getAllByRole('button', { name: 'Connect' }).at(-1)!)
    await waitFor(() =>
      expect(mocks.connectTool).toHaveBeenCalledWith('o-1', 'jira', {
        site: 'acme',
        apiToken: 'secret-token',
      }),
    )
  })

  it('sends a tool request to the support inbox', async () => {
    mocks.sendSupportRequest.mockResolvedValue({})
    renderPage()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Request a tool' }),
    )
    fireEvent.change(
      screen.getByLabelText('Which tool, and which numbers should it give?'),
      { target: { value: 'Linear, issues closed' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }))
    await waitFor(() =>
      expect(mocks.sendSupportRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Connected tools request: Linear, issues closed',
          topic: 'idea',
        }),
      ),
    )
  })
})
