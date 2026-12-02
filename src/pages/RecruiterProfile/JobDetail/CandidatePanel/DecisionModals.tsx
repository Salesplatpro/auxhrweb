import React, { useState } from 'react'
import { LuArrowRight, LuUserX } from 'react-icons/lu'

import { ConfirmDialog } from '@/components/feedback'
import { CheckBox } from '@/components/forms/CheckBox'
import { TextArea } from '@/components/forms/TextArea'
import { IconBadge } from '@/components/ui/IconBadge'
import {
  advanceApplication,
  DecisionEmail,
  updateApplicationStatus,
} from '@/features/applications/services/applicationService'
import { getErrorMessage } from '@/utils/getErrorMessage'
import type { NextStep } from '@/utils/recruiterJobPostsTypes'
import { notify } from '@/utils/toastNotifications'

import styles from './CandidatePanel.module.scss'

const EMAIL_MAX = 2000

const NEXT_STEP_LABEL: Record<NextStep, string> = {
  ai_interview: 'Recorded AI interview',
  shortlisted: 'Shortlisted',
}

type Candidate = {
  applicationId: string
  firstName: string
  fullName: string
}

type DecisionModalProps = Candidate & {
  open: boolean
  onCancel: () => void
  onDone: () => void | Promise<void>
}

type EmailContext = {
  jobTitle: string
  companyName?: string
  senderName?: string
}

const shortlistText = ({ jobTitle, companyName, senderName }: EmailContext) =>
  `Good news! You have been shortlisted for ${jobTitle}${
    companyName ? ` at ${companyName}` : ''
  }. We will contact you soon about the next steps.${
    senderName ? ` ${senderName}` : ''
  }`

const EmailFields = ({
  name,
  title,
  email,
  onChange,
}: {
  name: string
  title: string
  email: DecisionEmail
  onChange: (email: DecisionEmail) => void
}) => (
  <>
    <TextArea
      title={title}
      name={`${name}-email`}
      value={email.body}
      rows={5}
      maxLength={EMAIL_MAX}
      disabled={!email.send}
      onChange={(event) => onChange({ ...email, body: event.target.value })}
    />
    <CheckBox
      name={`send-${name}-email`}
      checked={email.send}
      label="Send this email"
      onChange={(event) => onChange({ ...email, send: event.target.checked })}
    />
  </>
)

/** The email as the server takes it, or null when it is ticked but empty. */
const readyEmail = ({ send, body }: DecisionEmail): DecisionEmail | null => {
  if (send && !body.trim()) {
    notify('error', 'Write the email, or untick Send this email')
    return null
  }
  return { send, body: send ? body.trim() : '' }
}

export const MoveForwardModal = ({
  open,
  applicationId,
  firstName,
  fullName,
  nextStep,
  jobTitle,
  companyName,
  senderName,
  onCancel,
  onDone,
}: DecisionModalProps & EmailContext & { nextStep: NextStep }) => {
  const [sendInvite, setSendInvite] = useState(true)
  const [email, setEmail] = useState<DecisionEmail>(() => ({
    send: false,
    body: `Hi ${firstName}, ${shortlistText({
      jobTitle,
      companyName,
      senderName,
    })}`,
  }))
  const [saving, setSaving] = useState(false)
  const nextLabel = NEXT_STEP_LABEL[nextStep]

  const confirm = async () => {
    const ready = readyEmail(email)
    if (!ready) return
    setSaving(true)
    try {
      const result = await advanceApplication(applicationId, sendInvite, ready)
      if (result.interview === 'failed') {
        notify(
          'warning',
          `The interview for ${fullName} couldn't start because its questions couldn't be written`,
          {
            description: 'Try Move forward again in a few minutes.',
            autoClose: 5000,
          },
        )
      } else {
        notify(
          'success',
          `${fullName} moved to ${NEXT_STEP_LABEL[result.nextStep]}`,
          {
            description:
              result.interview === 'invited'
                ? `We emailed ${firstName} the interview invite.`
                : result.nextStep === 'shortlisted' && ready.send
                ? `We emailed ${firstName}.`
                : undefined,
            autoClose: 4000,
          },
        )
      }
      await onDone()
    } catch (err) {
      notify('error', getErrorMessage(err, `Couldn't move ${fullName} forward`))
    } finally {
      setSaving(false)
    }
  }

  return (
    <ConfirmDialog
      open={open}
      variant="ink"
      icon={<IconBadge icon={<LuArrowRight />} tone="violet" size="lg" />}
      title={`Move ${fullName} forward?`}
      description="They move to the next step of this job."
      confirmLabel="Move forward"
      isConfirming={saving}
      onConfirm={() => void confirm()}
      onCancel={onCancel}>
      <div className={styles.nextStep}>
        <p>
          <LuArrowRight aria-hidden /> Next step: <strong>{nextLabel}</strong>
        </p>
        {nextStep === 'ai_interview' && (
          <CheckBox
            name="send-interview-invite"
            checked={sendInvite}
            label={`Email ${firstName} the interview invite now`}
            onChange={(event) => setSendInvite(event.target.checked)}
          />
        )}
      </div>
      {nextStep === 'shortlisted' && (
        <EmailFields
          name="shortlist"
          title={`Email ${firstName} (you can edit it)`}
          email={email}
          onChange={setEmail}
        />
      )}
    </ConfirmDialog>
  )
}

