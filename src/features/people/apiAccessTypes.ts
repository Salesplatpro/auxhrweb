export type ApiScope = 'people' | 'departments' | 'department_totals'
export type WebhookEvent = 'goal_approved' | 'review_locked' | 'report_late'
export type WebhookState = 'delivered' | 'retrying' | 'failed'

export interface ApiKeyRow {
  id: string
  name: string
  scopes: ApiScope[]
  scopeLabel: string
  keyPrefix: string
  lastUsedAt: string | null
  status: 'active' | 'revoked'
}

export interface WebhookRow {
  id: string
  event: WebhookEvent
  eventLabel: string
  url: string
  lastStatus: WebhookState | null
  lastDeliveryAt: string | null
}

export interface ApiAccessView {
  keys: ApiKeyRow[]
  webhooks: WebhookRow[]
  scopes: Array<{ key: ApiScope; label: string }>
  limits: { keys: number }
}
