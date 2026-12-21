import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { LineImportDialog } from './LineImportDialog'

const mocks = vi.hoisted(() => ({
  checkLines: vi.fn(),
  startLineImport: vi.fn(),
  notify: vi.fn(),
  job: null as unknown,
}))

vi.mock('@/features/people/services/structureService', () => ({
  checkLines: mocks.checkLines,
  startLineImport: mocks.startLineImport,
  lineImportJobKey: (orgId: string, jobId: string) => `${orgId}/${jobId}`,
}))
vi.mock('@/features/people/hooks/useImportJob', () => ({
  useImportJob: (key: string | null) => ({
    job: key ? mocks.job : null,
    hasError: false,
  }),
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const CSV = ['Person,Manager', 'Ada Obi,Bola Boss', 'Nobody Here,'].join('\n')

const chooseFile = () => {
  const file = Object.assign(new File([CSV], 'lines.csv'), {
    text: () => Promise.resolve(CSV),
  })
  fireEvent.change(screen.getByLabelText('Choose a spreadsheet'), {
    target: { files: [file] },
  })
}

describe('LineImportDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.job = null
  })

  it('checks the file, imports in the background and reports when it finishes', async () => {
    mocks.checkLines.mockResolvedValue({
      rowsRead: 2,
      ready: 1,
      problems: [{ row: 3, person: 'Nobody Here', problem: 'Not found' }],
      imported: null,
      unchanged: null,
    })
    mocks.startLineImport.mockResolvedValue({ id: 'job-1', status: 'queued' })
    const onImported = vi.fn()
    const props = {
      open: true,
      organizationId: 'o-1',
      onClose: vi.fn(),
      onImported,
    }
    const { rerender } = render(<LineImportDialog {...props} />)
    chooseFile()
    expect(await screen.findByText('Not found')).toBeTruthy()
    expect(mocks.checkLines).toHaveBeenCalledWith('o-1', [
      { person: 'Ada Obi', manager: 'Bola Boss' },
      { person: 'Nobody Here', manager: '' },
    ])

    mocks.job = { id: 'job-1', status: 'queued', summary: null }
    fireEvent.click(screen.getByRole('button', { name: 'Import 1 row' }))
    await waitFor(() => expect(mocks.startLineImport).toHaveBeenCalled())
    expect(onImported).not.toHaveBeenCalled()

    mocks.job = {
      id: 'job-1',
      status: 'done',
      summary: { imported: 1, reportingLines: 1, toFix: [] },
    }
    rerender(<LineImportDialog {...props} />)
    await waitFor(() => expect(onImported).toHaveBeenCalledTimes(1))
    expect(mocks.notify).toHaveBeenCalledWith(
      'success',
      '1 reporting line imported.',
    )
  })
})
