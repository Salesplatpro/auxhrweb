import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { OneToOnes } from './OneToOnes'
import { OneToOne, OneToOneList } from './oneToOneService'

const mocks = vi.hoisted(() => ({
  fetchOneToOneList: vi.fn(),
  fetchOneToOne: vi.fn(),
  saveOneToOne: vi.fn(),
  scheduleOneToOne: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('./oneToOneService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchOneToOneList: mocks.fetchOneToOneList,
  fetchOneToOne: mocks.fetchOneToOne,
  saveOneToOne: mocks.saveOneToOne,
  scheduleOneToOne: mocks.scheduleOneToOne,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const LIST: OneToOneList = {
  with: { staffId: 's-2', fullName: 'Ifeoma Nnadi' },
  role: 'manager',
  canSchedule: true,
  items: [
    { id: 'm-2', heldOn: '2026-12-03', minutes: 30 },
    { id: 'm-1', heldOn: '2026-11-19', minutes: 30 },
  ],
}

const MEETING: OneToOne = {
  id: 'm-2',
  heldOn: '2026-12-03',
  minutes: 30,
  role: 'manager',
  managerName: 'Amaka Obi',
  reportName: 'Ifeoma Nnadi',
  agenda: [
    {
      id: 'a-1',
      text: 'Blocker from the weekly report: research access',
      done: false,
    },
  ],
  notes: '',
  actions: [],
  version: 2,
}

const renderPage = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <OneToOnes myStaffId="s-1" otherStaffId="s-2" onBack={vi.fn()} />
    </SWRConfig>,
  )

beforeEach(() => {
  vi.clearAllMocks()
})

describe('OneToOnes', () => {
  it('opens the newest one, ticks the agenda, adds an action and saves with the version', async () => {
    mocks.fetchOneToOneList.mockResolvedValue(LIST)
    mocks.fetchOneToOne.mockResolvedValue(MEETING)
    mocks.saveOneToOne.mockResolvedValue({ ...MEETING, version: 3 })
    renderPage()
    expect(await screen.findByText('One-to-one with Ifeoma Nnadi')).toBeTruthy()
    fireEvent.click(
      await screen.findByLabelText(
        'Blocker from the weekly report: research access',
      ),
    )
    expect(screen.getByText('Only you and Ifeoma can see these.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('New action'), {
      target: { value: 'Share the first draft' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add action' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(mocks.saveOneToOne).toHaveBeenCalledWith('s-1', 'm-2', {
        agenda: [{ ...MEETING.agenda[0], done: true }],
        notes: '',
        actions: [
          {
            id: null,
            text: 'Share the first draft',
            owner: 'report',
            dueOn: null,
            done: false,
          },
        ],
        version: 2,
      }),
    )
    expect(screen.getByText('Past one-to-ones')).toBeTruthy()
  })

  it('hides scheduling from the report', async () => {
    mocks.fetchOneToOneList.mockResolvedValue({
      ...LIST,
      role: 'report',
      canSchedule: false,
    })
    mocks.fetchOneToOne.mockResolvedValue({ ...MEETING, role: 'report' })
    renderPage()
    expect(await screen.findByText('Agenda')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Schedule next' })).toBeNull()
  })
})
