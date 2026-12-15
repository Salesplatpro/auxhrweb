import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { answerOf, groupByDueDay } from '../../utils/onboardingLabels'
import { outcome, plan, version } from './fixtures'
import { OutcomesPanel } from './OutcomesPanel'
import { PlanBuilder } from './PlanBuilder'

const mocks = vi.hoisted(() => ({
  fetchPlan: vi.fn(),
  savePlan: vi.fn(),
  sendPlan: vi.fn(),
  setOutcomeStatus: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/services/onboardingService', async (original) => ({
  ...(await original<object>()),
  fetchPlan: mocks.fetchPlan,
  savePlan: mocks.savePlan,
  sendPlan: mocks.sendPlan,
  setOutcomeStatus: mocks.setOutcomeStatus,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const wrap = (element: React.ReactElement) =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      {element}
    </SWRConfig>,
  )

beforeEach(() => {
  vi.clearAllMocks()
})

describe('onboarding labels', () => {
  it('counts an answer only for the wording the hire was last sent', () => {
    const answered = outcome({
      current: version({ id: 'v-2' }),
      answer: { answer: 'understood', note: null, at: '', versionId: 'v-1' },
    })
    expect(answerOf(answered)).toBeNull()
    expect(
      answerOf({
        ...answered,
        answer: { ...answered.answer!, versionId: 'v-2' },
      }),
    ).toBe('understood')
  })

  it('groups outcomes by due day in order', () => {
    const groups = groupByDueDay([
      { dueDay: 60, id: 'b' },
      { dueDay: 30, id: 'a' },
      { dueDay: 60, id: 'c' },
    ])
    expect(groups.map((group) => [group.dueDay, group.rows.length])).toEqual([
      [30, 1],
      [60, 2],
    ])
  })
})

describe('PlanBuilder', () => {
  it('saves the draft, then sends the saved version after confirming', async () => {
    mocks.fetchPlan.mockResolvedValue({ plan: plan(), canStart: false })
    mocks.savePlan.mockResolvedValue(plan({ editVersion: 2 }))
    mocks.sendPlan.mockResolvedValue(
      plan({ editVersion: 3, sentAt: '2026-12-01T09:00:00Z', version: 1 }),
    )
    const onDone = vi.fn()
    wrap(<PlanBuilder base="/plan" onDone={onDone} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Send to Ada' }))
    const confirm = await screen.findAllByRole('button', {
      name: 'Send to Ada',
    })
    fireEvent.click(confirm[confirm.length - 1]!)

    await waitFor(() => expect(mocks.sendPlan).toHaveBeenCalledWith('/plan', 2))
    expect(mocks.savePlan).toHaveBeenCalledWith(
      '/plan',
      expect.objectContaining({
        editVersion: 1,
        reason: null,
        outcomes: [
          {
            id: 'o-1',
            title: 'Ship one small design to review',
            measure: 'One screen reviewed and approved',
            dueDay: 30,
          },
        ],
      }),
    )
    expect(onDone).toHaveBeenCalled()
  })

  it('asks for a reason before saving a change to a sent plan', async () => {
    mocks.fetchPlan.mockResolvedValue({
      plan: plan({ sentAt: '2026-12-01T09:00:00Z', version: 1 }),
      canStart: false,
    })
    mocks.savePlan.mockResolvedValue(plan({ sentAt: '2026-12-01', version: 2 }))
    wrap(<PlanBuilder base="/plan" />)

    fireEvent.change(
      await screen.findByDisplayValue('Ship one small design to review'),
      {
        target: { value: 'Ship two small designs to review' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Give a reason for the change')).toBeTruthy()
    expect(mocks.savePlan).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Reason for the change'), {
      target: { value: 'The launch moved.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() =>
      expect(mocks.savePlan).toHaveBeenCalledWith(
        '/plan',
        expect.objectContaining({ reason: 'The launch moved.' }),
      ),
    )
  })

  it('offers to start a plan inside the first 90 days', async () => {
    mocks.fetchPlan.mockResolvedValue({ plan: null, canStart: true })
    wrap(<PlanBuilder base="/plan" />)
    expect(
      await screen.findByRole('button', { name: 'Start a plan' }),
    ).toBeTruthy()
  })
})

describe('OutcomesPanel', () => {
  it("confirms the hire's proposed status", async () => {
    const sent = plan({
      sentAt: '2026-12-01T09:00:00Z',
      version: 1,
      outcomes: [
        outcome({
          current: version(),
          inForce: { ...version(), confirmedAt: '2026-12-02T09:00:00Z' },
          answer: {
            answer: 'understood',
            note: null,
            at: '2026-12-02T09:00:00Z',
            versionId: 'v-1',
          },
          proposedStatus: 'at_risk',
        }),
      ],
    })
    mocks.setOutcomeStatus.mockResolvedValue(sent)
    const onPlan = vi.fn()
    wrap(
      <OutcomesPanel
        plan={sent}
        base="/plan"
        readOnly={false}
        onPlan={onPlan}
        onEditPlan={vi.fn()}
        onOpenReview={vi.fn()}
      />,
    )

    expect(screen.getByText('Understood by Ada on 2 Dec 2026')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Confirm At risk' }))
    await waitFor(() =>
      expect(mocks.setOutcomeStatus).toHaveBeenCalledWith(
        '/plan',
        'o-1',
        'at_risk',
        null,
      ),
    )
    expect(onPlan).toHaveBeenCalledWith(sent)
  })
})
