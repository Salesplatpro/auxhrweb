import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { StaffMember } from '@/features/people/types'

import { RoleLinesForm } from './RoleLinesForm'

const mocks = vi.hoisted(() => ({ save: vi.fn() }))

vi.mock('@/features/people/hooks/useStructure', () => ({
  useRoles: () => ({ roles: [] }),
}))
vi.mock('@/features/people/hooks/useStaffData', () => ({
  staffMemberKey: () => 'staff-key',
  useStaffOptions: () => ({
    options: [
      {
        id: 'm-1',
        fullName: 'Tunde Bakare',
        jobTitle: 'Manager',
        status: 'active',
      },
      {
        id: 'm-2',
        fullName: 'Kunle Afolabi',
        jobTitle: 'UI Designer',
        status: 'active',
      },
    ],
  }),
}))
vi.mock('@/features/organizations/hooks/useCompanyDetails', () => ({
  useDepartmentList: () => ({ departments: [] }),
}))
vi.mock('@/features/people/services/structureService', () => ({
  linesKey: () => 'lines-key',
  saveRoleAndLines: mocks.save,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: vi.fn() }))

const staff = {
  id: 's-1',
  fullName: 'Ifeoma Nnadi',
  department: null,
  managerId: 'm-1',
  managerName: 'Tunde Bakare',
  status: 'active',
  role: null,
  dottedManager: null,
} as unknown as StaffMember

const rankError = {
  response: {
    status: 409,
    data: {
      error: {
        code: 'RANK_WARNING',
        message:
          'Kunle Afolabi is a Staff, the same rank as Ifeoma Nnadi. You can continue, but you must give a written reason.',
      },
    },
  },
}

const show = () =>
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <RoleLinesForm organizationId="o-1" staff={staff} variant="page" />
    </SWRConfig>,
  )

beforeEach(() => vi.clearAllMocks())

const chooseManager = (current: string, next: string) => {
  fireEvent.click(screen.getByText(current))
  fireEvent.click(screen.getAllByText(next).at(-1)!)
}

describe('RoleLinesForm', () => {
  it('asks for a written reason when the manager is not above the person', async () => {
    mocks.save.mockRejectedValueOnce(rankError).mockResolvedValueOnce([])
    show()
    chooseManager('Tunde Bakare', 'Kunle Afolabi')
    fireEvent.change(screen.getByLabelText('Reason for the change'), {
      target: { value: 'Team restructure after Q4' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save change' }))

    expect(
      await screen.findByText(
        'Kunle Afolabi is a Staff, the same rank as Ifeoma Nnadi. You can continue, but you must give a written reason.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByText('This reason is saved in the change history'),
    ).toBeTruthy()
    const withReason = screen.getByRole('button', {
      name: 'Save with reason',
    }) as HTMLButtonElement
    expect(withReason.disabled).toBe(true)

    fireEvent.change(screen.getByLabelText('Reason for the override'), {
      target: { value: 'Acting lead while the role is open' },
    })
    fireEvent.click(withReason)
    await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(2))
    expect(mocks.save).toHaveBeenLastCalledWith(
      'o-1',
      's-1',
      expect.objectContaining({
        primaryManagerId: 'm-2',
        reason: 'Team restructure after Q4',
        overrideReason: 'Acting lead while the role is open',
      }),
    )
  })

  it('shows a loop as a blocking error', async () => {
    mocks.save.mockRejectedValueOnce({
      response: {
        status: 400,
        data: {
          error: {
            code: 'VALIDATION_ERROR',
            message:
              'Ifeoma Nnadi cannot report to Kunle Afolabi, because Kunle Afolabi already reports to Ifeoma Nnadi. This would create a loop, so the change is blocked.',
          },
        },
      },
    })
    render(
      <SWRConfig value={{ provider: () => new Map() }}>
        <RoleLinesForm
          organizationId="o-1"
          staff={{ ...staff, managerId: null } as StaffMember}
          variant="card"
        />
      </SWRConfig>,
    )
    expect(
      screen.getByText(
        'Every change is saved with its date and author in the change history.',
      ),
    ).toBeTruthy()
    chooseManager('No manager', 'Kunle Afolabi')
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(
      await screen.findByText(
        'Ifeoma Nnadi cannot report to Kunle Afolabi, because Kunle Afolabi already reports to Ifeoma Nnadi. This would create a loop, so the change is blocked.',
      ),
    ).toBeTruthy()
  })
})
