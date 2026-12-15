export type CompanyDocumentType =
  | 'company_profile'
  | 'pitch_deck'
  | 'annual_report'
  | 'vision_and_mission'
  | 'strategy'
  | 'plan'
  | 'other'

export interface CompanyDocument {
  id: string
  fileName: string
  fileSize: number
  mimeType: string
  documentType: CompanyDocumentType
  addedByName: string
  createdAt: string
}

export type CompanyPriorityStatus = 'proposed' | 'confirmed' | 'rejected'

export interface CompanyPriority {
  id: string
  title: string
  status: CompanyPriorityStatus
  included: boolean
  aiGenerated: boolean
  edited: boolean
  source: {
    documentId: string | null
    name: string
    location: string | null
  } | null
  addedByName: string | null
  decidedByName: string | null
  decidedAt: string | null
}

export interface CompanyPrioritiesState {
  canManage: boolean
  version: number
  documents: CompanyDocument[]
  priorities: CompanyPriority[]
}

export interface CompanyDocumentList {
  canManage: boolean
  documents: CompanyDocument[]
}

export interface PriorityDraft {
  id: string | null
  title: string
  included: boolean
}
