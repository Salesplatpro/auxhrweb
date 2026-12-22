import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { JobRole, RoleJobDescription } from '@/features/people/structureTypes'

import { RoleDescriptions } from './RoleDescriptions'

const mocks = vi.hoisted(() => ({
  fetchRoleDescription: vi.fn(),
  draftRoleDescription: vi.fn(),
  saveRoleDescription: vi.fn(),
  approveRoleDescription: vi.fn(),
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/hooks/useStructure', () => ({
  useRoles: () => ({ roles: [role], isLoading: false, hasError: false }),
}))
vi.mock('@/features/people/services/structureService', () => ({
  roleDescriptionKey: (orgId: string, roleId: string) =>
    `${orgId}/roles/${roleId}`,
  ...mocks,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: vi.fn() }))

const role: JobRole = {
  id: 'r-1',
  title: 'Account Manager',
  departmentId: 'd-1',
  departmentName: 'Sales',
  levelId: 'l-1',
  levelName: 'Senior',
  levelRank: 3,
  peopleCount: 4,
  version: 1,
}

const draft: RoleJobDescription = {
  body: 'Looks after key accounts.',
  version: 1,
  updatedByName: 'Ada',
  updatedAt: '2026-12-20T10:00:00Z',
  status: 'draft',
  approvedByName: null,
  approvedAt: null,
}

const renderPage = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter>
        <RoleDescriptions />
      </MemoryRouter>
    </SWRConfig>,
  )

const openDrawer = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Job description' }))
  return (await screen.findByLabelText(
    'Job description',
  )) as HTMLTextAreaElement
}

describe('RoleDescriptions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('drafts with AI and saves the edited text against the loaded version', async () => {
    mocks.fetchRoleDescription.mockResolvedValue(null)
    mocks.draftRoleDescription.mockResolvedValue('Owns the Sales pipeline.')
    mocks.saveRoleDescription.mockResolvedValue({
      ...draft,
      body: 'Owns the Sales pipeline.',
    })
    renderPage()
    expect(screen.getByText('Account Manager')).toBeTruthy()

    const field = await openDrawer()
    fireEvent.click(screen.getByRole('button', { name: 'Draft with AI' }))
    await waitFor(() => expect(field.value).toBe('Owns the Sales pipeline.'))
    expect(mocks.draftRoleDescription).toHaveBeenCalledWith('o-1', 'r-1')

    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }))
    await waitFor(() =>
      expect(mocks.saveRoleDescription).toHaveBeenCalledWith(
        'o-1',
        'r-1',
        'Owns the Sales pipeline.',
        null,
      ),
    )
  })

  it('approves a saved draft and shows who approved it', async () => {
    mocks.fetchRoleDescription.mockResolvedValue(draft)
    mocks.approveRoleDescription.mockResolvedValue({
      ...draft,
      status: 'approved',
      approvedByName: 'Ada',
      approvedAt: '2026-12-21T09:00:00Z',
    })
    renderPage()
    const field = await openDrawer()
    await waitFor(() => expect(field.value).toBe(draft.body))

    const approve = screen.getByRole('button', {
      name: 'Approve',
    }) as HTMLButtonElement
    expect(approve.disabled).toBe(false)
    fireEvent.click(approve)
    await waitFor(() =>
      expect(mocks.approveRoleDescription).toHaveBeenCalledWith(
        'o-1',
        'r-1',
        1,
      ),
    )
    expect(await screen.findByText(/Approved by Ada/)).toBeTruthy()
  })
})
