export interface PlanLimitNotice {
  featureKey: string
  message: string
}

type Listener = (notice: PlanLimitNotice) => void

const listeners = new Set<Listener>()

export const onPlanLimit = (listener: Listener) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const noticeFrom = (body: unknown): PlanLimitNotice | null => {
  const error = (body as { error?: Record<string, unknown> } | null)?.error
  if (error?.code !== 'PLAN_LIMIT_REACHED') return null
  return {
    featureKey: String(error.featureKey ?? ''),
    message: String(error.message ?? 'Your plan does not include this.'),
  }
}

export const reportPlanLimit = (status: unknown, body: unknown) => {
  if (status !== 402) return
  const notice = noticeFrom(body)
  if (!notice) return
  listeners.forEach((listener) => listener(notice))
}
