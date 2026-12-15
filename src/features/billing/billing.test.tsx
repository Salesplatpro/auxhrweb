import { act, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { PlanLimitDialog } from './components/PlanLimitDialog'
import { PlanSwitchHint } from './components/PlanSwitchHint'
import { useCheckout } from './hooks/useCheckout'
import { reportPlanLimit } from './planLimit'

const state = vi.hoisted(() => ({
  usage: null as null | {
    billingPlan: string
    meters: unknown[]
    flags: Array<{ key: string; label: string; included: boolean }>
  },
  isLoggedIn: true,
  role: 'recruiter',
  notify: vi.fn(),
  initiate: vi.fn(),
}))

vi.mock('@/features/profile/hooks/useProfile', () => ({
  useProfile: () => ({
    profile: {
      activeOrganizationId: 'org-1',
      activeOrganization: { id: 'org-1', billingPlan: 'sme_basic' },
    },
  }),
}))

vi.mock('@/features/organizations/hooks/useOrganizationUsage', () => ({
  useOrganizationUsage: () => ({ usage: state.usage, isLoading: false }),
}))

vi.mock('@/features/auth/store/useAuthStore', () => ({
  useAuthStore: (select: (value: unknown) => unknown) =>
    select({ isLoggedIn: state.isLoggedIn, user: { userRole: state.role } }),
}))

vi.mock('@/features/pricing/services/checkoutService', () => ({
  initiatePaidCheckout: (...args: unknown[]) => state.initiate(...args),
}))

vi.mock('@/utils/toastNotifications', () => ({
  notify: (...args: unknown[]) => state.notify(...args),
}))

const plan = (key: string, yearlyAmountNgn: number | null = 100) =>
  ({
    key,
    name: key,
    monthlyAmountNgn: 10,
    yearlyAmountNgn,
    features: [],
  } as never)

describe('plan limit dialog', () => {
  const renderDialog = () =>
    render(
      <MemoryRouter initialEntries={['/jobs']}>
        <Routes>
          <Route path="/jobs" element={<PlanLimitDialog />} />
          <Route path="/recruiterDashboard/plan" element={<p>Plans page</p>} />
        </Routes>
      </MemoryRouter>,
    )

  it('opens with the server message when a request hits a plan limit', () => {
    renderDialog()
    act(() =>
      reportPlanLimit(402, {
        error: {
          code: 'PLAN_LIMIT_REACHED',
          featureKey: 'job_listings',
          message:
            'Your company has reached its plan limit for job listings (2).',
        },
      }),
    )

    expect(
      screen.getByText(
        'Your company has reached its plan limit for job listings (2).',
      ),
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'See plans' }))
    expect(screen.getByText('Plans page')).toBeTruthy()
  })

  it('ignores other errors', () => {
    renderDialog()
    act(() => reportPlanLimit(402, { error: { code: 'SOMETHING_ELSE' } }))
    act(() => reportPlanLimit(400, { error: { code: 'PLAN_LIMIT_REACHED' } }))
    expect(screen.queryByText('Your plan has reached a limit')).toBeNull()
  })
})

describe('plan switch hint', () => {
  const renderHint = () =>
    render(
      <MemoryRouter>
        <PlanSwitchHint flag="bulk_broadcast_tools">
          Messaging several people at once is not part of your plan.
        </PlanSwitchHint>
      </MemoryRouter>,
    )

  beforeEach(() => {
    state.usage = null
  })

  it('stays hidden until the plan is known', () => {
    renderHint()
    expect(screen.queryByText(/not part of your plan/)).toBeNull()
  })

  it('stays hidden when the plan includes the switch', () => {
    state.usage = {
      billingPlan: 'pro',
      meters: [],
      flags: [{ key: 'bulk_broadcast_tools', label: 'Bulk', included: true }],
    }
    renderHint()
    expect(screen.queryByText(/not part of your plan/)).toBeNull()
  })

  it('explains and links to plans when the plan leaves it out', () => {
    state.usage = { billingPlan: 'sme_basic', meters: [], flags: [] }
    renderHint()
    expect(screen.getByText(/not part of your plan/)).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'See plans' }).getAttribute('href'),
    ).toBe('/recruiterDashboard/plan')
  })
})

describe('plan checkout', () => {
  let checkout: ReturnType<typeof useCheckout>
  const Probe = () => {
    checkout = useCheckout()
    return null
  }
  const assign = vi.fn()

  beforeEach(() => {
    state.isLoggedIn = true
    state.role = 'recruiter'
    state.initiate.mockReset()
    state.notify.mockReset()
    assign.mockReset()
    Object.defineProperty(window, 'location', {
      value: { ...window.location, assign },
      writable: true,
    })
    render(
      <MemoryRouter>
        <Probe />
      </MemoryRouter>,
    )
  })

  it('sends a recruiter to the checkout link for a subscription plan', async () => {
    state.initiate.mockResolvedValue({ data: { link: 'https://pay.test/x' } })
    await act(() => checkout.selectPlan(plan('pro'), 'annually'))
    expect(state.initiate).toHaveBeenCalledWith('pro', 'annually')
    expect(assign).toHaveBeenCalledWith('https://pay.test/x')
  })

  it('falls back to monthly when a plan has no yearly price', async () => {
    state.initiate.mockResolvedValue({ data: { link: 'https://pay.test/y' } })
    await act(() => checkout.selectPlan(plan('pro', null), 'annually'))
    expect(state.initiate).toHaveBeenCalledWith('pro', 'monthly')
  })

  it('never opens checkout for Pay per Use', async () => {
    await act(() => checkout.selectPlan(plan('pay_per_use'), 'monthly'))
    expect(state.initiate).not.toHaveBeenCalled()
    expect(state.notify).toHaveBeenCalledWith('info', expect.any(String))
  })

  it('reports a refused checkout', async () => {
    state.initiate.mockRejectedValue(new Error('Only billing roles can buy'))
    await act(() => checkout.selectPlan(plan('pro'), 'monthly'))
    expect(assign).not.toHaveBeenCalled()
    expect(state.notify).toHaveBeenCalledWith('error', expect.any(String))
  })
})
