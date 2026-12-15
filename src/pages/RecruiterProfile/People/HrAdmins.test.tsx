import { fireEvent, render, screen, within } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { HrAdminsData } from '@/features/people/hrAdminTypes'

import { HrAdmins } from './HrAdmins'

const { useHrAdminsMock, saveMock, removeMock } = vi.hoisted(() => ({
  useHrAdminsMock: vi.fn(),
  saveMock: vi.fn(),
  removeMock: vi.fn(),
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'org-1' }),
}))

vi.mock('@/features/people/hooks/useHrAdmins', () => ({
  useHrAdmins: useHrAdminsMock,
}))

const DATA: HrAdminsData = {
  admins: [
    {
      memberId: null,
      userId: 'u-1',
      name: 'Halima Bello',
      title: 'Head of People',
      kind: 'owner',
      departments: null,
      capabilities: null,
    },
    {
      memberId: 'm-2',
      userId: 'u-2',
      name: 'Funke Ade',
      title: 'HR Officer',
      kind: 'admin',
      departments: null,
      capabilities: ['reports', 'goals', 'reminders'],
    },
    {
      memberId: 'm-3',
      userId: 'u-3',
      name: 'Kemi Lawal',
      title: 'Head of Finance',
      kind: 'department',
      departments: [{ id: 'd-fin', name: 'Finance', people: 74 }],
      capabilities: ['reports', 'goals'],
    },
  ],
  candidates: [{ memberId: 'm-4', name: 'Sade Yusuf', title: null }],
  departments: [
    { id: 'd-fin', name: 'Finance', people: 74 },
    { id: 'd-ops', name: 'Operations', people: 198 },
  ],
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <HrAdmins />
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  saveMock.mockResolvedValue(true)
  removeMock.mockResolvedValue(true)
  useHrAdminsMock.mockReturnValue({
    data: DATA,
    isLoading: false,
    hasError: false,
    isSaving: false,
    save: saveMock,
    remove: removeMock,
  })
})

describe('HrAdmins', () => {
  it('shows who each admin can see and what they can do', () => {
    renderPage()

    const table = screen.getByRole('table', { name: 'Admins' })
    const owner = within(table).getByText('Halima Bello').closest('tr')!
    expect(within(owner).getByText('Everything')).toBeTruthy()
    expect(within(owner).getByText('Owner')).toBeTruthy()
    const admin = within(table).getByText('Funke Ade').closest('tr')!
    expect(within(admin).getByText('Everyone')).toBeTruthy()
    expect(within(admin).getByText('Reports, goals, reminders')).toBeTruthy()
    const department = within(table).getByText('Kemi Lawal').closest('tr')!
    expect(within(department).getByText('Finance, 74 people')).toBeTruthy()
    expect(within(department).getByText('Reports, goals')).toBeTruthy()
    expect(within(department).getByText('Department')).toBeTruthy()
  })

  it('lists what a department admin can never do', () => {
    renderPage()

    expect(screen.getByText('Read the access log')).toBeTruthy()
    expect(screen.getByText('Only the owner can read it.')).toBeTruthy()
    expect(screen.getAllByText('Always')).toHaveLength(3)
  })

  it("changes a department admin's rights", async () => {
    renderPage()

    fireEvent.click(screen.getByText('Kemi Lawal'))
    const canDo = screen.getByRole('group', { name: 'Can do' })
    fireEvent.click(within(canDo).getByRole('button', { name: 'Reminders' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save admin' }))

    await vi.waitFor(() =>
      expect(saveMock).toHaveBeenCalledWith('m-3', {
        departmentIds: ['d-fin'],
        capabilities: ['reports', 'goals', 'reminders'],
      }),
    )
  })

  it('gives someone rights over everyone when Everyone is chosen', async () => {
    renderPage()

    fireEvent.click(screen.getByText('Kemi Lawal'))
    const canSee = screen.getByRole('group', { name: 'Can see' })
    fireEvent.click(within(canSee).getByRole('button', { name: 'Everyone' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save admin' }))

    await vi.waitFor(() =>
      expect(saveMock).toHaveBeenCalledWith('m-3', {
        departmentIds: null,
        capabilities: ['reports', 'goals'],
      }),
    )
  })

  it('will not save an admin who can do nothing', () => {
    renderPage()

    fireEvent.click(screen.getByText('Kemi Lawal'))
    const canDo = screen.getByRole('group', { name: 'Can do' })
    fireEvent.click(within(canDo).getByRole('button', { name: 'Reports' }))
    fireEvent.click(within(canDo).getByRole('button', { name: 'Goals' }))

    expect(
      screen.getByText('Choose at least one thing they can do.'),
    ).toBeTruthy()
    expect(
      (screen.getByRole('button', { name: 'Save admin' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true)
  })

  it('asks before removing an admin', async () => {
    renderPage()

    fireEvent.click(screen.getByText('Funke Ade'))
    fireEvent.click(screen.getByRole('button', { name: 'Remove admin' }))
    const buttons = screen.getAllByRole('button', { name: 'Remove admin' })
    fireEvent.click(buttons[buttons.length - 1]!)

    await vi.waitFor(() => expect(removeMock).toHaveBeenCalledWith('m-2'))
  })
})
