import { fireEvent, render, screen, within } from '@testing-library/react'
import React from 'react'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { MyAccount as View } from './accountService'
import { MyAccount } from './MyAccount'

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }))

vi.mock('./accountService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchMyAccount: fetchMock,
}))

vi.mock('@/features/people/services/peopleService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  downloadMySignedDocument: vi.fn(),
}))

const ACCOUNT: View = {
  documents: [
    {
      id: 'd-1',
      title: 'IP assignment agreement',
      signedAt: '2026-03-04T10:00:00.000Z',
      notarized: 'notarized',
    },
  ],
  pay: [
    {
      id: 'p-2',
      label: 'Current package',
      startsOn: '2026-07-01',
      createdByName: 'Halima Bello',
    },
    {
      id: 'p-1',
      label: 'Hired package',
      startsOn: '2026-03-04',
      createdByName: null,
    },
  ],
  performance: [
    {
      id: 'r-1',
      cycleName: 'Q3 2026 OKR',
      rating: 3,
      ratingName: 'On track',
      reviewerName: 'Amaka Obi',
      sentAt: '2026-10-05T10:00:00.000Z',
    },
  ],
}

const renderTab = (onOpenTab = vi.fn()) => {
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MyAccount
        staffId="staff-1"
        companyName="Kosana Tech Ltd"
        onOpenTab={onOpenTab}
      />
    </SWRConfig>,
  )
  return onOpenTab
}

beforeEach(() => {
  vi.clearAllMocks()
  fetchMock.mockResolvedValue(ACCOUNT)
})

describe('MyAccount', () => {
  it('lists signed documents, pay history and reviews', async () => {
    renderTab()
    const documents = await screen.findByRole('table', {
      name: 'Documents I signed',
    })
    expect(within(documents).getByText('IP assignment agreement')).toBeTruthy()
    expect(within(documents).getAllByText('Notarized')).toHaveLength(2)

    const pay = screen.getByRole('table', { name: 'Pay history' })
    expect(within(pay).getByText('Halima Bello')).toBeTruthy()
    expect(within(pay).getByText('Not recorded')).toBeTruthy()

    const reviews = screen.getByRole('table', { name: 'Performance history' })
    expect(within(reviews).getByText('On track')).toBeTruthy()
    expect(within(reviews).getByText('Amaka Obi')).toBeTruthy()
  })

  it('opens the Pay & shares tab from a package', async () => {
    const onOpenTab = renderTab()
    const pay = await screen.findByRole('table', { name: 'Pay history' })
    fireEvent.click(within(pay).getAllByRole('button', { name: 'View' })[0]!)
    expect(onOpenTab).toHaveBeenCalledWith('pay')
  })
})
