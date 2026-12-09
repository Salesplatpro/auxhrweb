import { cleanup, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { PipelineStep } from '../types'
import { PipelineSteps } from './PipelineSteps'

vi.mock('../useStepAction', () => ({
  useStepAction: () => ({ open: vi.fn(), starting: false }),
  hasStepAction: () => false,
}))

const review = (outcome: PipelineStep['outcome']) =>
  ({
    key: 'company_review',
    state: outcome ? 'done' : 'current',
    outcome,
    checks: null,
  } as PipelineStep)

describe('PipelineSteps', () => {
  afterEach(cleanup)

  it.each([
    ['shortlisted', '😃'],
    ['not_proceeding', '😞'],
  ] as const)(
    'marks a company review ending in %s with %s',
    (outcome, emoji) => {
      render(
        <PipelineSteps
          applicationId="a1"
          company="Kosana"
          steps={[review(outcome)]}
        />,
      )

      expect(screen.getByText(emoji)).toBeTruthy()
    },
  )
})
