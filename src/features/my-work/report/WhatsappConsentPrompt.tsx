import React, { useState } from 'react'
import { FaWhatsapp } from 'react-icons/fa'

import { TextInput } from '@/components/forms/TextInput'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui'
import { useWhatsappConsent } from '@/features/people/hooks/useReports'
import { saveWhatsappConsent } from '@/features/people/services/reportService'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Report.module.scss'

/** Asked once, when the company has WhatsApp set up and the person has not answered (PM-REP-12). */
export const WhatsappConsentPrompt: React.FC<{ staffId: string }> = ({
  staffId,
}) => {
  const { consent, mutate } = useWhatsappConsent(staffId)
  const [phone, setPhone] = useState('')
  const [pending, setPending] = useState<'yes' | 'no' | null>(null)
  if (!consent?.available || consent.answered) return null

  const answer = async (agreed: boolean) => {
    setPending(agreed ? 'yes' : 'no')
    try {
      await mutate(
        await saveWhatsappConsent(staffId, {
          agreed,
          phone: agreed ? phone : null,
        }),
        {
          revalidate: false,
        },
      )
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not save your answer.'))
    } finally {
      setPending(null)
    }
  }

  return (
    <PagePanel
      title="Get report reminders on WhatsApp?"
      hint="Your company sends reminders by WhatsApp to people who agree. Everyone else gets email. You can change this later in the Notifications tab.">
      <div className={styles.consent}>
        <FaWhatsapp aria-hidden className={styles.consentIcon} />
        <TextInput
          title="WhatsApp number"
          label="WhatsApp number"
          name="whatsappPhone"
          type="tel"
          placeholder="+234 800 000 0000"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
        />
        <div className={styles.row}>
          <Button
            loading={pending === 'yes'}
            disabled={phone.replace(/\D/g, '').length < 8}
            onClick={() => void answer(true)}>
            Yes, use WhatsApp
          </Button>
          <Button
            variant="outline"
            loading={pending === 'no'}
            onClick={() => void answer(false)}>
            Email only
          </Button>
        </div>
      </div>
    </PagePanel>
  )
}
