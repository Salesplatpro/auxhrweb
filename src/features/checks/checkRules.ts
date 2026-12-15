import * as Yup from 'yup'

import type {
  ApplicationCheck,
  CheckEventKind,
  CheckSource,
  CheckStatus,
  CheckType,
  ConsentState,
  OpenCheck,
  OverallStatus,
  TrailLine,
} from './types'

export const CHECK_ROWS: {
  type: CheckType
  title: string
  description: string
}[] = [
  {
    type: 'identity',
    title: 'Identity',
    description: 'Name on ID against the name given',
  },
  {
    type: 'employment',
    title: 'Employment',
    description: 'Past jobs on the CV',
  },
  {
    type: 'education',
    title: 'Education',
    description: 'Degrees on the CV',
  },
  {
    type: 'criminal',
    title: 'Criminal',
    description: 'Criminal record check',
  },
  {
    type: 'social',
    title: 'Social search',
    description: 'Public posts and news about the candidate',
  },
]

export const SOURCE_LABEL: Record<CheckSource, string> = {
  auxhr: 'AuxHR identity workflow',
  dojah: 'Dojah',
  identitypass: 'IdentityPass',
  manual: 'Entered by you',
  public: 'Public sources',
}

export type BadgeTone = 'positive' | 'caution' | 'danger' | 'neutral'

export const STATUS_LABEL: Record<CheckStatus, string> = {
  pending: 'Pending',
  passed: 'Verified',
  flagged: 'Flagged',
  failed: 'Failed',
}

export const STATUS_TONE: Record<CheckStatus, BadgeTone> = {
  pending: 'caution',
  passed: 'positive',
  flagged: 'caution',
  failed: 'danger',
}

export const OVERALL_LABEL: Record<OverallStatus, string> = {
  none: 'Not ordered',
  pending: 'Pending',
  flagged: 'Flagged',
  failed: 'Failed',
  verified: 'Verified',
}

export const OVERALL_TONE: Record<OverallStatus, BadgeTone> = {
  none: 'neutral',
  pending: 'caution',
  flagged: 'caution',
  failed: 'danger',
  verified: 'positive',
}

export const OVERALL_MEANING: Record<OverallStatus, string> = {
  none: 'No check has been ordered yet.',
  pending: 'Some checks are still waiting for a result.',
  flagged: 'At least one check needs a closer look.',
  failed: 'At least one check failed.',
  verified: 'Every ordered check passed.',
}

export const TONE_COLOURS: Record<
  BadgeTone,
  { backgroundColor: string; color: string }
> = {
  positive: {
    backgroundColor: 'var(--color-positive-tint)',
    color: 'var(--color-positive)',
  },
  caution: {
    backgroundColor: 'var(--color-caution-tint)',
    color: 'var(--color-caution-text)',
  },
  danger: {
    backgroundColor: 'var(--color-danger-tint)',
    color: 'var(--color-danger)',
  },
  neutral: {
    backgroundColor: 'var(--color-bg-subtle)',
    color: 'var(--color-text-muted)',
  },
}

export const canOrder = (consent: ConsentState) => consent === 'agreed'

/** What happens to consent once the company pays: checks only run after the candidate agrees. */
export const consentNote = (
  consent: ConsentState,
  firstName: string,
): { text: string; label: string; tone: BadgeTone } => {
  switch (consent) {
    case 'agreed':
      return {
        text: `${firstName} already agreed, so the checks start once you pay.`,
        label: 'Agreed',
        tone: 'positive',
      }
    case 'requested':
      return {
        text: `${firstName} has been asked. The checks start once they agree.`,
        label: 'Waiting',
        tone: 'caution',
      }
    case 'declined':
      return {
        text: `${firstName} declined checks, so none can be ordered.`,
        label: 'Declined',
        tone: 'danger',
      }
    default:
      return {
        text: `An email asks ${firstName} for consent after you pay. The checks start once they agree.`,
        label: 'Not sent yet',
        tone: 'neutral',
      }
  }
}

export const isOpen = (check: ApplicationCheck): check is OpenCheck =>
  !check.restricted

export const allRestricted = (checks: ApplicationCheck[]) =>
  checks.length > 0 && checks.every((check) => check.restricted)

export const RESULT_OPTIONS = [
  { value: 'verified', label: 'Verified' },
  { value: 'flagged', label: 'Flagged' },
  { value: 'failed', label: 'Failed' },
]

export type ResultFormValues = {
  confirmedBy: string
  confirmedOn: string
  result: string
  nameOnId: string
  note: string
}

export const todayIso = () => new Date().toISOString().slice(0, 10)

export const emptyResult = (): ResultFormValues => ({
  confirmedBy: '',
  confirmedOn: todayIso(),
  result: '',
  nameOnId: '',
  note: '',
})

export const resultSchema = (type: CheckType) =>
  Yup.object({
    confirmedOn: Yup.string()
      .required('Choose the date')
      .test(
        'not-future',
        'The date cannot be in the future',
        (value) => !value || value <= todayIso(),
      ),
    note: Yup.string().max(2000, 'Keep the note under 2000 characters'),
    ...(type === 'identity'
      ? { nameOnId: Yup.string().trim().required('Enter the name on the ID') }
      : {
          confirmedBy: Yup.string().trim().required('Say who confirmed it'),
          result: Yup.string()
            .oneOf(['verified', 'flagged', 'failed'], 'Choose a result')
            .required('Choose a result'),
        }),
  })

export const resultPayload = (type: CheckType, values: ResultFormValues) => ({
  confirmedOn: values.confirmedOn,
  ...(values.note.trim() ? { note: values.note.trim() } : {}),
  ...(type === 'identity'
    ? { nameOnId: values.nameOnId.trim() }
    : {
        confirmedBy: values.confirmedBy.trim(),
        result: values.result as 'verified' | 'flagged' | 'failed',
      }),
})

export const EVENT_LABEL: Record<CheckEventKind, string> = {
  ordered: 'Ordered',
  result_saved: 'Result saved',
  viewed: 'Viewed',
  id_number_viewed: 'Viewed the ID number',
}

export const eventTitle = (kind: CheckEventKind, detail: string | null) => {
  if (kind === 'result_saved' && detail) {
    const label = STATUS_LABEL[detail as CheckStatus]
    return label ? `Result saved: ${label}` : EVENT_LABEL[kind]
  }
  return EVENT_LABEL[kind]
}

const checkTitle = (type: CheckType | null) =>
  CHECK_ROWS.find((row) => row.type === type)?.title ?? 'Check'

/** One audit-trail line as the recruiter reads it, with the provider when there was one. */
export const trailLine = (line: TrailLine) => {
  const who = line.actorName ?? 'Someone'
  const check = checkTitle(line.checkType)
  const detail = line.source ? `Provider: ${SOURCE_LABEL[line.source]}` : null
  switch (line.kind) {
    case 'consent_given':
      return {
        title: `Consent given by ${who}`,
        detail: 'Through the email link',
      }
    case 'ordered':
      return { title: `${check} check ordered by ${who}`, detail }
    case 'result_saved':
      return {
        title: `${check} result saved by ${who}`,
        detail: STATUS_LABEL[line.detail as CheckStatus] ?? null,
      }
    case 'viewed':
      return { title: `${check} result opened by ${who}`, detail: null }
    case 'id_number_viewed':
      return { title: `ID number viewed by ${who}`, detail: null }
  }
}
