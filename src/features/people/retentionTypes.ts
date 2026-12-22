export type RetentionAction = 'delete' | 'archive_then_delete' | 'keep'

export interface RetentionRuleRow {
  kind: string
  label: string
  years: number
  action: RetentionAction
  legalBasis: string
  actions: RetentionAction[]
  saved: boolean
}

export interface RetentionView {
  organization: { id: string; name: string }
  isOwner: boolean
  rules: RetentionRuleRow[]
  archiveHoldYears: number
  legalReview: { reviewed: boolean; at: string | null; by: string | null }
}

export interface RetentionInput {
  kind: string
  years: number
  action: RetentionAction
  legalBasis: string
}

export interface PurgePreview {
  dryRun: boolean
  records: Record<string, number>
  archiveExpired: number
  webhookDeliveries: number
}
