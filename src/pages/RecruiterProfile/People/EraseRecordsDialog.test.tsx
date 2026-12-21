import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { StaffMember } from '@/features/people/types'

import { EraseRecordsDialog } from './EraseRecordsDialog'

const { eraseRecordsMock, eraseStaffRecordsMock } = vi.hoisted(() => ({
  eraseRecordsMock: vi.fn(),
  eraseStaffRecordsMock: vi.fn(),
}))

vi.mock('@/features/people/hooks/useStaffActions', () => ({
  useStaffActions: () => ({ eraseRecords: eraseRecordsMock, isSaving: false }),
}))

vi.mock('@/features/people/services/peopleService', () => ({
  eraseStaffRecords: eraseStaffRecordsMock,
}))

const staff = { id: 's-1', fullName: 'Ada Obi' } as StaffMember
const onClose = vi.fn()

const renderDialog = () =>
  render(
    <EraseRecordsDialog
      staff={staff}
      organizationId="org-1"
      onClose={onClose}
    />,
  )

const eraseButton = () => screen.getByRole('button', { name: 'Erase records' })

beforeEach(() => {
  vi.clearAllMocks()
})

describe('EraseRecordsDialog', () => {
  it('shows what a dry run would erase, then erases on confirm', async () => {
    eraseStaffRecordsMock.mockResolvedValue({
      dryRun: true,
      counts: { goals: 3, 'weekly reports': 12, 'one-to-ones': 0 },
      erasedAt: null,
    })
    eraseRecordsMock.mockResolvedValue({ dryRun: false })
    renderDialog()

    expect(await screen.findByText('3 goals')).toBeTruthy()
    expect(screen.getByText('12 weekly reports')).toBeTruthy()
    expect(screen.queryByText(/one-to-ones/)).toBeNull()
    expect(eraseStaffRecordsMock).toHaveBeenCalledWith('org-1', 's-1', true)

    fireEvent.click(eraseButton())
    await waitFor(() => expect(eraseRecordsMock).toHaveBeenCalledWith(staff))
    expect(onClose).toHaveBeenCalled()
  })

  it('shows the refusal and keeps erase off before the retention period ends', async () => {
    eraseStaffRecordsMock.mockRejectedValue({
      response: {
        data: {
          error: {
            message:
              "Ada Obi's records are kept until 2027-06-30, 12 months after they left",
          },
        },
      },
    })
    renderDialog()

    expect((await screen.findByRole('alert')).textContent).toContain(
      'records are kept until 2027-06-30',
    )
    expect((eraseButton() as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(eraseButton())
    expect(eraseRecordsMock).not.toHaveBeenCalled()
  })
})
