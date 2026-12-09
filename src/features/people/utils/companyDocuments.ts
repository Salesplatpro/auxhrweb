import { CompanyDocumentType, CompanyPriority } from '../companyPriorityTypes'

export const MAX_COMPANY_DOCUMENT_BYTES = 20 * 1024 * 1024

const EXTENSIONS = ['.pdf', '.docx', '.xlsx']

export const COMPANY_DOCUMENT_ACCEPT = [
  ...EXTENSIONS,
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
].join(',')

export const DOCUMENT_TYPE_LABELS: Record<CompanyDocumentType, string> = {
  company_profile: 'Company profile',
  pitch_deck: 'Pitch deck',
  annual_report: 'Annual report',
  vision_and_mission: 'Vision and mission',
  strategy: 'Strategy',
  plan: 'Plan',
  other: 'Other',
}

export const documentBadge = (fileName: string) => {
  const name = fileName.toLowerCase()
  if (name.endsWith('.pdf')) return 'PDF'
  if (name.endsWith('.xlsx')) return 'XLS'
  return 'DOC'
}

/** The problem with a picked file, or null when it can be uploaded. */
export const companyDocumentProblem = (file: File): string | null => {
  const name = file.name.toLowerCase()
  if (!EXTENSIONS.some((extension) => name.endsWith(extension))) {
    return 'Upload a PDF, Word (.docx) or Excel (.xlsx) file'
  }
  if (file.size > MAX_COMPANY_DOCUMENT_BYTES) {
    return 'The file must be 20 MB or smaller'
  }
  return null
}

export const prioritySource = (priority: CompanyPriority) => {
  if (priority.source) {
    return priority.source.location
      ? `From ${priority.source.name}, ${priority.source.location}`
      : `From ${priority.source.name}`
  }
  return priority.addedByName
    ? `Added by ${priority.addedByName}`
    : 'Added by hand'
}
