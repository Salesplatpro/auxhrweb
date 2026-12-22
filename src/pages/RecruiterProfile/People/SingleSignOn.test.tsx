import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { SsoView } from '@/features/people/ssoTypes'

import { SingleSignOn } from './SingleSignOn'

const mocks = vi.hoisted(() => ({
  fetchSso: vi.fn(),
  saveSso: vi.fn(),
  addSsoDomain: vi.fn(),
  verifySsoDomain: vi.fn(),
  removeSsoDomain: vi.fn(),
  startSsoTest: vi.fn(),
  createDirectoryToken: vi.fn(),
  removeDirectoryToken: vi.fn(),
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/services/ssoService', async (original) => ({
  ...(await original<object>()),
  ...mocks,
}))

const view: SsoView = {
  protocol: 'oidc',
  provider: 'entra',
  enabled: false,
  passwordSignIn: true,
  blockOutsideDomain: true,
  allowedOutside: [],
  testedAt: null,
  oidc: {
    issuer: 'https://login.idp.test/t/v2.0',
    clientId: 'c-1',
    hasSecret: true,
  },
  saml: { entryPoint: '', idpIssuer: '', hasCertificate: false },
  serviceProvider: {
    entityId: 'https://api.test/v1/auth/sso/saml/o-1',
    acsUrl: 'https://api.test/v1/auth/sso/saml/acs',
    redirectUri: 'https://api.test/v1/auth/sso/oidc/callback',
  },
  domains: [
    {
      id: 'd-1',
      domain: 'acme.test',
      verified: false,
      recordName: '_auxhr.acme.test',
      recordValue: 'auxhr-verify=abc',
    },
  ],
  directory: {
    connected: false,
    tokenCreatedAt: null,
    baseUrl: null,
    people: 0,
    waiting: 0,
    lastSyncedAt: null,
    lastSummary: null,
    differences: 0,
  },
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <SWRConfig value={{ provider: () => new Map() }}>
        <SingleSignOn />
      </SWRConfig>
    </MemoryRouter>,
  )

describe('SingleSignOn', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchSso.mockResolvedValue(view)
    mocks.saveSso.mockResolvedValue(view)
    mocks.addSsoDomain.mockResolvedValue(view)
    mocks.verifySsoDomain.mockResolvedValue(view)
    mocks.removeSsoDomain.mockResolvedValue(view)
    mocks.startSsoTest.mockResolvedValue({ redirectUrl: 'https://idp.test/go' })
    mocks.createDirectoryToken.mockResolvedValue({
      token: 'auxhr_scim_secret',
      view: { ...view, directory: { ...view.directory, connected: true } },
    })
  })

  it('shows the state and the addresses to give the identity provider', async () => {
    renderPage()
    expect(
      (await screen.findAllByText('Not connected')).length,
    ).toBeGreaterThan(0)
    expect(
      screen.getByText('https://api.test/v1/auth/sso/oidc/callback'),
    ).toBeTruthy()
    expect(screen.getByText('Waiting for DNS record')).toBeTruthy()
    expect(screen.getByText('auxhr-verify=abc')).toBeTruthy()
  })

  it('saves a change without sending the saved client secret back', async () => {
    renderPage()
    fireEvent.change(await screen.findByLabelText('Client ID'), {
      target: { value: 'c-2' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(mocks.saveSso).toHaveBeenCalled())
    const [, input] = mocks.saveSso.mock.calls[0]!
    expect(input.oidc).toEqual({
      issuer: 'https://login.idp.test/t/v2.0',
      clientId: 'c-2',
    })
  })

  it('will not start a test with unsaved changes', async () => {
    renderPage()
    const test = await screen.findByRole('button', { name: 'Test sign-in' })
    expect((test as HTMLButtonElement).disabled).toBe(false)
    fireEvent.change(screen.getByLabelText('Client ID'), {
      target: { value: 'c-2' },
    })
    expect((test as HTMLButtonElement).disabled).toBe(true)
  })

  it('adds a domain and checks it', async () => {
    renderPage()
    fireEvent.change(await screen.findByLabelText('Domain'), {
      target: { value: 'acme.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add domain' }))
    await waitFor(() =>
      expect(mocks.addSsoDomain).toHaveBeenCalledWith('o-1', 'acme.com'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Check now' }))
    await waitFor(() =>
      expect(mocks.verifySsoDomain).toHaveBeenCalledWith('o-1', 'd-1'),
    )
  })

  it('shows the directory token once', async () => {
    renderPage()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Create directory token' }),
    )
    await screen.findByText('auxhr_scim_secret')
    expect(screen.getByText('Copy this token now')).toBeTruthy()
  })
})
