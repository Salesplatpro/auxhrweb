import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { LeavePanel } from './LeavePanel'

const { addMock, removeMock, notifyMock, state } = vi.hoisted(() => ({
  addMock: vi.fn(),
  removeMock: vi.fn(),
  notifyMock: vi.fn(),
  state: { leave: [] as unknown[] },
}))

vi.mock('@/features/people/hooks/useLeave', () => ({
  useLeave: () => ({
    leave: state.leave,
    isLoading: false,
    hasError: false,
    add: addMock,
    remove: removeMock,
  }),
}))

vi.mock('@/utils/toastNotifications', () => ({ notify: notifyMock }))

const renderPanel = (isEnded = false) =>
  render(<LeavePanel organizationId="org-1" staffId="s-1" isEnded={isEnded} />)

beforeEach(() => {
  vi.clearAllMocks()
  state.leave = []
})

describe('LeavePanel', () => {
  it('lists each period with its day count and removes one', async () => {
    state.leave = [
      { id: 'l-1', startsOn: '2027-03-01', endsOn: '2027-03-05', days: 5 },
      { id: 'l-2', startsOn: '2027-06-10', endsOn: '2027-06-10', days: 1 },
    ]
    removeMock.mockResolvedValue(undefined)
    renderPanel()

    expect(screen.getByText(/5 days/)).toBeTruthy()
    expect(screen.getByText(/1 day$/)).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove' })[0]!)
    await waitFor(() => expect(removeMock).toHaveBeenCalledWith('l-1'))
  })

  it('keeps Add leave off until both days are chosen, then sends them', async () => {
    addMock.mockResolvedValue(undefined)
    renderPanel()
    const add = screen.getByRole('button', { name: 'Add leave' })
    expect((add as HTMLButtonElement).disabled).toBe(true)

    fireEvent.change(screen.getByLabelText('First day'), {
      target: { value: '2027-03-01' },
    })
    fireEvent.change(screen.getByLabelText('Last day'), {
      target: { value: '2027-03-05' },
    })
    fireEvent.click(add)

    await waitFor(() =>
      expect(addMock).toHaveBeenCalledWith({
        startsOn: '2027-03-01',
        endsOn: '2027-03-05',
      }),
    )
  })

  it('shows the server refusal and keeps the dates', async () => {
    addMock.mockRejectedValue({
      response: {
        data: {
          error: {
            message: 'This person already has leave on some of those days',
          },
        },
      },
    })
    renderPanel()
    fireEvent.change(screen.getByLabelText('First day'), {
      target: { value: '2027-03-01' },
    })
    fireEvent.change(screen.getByLabelText('Last day'), {
      target: { value: '2027-03-05' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add leave' }))

    await waitFor(() =>
      expect(notifyMock).toHaveBeenCalledWith(
        'error',
        expect.stringContaining('already has leave'),
      ),
    )
    expect((screen.getByLabelText('First day') as HTMLInputElement).value).toBe(
      '2027-03-01',
    )
  })

  it('hides the form for someone who has left', () => {
    renderPanel(true)
    expect(screen.queryByRole('button', { name: 'Add leave' })).toBeNull()
  })
})
