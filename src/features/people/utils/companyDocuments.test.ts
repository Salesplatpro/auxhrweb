import { describe, expect, it } from 'vitest'

import { CompanyPriority } from '../companyPriorityTypes'
import {
  companyDocumentProblem,
  documentBadge,
  prioritySource,
} from './companyDocuments'

const priority = (extra: Partial<CompanyPriority>): CompanyPriority => ({
  id: 'p',
  title: 'Grow revenue.',
  status: 'proposed',
  included: true,
  aiGenerated: true,
  edited: false,
  source: null,
  addedByName: null,
  decidedByName: null,
  decidedAt: null,
  ...extra,
})

describe('company documents', () => {
  it('badges files by their extension', () => {
    expect(documentBadge('Strategy 2026.PDF')).toBe('PDF')
    expect(documentBadge('Sales plan.xlsx')).toBe('XLS')
    expect(documentBadge('Roadmap.docx')).toBe('DOC')
  })

  it('accepts only PDF, Word and Excel files up to 20 MB', () => {
    expect(companyDocumentProblem(new File(['x'], 'plan.xlsx'))).toBeNull()
    expect(companyDocumentProblem(new File(['x'], 'plan.csv'))).toBe(
      'Upload a PDF, Word (.docx) or Excel (.xlsx) file',
    )
    const big = new File(['x'], 'deck.pdf')
    Object.defineProperty(big, 'size', { value: 21 * 1024 * 1024 })
    expect(companyDocumentProblem(big)).toBe(
      'The file must be 20 MB or smaller',
    )
  })

  it('names the source of every priority', () => {
    expect(
      prioritySource(
        priority({
          source: {
            documentId: 'd',
            name: 'Plan.xlsx',
            location: 'sheet Targets',
          },
        }),
      ),
    ).toBe('From Plan.xlsx, sheet Targets')
    expect(
      prioritySource(
        priority({
          source: { documentId: null, name: 'Old.pdf', location: null },
        }),
      ),
    ).toBe('From Old.pdf')
    expect(prioritySource(priority({ addedByName: 'Tunde Bakare' }))).toBe(
      'Added by Tunde Bakare',
    )
  })
})
