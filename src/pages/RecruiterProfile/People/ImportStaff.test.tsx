import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ImportStaff } from './ImportStaff'

const mocks = vi.hoisted(() => ({
  checkImport: vi.fn(),
  importStaff: vi.fn(),
  navigate: vi.fn(),
  exportRows: vi.fn(),
  refreshAfterImport: vi.fn(),
  job: null as unknown,
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/hooks/useStaffActions', () => ({
  useStaffActions: () => ({
    checkImport: mocks.checkImport,
    importStaff: mocks.importStaff,
    refreshAfterImport: mocks.refreshAfterImport,
    isSaving: false,
  }),
}))
vi.mock('@/features/people/hooks/useImportJob', () => ({
  useImportJob: (key: string | null) => ({
    job: key ? mocks.job : null,
    hasError: false,
  }),
}))
vi.mock('@/utils/exportRowsToCsv', () => ({
  exportRowsToCsv: mocks.exportRows,
}))
vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-router-dom')>()),
  useNavigate: () => mocks.navigate,
}))

const CSV = [
  'Email,Full name,Job title,Department,Manager email,Start date',
  'ada@example.com,Ada Obi,Designer,Design,tunde@example.com,2026-02-01',
  'bad-email,Bayo Lawal,Analyst,Finance,,2026-02-01',
].join('\n')

const dropFile = (content: string, name: string) => {
  const file = Object.assign(new File([content], name, { type: 'text/csv' }), {
    text: () => Promise.resolve(content),
  })
  const input = document.querySelector('input[type="file"]') as HTMLInputElement
  fireEvent.change(input, { target: { files: [file] } })
}

const show = () =>
  render(
    <MemoryRouter>
      <ImportStaff />
    </MemoryRouter>,
  )

describe('ImportStaff', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.job = null
  })

  it('starts with the sample file and a CSV box, step one of three', () => {
    show()
    expect(screen.getByText('Step 1 of 3 · Upload your file')).toBeTruthy()
    expect(screen.getByText('Add staff from a file')).toBeTruthy()
    expect(screen.getByText('CSV only, up to 5,000 rows')).toBeTruthy()
    fireEvent.click(
      screen.getByRole('button', { name: 'Download sample file' }),
    )
    expect(mocks.exportRows).toHaveBeenCalled()
  })

  it('previews the rows, imports in the background and lists the rows to fix', async () => {
    mocks.checkImport.mockResolvedValue([
      { row: 1, fullName: 'Ada Obi', email: 'ada@example.com', error: null },
      {
        row: 2,
        fullName: 'Bayo Lawal',
        email: 'bad-email',
        error: 'A valid email is required',
      },
    ])
    mocks.importStaff.mockResolvedValue({ id: 'job-1', status: 'queued' })
    const { rerender } = show()
    dropFile(CSV, 'staff.csv')

    expect(
      await screen.findByText('1 rows ready, 1 with problems.'),
    ).toBeTruthy()
    expect(
      screen.getByText('Step 2 of 3 · Check the rows before you import'),
    ).toBeTruthy()
    expect(screen.getByText('Red rows will be skipped')).toBeTruthy()
    expect(screen.getByText('A valid email is required')).toBeTruthy()
    expect(screen.getByText('tunde@example.com')).toBeTruthy()

    mocks.job = { id: 'job-1', status: 'queued', summary: null }
    fireEvent.click(screen.getByRole('button', { name: 'Import 1 staff' }))
    expect(await screen.findByText('Importing 2 rows…')).toBeTruthy()
    expect(screen.getByText(/You can leave this page/)).toBeTruthy()
    expect(mocks.refreshAfterImport).not.toHaveBeenCalled()

    mocks.job = {
      id: 'job-1',
      status: 'done',
      summary: {
        imported: 1,
        reportingLines: 1,
        toFix: [
          {
            row: 2,
            person: 'Bayo Lawal',
            problem: 'A valid email is required',
          },
        ],
      },
    }
    rerender(
      <MemoryRouter>
        <ImportStaff />
      </MemoryRouter>,
    )
    expect(await screen.findByText('Rows that need fixing')).toBeTruthy()
    expect(screen.getByText('Need fixing')).toBeTruthy()
    expect(screen.getByText('Bayo Lawal')).toBeTruthy()
    await waitFor(() => expect(mocks.refreshAfterImport).toHaveBeenCalled())

    fireEvent.click(
      screen.getByRole('button', { name: 'Download the 1 errors' }),
    )
    expect(mocks.exportRows).toHaveBeenCalledWith(
      expect.arrayContaining(['Row', 'Problem']),
      [expect.arrayContaining(['2', 'bad-email', 'A valid email is required'])],
      'staff-import-errors.csv',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Go to Employees' }))
    expect(mocks.navigate).toHaveBeenCalledWith(
      '/recruiterDashboard/people/employees',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Upload fixed rows' }))
    expect(screen.getByText('Add staff from a file')).toBeTruthy()
  })

  it('says nothing was saved when the background import fails', async () => {
    mocks.checkImport.mockResolvedValue([
      { row: 1, fullName: 'Ada Obi', email: 'ada@example.com', error: null },
    ])
    mocks.importStaff.mockResolvedValue({ id: 'job-1', status: 'queued' })
    mocks.job = { id: 'job-1', status: 'failed', summary: null }
    show()
    dropFile(CSV, 'staff.csv')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Import 1 staff' }),
    )
    expect(await screen.findByText('The import could not finish')).toBeTruthy()
    expect(screen.getByText(/Nothing was saved/)).toBeTruthy()
  })

  it('says it could not read a file that is not the sample shape, and lets you choose another', async () => {
    show()
    dropFile('name,age\nAda,30', 'wrong.csv')
    expect(await screen.findByText('We could not read this file')).toBeTruthy()
    expect(screen.getByText(/Nothing was imported/)).toBeTruthy()
    expect(screen.getByText('Error')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Choose another file' }))
    expect(screen.getByText('Add staff from a file')).toBeTruthy()
    expect(mocks.checkImport).not.toHaveBeenCalled()
  })

  it('refuses a file over 5,000 rows without sending it', async () => {
    show()
    const rows = Array.from(
      { length: 5001 },
      (_, index) =>
        `p${index}@example.com,Person ${index},Analyst,,,2026-02-01`,
    )
    dropFile(
      [
        'Email,Full name,Job title,Department,Manager email,Start date',
        ...rows,
      ].join('\n'),
      'big.csv',
    )
    expect(await screen.findByText(/has 5,001 rows/)).toBeTruthy()
    await waitFor(() => expect(mocks.checkImport).not.toHaveBeenCalled())
  })
})
