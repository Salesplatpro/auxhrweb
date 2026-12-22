export const ACCESS_GROUPS = [
  { label: 'All', value: '', title: 'All reads' },
  { label: 'Pay data', value: 'pay_data', title: 'Pay data reads' },
  {
    label: 'Performance data',
    value: 'performance',
    title: 'Performance data reads',
  },
]

const RESOURCE_LABELS: Record<string, string> = {
  pay: 'Pay',
  contract: 'Contract',
  performance: 'Performance',
  share_options: 'Share options',
  staff_record: 'Details',
  staff_activity: 'Details',
  headcount_cost: 'Headcount cost',
  one_to_one: 'One-to-one',
}

const ROLE_LABELS: Record<string, string> = {
  hr: 'HR',
  manager: 'manager',
  dotted_line: 'dotted line',
  head: 'department head',
  self: 'own data',
}

export const accessLabel = (resource: string) =>
  RESOURCE_LABELS[resource] ?? resource

export const accessRoleLabel = (role: string | null | undefined) =>
  role ? ROLE_LABELS[role] ?? null : null

export const accessWhat = (entry: {
  detail?: string | null
  resource: string
}) => entry.detail || accessLabel(entry.resource)

export const accessWhose = (entry: { whose?: string; staffName: string }) =>
  entry.whose ?? entry.staffName
