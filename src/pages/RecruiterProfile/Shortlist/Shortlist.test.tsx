import { fireEvent, render, screen, within } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { Shortlist } from './Shortlist'

const { useGetRecruiterShortlistQueryMock } = vi.hoisted(() => ({
  useGetRecruiterShortlistQueryMock: vi.fn(),
}))

vi.mock('../../../redux/api/recruiter', () => ({
  useGetRecruiterShortlistQuery: useGetRecruiterShortlistQueryMock,
  useGetCampaignNameQuery: () => ({ data: undefined, isLoading: false }),
}))

const { access } = vi.hoisted(() => ({
  access: { organizationId: 'org-1', canManagePeople: true },
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => access,
}))

vi.mock('@/features/profile/hooks/useProfile', () => ({
  useProfile: () => ({
    profile: { activeOrganization: { name: 'Acme Ltd', departments: [] } },
  }),
}))

vi.mock('@/features/people/hooks/useStaffActions', () => ({
  useStaffActions: () => ({ addStaff: vi.fn(), isSaving: false }),
}))

vi.mock('@/features/people/hooks/useStaffData', () => ({
  useStaffOptions: () => ({ options: [], isLoading: false }),
}))

const shortlisted = {
  id: 'app-1',
  jobId: 'job-1',
  status: 'shortlisted',
  applicationType: 'by application',
  source: null,
  shortlistedAt: '2026-01-01T00:00:00.000Z',
  job: { role: { name: 'data analyst' } },
  talent: {
    id: 't-1',
    firstName: 'Kelechi',
    lastName: 'Okoro',
    email: 'kelechi@example.com',
  },
}

beforeEach(() => {
  access.canManagePeople = true
})

const renderShortlist = () =>
  render(
    <MemoryRouter>
      <Shortlist />
    </MemoryRouter>,
  )

describe('Shortlist (job-application shortlisting — not Scout data)', () => {
  it('renders the real `applications` response shape, not the old campaigns/scouts shape', () => {
    useGetRecruiterShortlistQueryMock.mockReturnValue({
      data: {
        data: {
          applications: [
            {
              id: 'app-1',
              jobId: 'job-1',
              status: 'shortlisted',
              applicationType: 'by application',
              source: null,
              shortlistedAt: '2026-01-01T00:00:00.000Z',
              job: { role: { name: 'software engineer' } },
              talent: { firstName: 'Ada', lastName: 'Lovelace' },
            },
          ],
        },
      },
      isLoading: false,
    })
    renderShortlist()

    expect(screen.getByText('Ada Lovelace')).toBeTruthy()
    expect(screen.getByText('Software Engineer')).toBeTruthy()
    expect(screen.getByText('Shortlisted')).toBeTruthy()
  })

  it('shows candidates from applications, Scout and Top Talents with where each came from', () => {
    const row = (id: string, firstName: string, extra: object) => ({
      ...shortlisted,
      id,
      talent: { ...shortlisted.talent, id, firstName },
      ...extra,
    })
    useGetRecruiterShortlistQueryMock.mockReturnValue({
      data: {
        data: {
          applications: [
            row('a', 'Applied', {}),
            row('b', 'Scouted', {
              applicationType: 'by invitation',
              source: 'scout',
            }),
            row('c', 'Topped', {
              applicationType: 'by invitation',
              source: 'top_talents',
            }),
            row('d', 'Older', { applicationType: 'by invitation' }),
            row('e', 'ScoutApply', { source: 'scout' }),
          ],
        },
      },
      isLoading: false,
    })
    renderShortlist()

    const sourceOf = (name: string) =>
      within(screen.getByText(`${name} Okoro`).closest('tr')!).getAllByText(
        /^(Applied|Scout|Top Talents|Invited)$/,
      )[0]!.textContent
    expect(sourceOf('Applied')).toBe('Applied')
    expect(sourceOf('Scouted')).toBe('Scout')
    expect(sourceOf('Topped')).toBe('Top Talents')
    expect(sourceOf('Older')).toBe('Invited')
    expect(sourceOf('ScoutApply')).toBe('Scout')
    expect(useGetRecruiterShortlistQueryMock).toHaveBeenCalledWith(
      {},
      { refetchOnMountOrArgChange: true },
    )
  })

  it('shows an empty state when there are no shortlisted applications', () => {
    useGetRecruiterShortlistQueryMock.mockReturnValue({
      data: { data: { applications: [] } },
      isLoading: false,
    })
    renderShortlist()

    expect(screen.getByText('No shortlisted applications yet')).toBeTruthy()
  })

  it('never reads the old campaigns/scouts keys even if the backend happened to include them', () => {
    useGetRecruiterShortlistQueryMock.mockReturnValue({
      data: {
        data: {
          applications: [],
          campaigns: [{ job: { role: { name: 'ghost' } } }],
          scouts: [{ cvName: 'ghost.pdf' }],
        },
      },
      isLoading: false,
    })
    renderShortlist()

    expect(screen.queryByText('ghost')).toBeNull()
    expect(screen.queryByText('ghost.pdf')).toBeNull()
    expect(screen.getByText('No shortlisted applications yet')).toBeTruthy()
  })

  it('opens Add employee filled in from the applicant', () => {
    useGetRecruiterShortlistQueryMock.mockReturnValue({
      data: { data: { applications: [shortlisted] } },
      isLoading: false,
    })
    renderShortlist()

    fireEvent.click(screen.getByRole('button', { name: 'Add as employee' }))

    const dialog = screen.getByRole('dialog', { name: 'Add employee' })
    expect(
      (within(dialog).getByLabelText(/Full name/) as HTMLInputElement).value,
    ).toBe('Kelechi Okoro')
    expect(
      (within(dialog).getByLabelText(/Job title/) as HTMLInputElement).value,
    ).toBe('Data Analyst')
  })

  it('hides Add as employee from recruiters who cannot manage people', () => {
    access.canManagePeople = false
    useGetRecruiterShortlistQueryMock.mockReturnValue({
      data: { data: { applications: [shortlisted] } },
      isLoading: false,
    })
    renderShortlist()

    expect(screen.queryByRole('button', { name: 'Add as employee' })).toBeNull()
  })
})
