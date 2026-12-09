import { render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it } from 'vitest'

import { OnboardingChip } from './TeamOnboarding'

describe('OnboardingChip', () => {
  it('shows the day and status on a My team row', () => {
    render(
      <OnboardingChip
        onboarding={{
          day: 12,
          lengthDays: 90,
          state: 'active',
          status: 'at_risk',
          why: '',
          nextCheckin: null,
        }}
      />,
    )
    expect(screen.getByText('Day 12, at risk')).toBeTruthy()
  })
})
