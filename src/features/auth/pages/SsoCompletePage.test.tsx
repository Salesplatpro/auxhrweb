import { render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAuthStore } from '../store/useAuthStore'
import { SsoCompletePage } from './SsoCompletePage'

const { fetchUserMock } = vi.hoisted(() => ({ fetchUserMock: vi.fn() }))

vi.mock('../services/ssoSignInService', () => ({
  fetchSignedInUser: fetchUserMock,
}))

const renderAt = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/sso/complete" element={<SsoCompletePage />} />
        <Route path="/talentDashboard" element={<p>Talent dashboard</p>} />
        <Route path="/login" element={<p>Login</p>} />
      </Routes>
    </MemoryRouter>,
  )

describe('SsoCompletePage', () => {
  beforeEach(() => {
    fetchUserMock.mockReset()
    useAuthStore.setState({ user: null, token: null, isLoggedIn: false })
    localStorage.clear()
    sessionStorage.clear()
  })

  it('signs in with the token from the address and removes it from the address', async () => {
    fetchUserMock.mockResolvedValue({
      id: 'u-1',
      userRole: 'talent',
      emailVerifiedAt: '2026-01-01',
    })
    renderAt('/sso/complete#token=jwt-123')

    await screen.findByText('Talent dashboard')
    expect(fetchUserMock).toHaveBeenCalledWith('jwt-123')
    expect(useAuthStore.getState()).toMatchObject({
      token: 'jwt-123',
      isLoggedIn: true,
    })
    expect(window.location.hash).toBe('')
  })

  it('shows the problem the identity provider or company gave', async () => {
    renderAt('/sso/complete?error=You%20have%20not%20been%20added%20to%20Acme')

    await screen.findByText('You have not been added to Acme')
    expect(fetchUserMock).not.toHaveBeenCalled()
    expect(useAuthStore.getState().isLoggedIn).toBe(false)
  })

  it('says so when there is no token', async () => {
    renderAt('/sso/complete')

    await screen.findByText(/sign-in link is not valid/)
    expect(fetchUserMock).not.toHaveBeenCalled()
  })

  it('shows the failure when the session cannot be loaded', async () => {
    fetchUserMock.mockRejectedValue(new Error('boom'))
    renderAt('/sso/complete#token=jwt-123')

    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy())
    expect(useAuthStore.getState().isLoggedIn).toBe(false)
  })
})
