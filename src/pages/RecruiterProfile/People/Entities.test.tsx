import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { EntitiesView } from '@/features/people/entityTypes'

import { Entities } from './Entities'

const mocks = vi.hoisted(() => ({
  fetchEntities: vi.fn(),
  addGroupHr: vi.fn(),
  removeGroupHr: vi.fn(),
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/organizations/hooks/useMyOrganizations', () => ({
  useMyOrganizations: () => ({ organizations: [] }),
}))
vi.mock('@/features/people/services/entityService', async (original) => ({
  ...(await original<object>()),
  fetchEntities: mocks.fetchEntities,
  addGroupHr: mocks.addGroupHr,
  removeGroupHr: mocks.removeGroupHr,
}))

const view: EntitiesView = {
  group: { id: 'g-1', name: 'Kosana group' },
  role: 'owner',
  entities: [
    {
      id: 'o-1',
      name: 'Kosana Tech Ltd',
      country: 'Nigeria',
      region: null,
      people: 892,
      hrAdmins: [{ userId: 'u-1', name: 'Halima Bello' }],
      rulesMissing: 0,
      totals: { goalsOnTrack: 71, reportsOnTime: 88 },
    },
    {
      id: 'o-2',
      name: 'Kosana Tech Kenya',
      country: 'Kenya',
      region: 'Nairobi',
      people: 142,
      hrAdmins: [],
      rulesMissing: 2,
      totals: { goalsOnTrack: null, reportsOnTime: null },
    },
  ],
  groupHr: [{ userId: 'u-1', name: 'Halima Bello' }],
  executives: { total: 6, names: ['Philip Kosana'] },
}

const renderPage = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter>
        <Entities />
      </MemoryRouter>
    </SWRConfig>,
  )

describe('Entities', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchEntities.mockResolvedValue(view)
    mocks.removeGroupHr.mockResolvedValue({})
  })

  it('lists each entity with its people, rules and totals, saying so when there is no data', async () => {
    renderPage()
    expect(await screen.findByText('Kosana Tech Kenya')).toBeTruthy()
    expect(screen.getByText('892')).toBeTruthy()
    expect(screen.getByText('Complete')).toBeTruthy()
    expect(screen.getByText('2 missing')).toBeTruthy()
    expect(screen.getByText('71%')).toBeTruthy()
    expect(screen.getAllByText('No data')).toHaveLength(2)
    expect(screen.getByText('Kenya, Nairobi')).toBeTruthy()
    expect(screen.getByText(/Philip Kosana and 5 others/)).toBeTruthy()
  })

  it('lets the owner remove group HR', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Remove' }))
    await waitFor(() =>
      expect(mocks.removeGroupHr).toHaveBeenCalledWith('o-1', 'u-1'),
    )
  })

  it('hides the add buttons and HR names from an executive', async () => {
    mocks.fetchEntities.mockResolvedValue({
      ...view,
      role: 'executive',
      groupHr: [],
      entities: view.entities.map((entity) => ({ ...entity, hrAdmins: [] })),
    })
    renderPage()
    expect(await screen.findByText('Kosana Tech Kenya')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Add an entity' })).toBeNull()
    expect(screen.queryByText('HR admins')).toBeNull()
  })
})
