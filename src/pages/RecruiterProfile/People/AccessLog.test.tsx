import { fireEvent, render, screen, within } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AccessLog } from './AccessLog'

const { useAccessLogMock, useStaffOptionsMock } = vi.hoisted(() => ({
  useAccessLogMock: vi.fn(),
  useStaffOptionsMock: vi.fn(),
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'org-1' }),
}))

vi.mock('@/features/people/hooks/useStaffActions', () => ({
  useStaffActions: () => ({ exportAccessLog: vi.fn(), isSaving: false }),
}))

vi.mock('@/features/people/hooks/useStaffData', () => ({
  useAccessLog: useAccessLogMock,
  useStaffOptions: useStaffOptionsMock,
}))

vi.mock('@/features/organizations/hooks/useOrganizationMembers', () => ({
  useOrganizationMembers: () => ({ members: [], isLoading: false }),
}))

const logState = (items: unknown[], overrides = {}) =>
  useAccessLogMock.mockReturnValue({
    items,
    total: items.length,
    isLoading: false,
    hasError: false,
    ...overrides,
  })

const renderPage = () =>
  render(
    <MemoryRouter>
      <AccessLog />
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  useStaffOptionsMock.mockReturnValue({ options: [], isLoading: false })
})

describe('AccessLog', () => {
  it('shows who opened what, whose record, and when', () => {
    logState([
      {
        id: 'l-1',
        createdAt: '2026-03-10T09:30:00.000Z',
        actorId: 'u-1',
        actorName: 'Hana Resources',
        staffId: 's-1',
        staffName: 'Ada Obi',
        resource: 'share_options',
        description: 'Share options of Ada Obi',
        ip: '203.0.113.9',
      },
    ])
    renderPage()

    const row = screen.getByText('Hana Resources').closest('tr')!
    expect(within(row).getByText('Ada Obi')).toBeTruthy()
    expect(within(row).getByText('Share options')).toBeTruthy()
    expect(screen.getByText('1 record opened in the last 30 days')).toBeTruthy()
  })

  it('lets the owner filter by anyone who ever worked there, including people who left', () => {
    logState([])
    renderPage()

    expect(useStaffOptionsMock).toHaveBeenCalledWith('org-1', {
      includeEnded: true,
    })
    expect(screen.getByText('Employee: Anyone')).toBeTruthy()
  })

  it('says so when nobody has opened a record yet', () => {
    logState([])
    renderPage()

    expect(screen.getByText('Nothing here yet')).toBeTruthy()
  })

  it('does not pretend an empty log when loading failed', () => {
    logState([], { hasError: true })
    renderPage()

    expect(screen.getByText("Couldn't load the access log")).toBeTruthy()
    expect(screen.queryByText('Nothing here yet')).toBeNull()
  })
  it('shows the role, what was opened and the screen it came from', () => {
    logState([
      {
        id: 'l-2',
        createdAt: '2026-11-23T13:14:00.000Z',
        actorId: 'u-2',
        actorName: 'Chidi Eze',
        staffId: 's-2',
        staffName: 'Hauwa Sani',
        resource: 'performance',
        description: 'Performance of Hauwa Sani',
        ip: null,
        whose: 'Hauwa Sani',
        actorRole: 'dotted_line',
        detail: 'Weekly report, week 47',
        source: 'My work › My team',
      },
      {
        id: 'l-3',
        createdAt: '2026-11-23T10:18:00.000Z',
        actorId: 'u-1',
        actorName: 'Halima Bello',
        staffId: null,
        staffName: 'all staff',
        resource: 'performance',
        description: 'Performance of all staff',
        ip: null,
        whose: 'Everyone',
        actorRole: 'hr',
        detail: 'Report status, week 47',
        source: 'People › Report status',
      },
    ])
    renderPage()

    const dotted = screen.getByText('Weekly report, week 47').closest('tr')!
    expect(within(dotted).getByText(', dotted line')).toBeTruthy()
    expect(within(dotted).getByText('My work › My team')).toBeTruthy()
    const everyone = screen.getByText('Everyone').closest('tr')!
    expect(within(everyone).getByText('Report status, week 47')).toBeTruthy()
    expect(within(everyone).getByText(', HR')).toBeTruthy()
  })

  it('narrows the log to pay data or performance data', () => {
    logState([])
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Performance data' }))

    expect(useAccessLogMock).toHaveBeenLastCalledWith(
      'org-1',
      expect.objectContaining({ resource: 'performance', offset: 0 }),
    )
    expect(screen.getByText('Performance data reads')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Pay data' }))
    expect(useAccessLogMock).toHaveBeenLastCalledWith(
      'org-1',
      expect.objectContaining({ resource: 'pay_data' }),
    )
  })
})
