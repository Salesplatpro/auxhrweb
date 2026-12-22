import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { RoleDescriptionButton } from './RoleDescriptionButton'

const mocks = vi.hoisted(() => ({ fetchRoleDescriptionForJob: vi.fn() }))

vi.mock('@/features/organizations/hooks/usePermissions', () => ({
  usePermissions: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/services/structureService', () => ({
  roleDescriptionForJobKey: (orgId: string, jobId: string) =>
    `${orgId}/jobs/${jobId}`,
  fetchRoleDescriptionForJob: mocks.fetchRoleDescriptionForJob,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: vi.fn() }))

const renderButton = (onApply: (html: string) => void) =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <RoleDescriptionButton jobId="j-1" onApply={onApply} />
    </SWRConfig>,
  )

describe('RoleDescriptionButton', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fills the job brief from the linked role description', async () => {
    mocks.fetchRoleDescriptionForJob.mockResolvedValue({
      roleTitle: 'Account Manager',
      body: 'Looks after key accounts.',
    })
    const onApply = vi.fn()
    renderButton(onApply)
    fireEvent.click(
      await screen.findByRole('button', { name: "Use the role's description" }),
    )
    expect(onApply).toHaveBeenCalledTimes(1)
    expect(onApply.mock.calls[0]![0]).toContain('Looks after key accounts.')
  })

  it('stays hidden when the job has no approved role description', async () => {
    mocks.fetchRoleDescriptionForJob.mockResolvedValue(null)
    renderButton(vi.fn())
    await vi.waitFor(() =>
      expect(mocks.fetchRoleDescriptionForJob).toHaveBeenCalled(),
    )
    expect(screen.queryByRole('button')).toBeNull()
  })
})
