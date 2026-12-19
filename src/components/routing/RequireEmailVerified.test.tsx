import { render, screen } from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import RequireEmailVerified from './RequireEmailVerified'

const { profileState } = vi.hoisted(() => ({
  profileState: {
    profile: null as Record<string, unknown> | null,
    isLoading: false,
    error: undefined as unknown,
  },
}))

vi.mock('@/features/profile/hooks/useProfile', () => ({
  useProfile: () => ({ ...profileState, mutate: vi.fn() }),
}))

const LocationProbe = () => (
  <p data-testid="location">{useLocation().pathname}</p>
)

const renderApplyStep = () =>
  render(
    <MemoryRouter initialEntries={['/apply/job-1/profile']}>
      <Routes>
        <Route path="/apply/:jobId">
          <Route path="verify" element={<p>Verify step</p>} />
          <Route element={<RequireEmailVerified redirectTo="verify" />}>
            <Route path="profile" element={<p>Profile step</p>} />
          </Route>
        </Route>
      </Routes>
      <LocationProbe />
    </MemoryRouter>,
  )

describe('RequireEmailVerified in the apply flow', () => {
  beforeEach(() => {
    profileState.profile = null
  })

  it('sends an unverified talent from a later step back to the Verify step of the same job', () => {
    profileState.profile = { userRole: 'talent', emailVerifiedAt: null }
    renderApplyStep()
    expect(screen.getByText('Verify step')).toBeTruthy()
    expect(screen.getByTestId('location').textContent).toBe(
      '/apply/job-1/verify',
    )
  })

  it('lets a verified talent stay on the step', () => {
    profileState.profile = {
      userRole: 'talent',
      emailVerifiedAt: '2026-12-01T00:00:00.000Z',
    }
    renderApplyStep()
    expect(screen.getByText('Profile step')).toBeTruthy()
  })
})