export const RejectModal = ({
  open,
  applicationId,
  firstName,
  fullName,
  jobTitle,
  companyName,
  senderName,
  onCancel,
  onDone,
}: DecisionModalProps & EmailContext) => {
  const [email, setEmail] = useState<DecisionEmail>(() => ({
    send: true,
    body: `Hi ${firstName}, thank you for applying for ${jobTitle}${
      companyName ? ` at ${companyName}` : ''
    }. We have decided not to move forward with your application this time. We wish you all the best.${
      senderName ? ` ${senderName}` : ''
    }`,
  }))
  const [saving, setSaving] = useState(false)

  const confirm = async () => {
    const ready = readyEmail(email)
    if (!ready) return
    setSaving(true)
    try {
      await updateApplicationStatus(applicationId, 'rejected', ready)
      notify('success', `${fullName} was rejected`, {
        description: ready.send ? `We emailed ${firstName}.` : undefined,
      })
      await onDone()
    } catch (err) {
      notify('error', getErrorMessage(err, `Couldn't reject ${fullName}`))
    } finally {
      setSaving(false)
    }
  }

  return (
    <ConfirmDialog
      open={open}
      variant="danger"
      icon={<IconBadge icon={<LuUserX />} tone="danger" size="lg" />}
      title={`Reject ${fullName}?`}
      description={`They'll be moved to Rejected for ${jobTitle}.`}
      confirmLabel={email.send ? 'Reject and send' : 'Reject'}
      isConfirming={saving}
      onConfirm={() => void confirm()}
      onCancel={onCancel}>
      <EmailFields
        name="rejection"
        title={`Email ${firstName} (you can edit it)`}
        email={email}
        onChange={setEmail}
      />
    </ConfirmDialog>
  )
}

export const BulkShortlistModal = ({
  count,
  saving,
  onCancel,
  onConfirm,
  ...context
}: EmailContext & {
  count: number
  saving: boolean
  onCancel: () => void
  onConfirm: (email: DecisionEmail) => void
}) => {
  const [email, setEmail] = useState<DecisionEmail>(() => ({
    send: false,
    body: shortlistText(context),
  }))

  return (
    <ConfirmDialog
      open
      variant="ink"
      icon={<IconBadge icon={<LuArrowRight />} tone="violet" size="lg" />}
      title={`Shortlist ${count} candidate${count === 1 ? '' : 's'}?`}
      description="Candidates who haven't finished every step are skipped."
      confirmLabel="Shortlist"
      isConfirming={saving}
      onConfirm={() => {
        const ready = readyEmail(email)
        if (ready) onConfirm(ready)
      }}
      onCancel={onCancel}>
      <EmailFields
        name="bulk-shortlist"
        title="Email each candidate (it starts with their first name)"
        email={email}
        onChange={setEmail}
      />
    </ConfirmDialog>
  )
}
