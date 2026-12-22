import React, { useState } from 'react'
import useSWR from 'swr'

import { PagePanel } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui'
import { formatDateOnly } from '@/features/people/utils/formatDate'

import { OneToOnes } from './OneToOnes'
import styles from './OneToOnes.module.scss'
import { fetchMyOneToOnes, myOneToOnesKey } from './oneToOneService'

/** The report's side of PMS-49: one-to-ones their managers booked with them. */
export const MyOneToOnes: React.FC<{ staffId: string }> = ({ staffId }) => {
  const { data } = useSWR(myOneToOnesKey(staffId), fetchMyOneToOnes)
  const [openWith, setOpenWith] = useState<string | null>(null)
  if (!data || data.managers.length === 0) return null
  if (openWith) {
    return (
      <OneToOnes
        myStaffId={staffId}
        otherStaffId={openWith}
        onBack={() => setOpenWith(null)}
      />
    )
  }
  return (
    <PagePanel title="My one-to-ones" hint="Private to you and your manager.">
      <ul className={styles.list}>
        {data.managers.map((manager) => (
          <li key={manager.staffId} className={styles.action}>
            <span>
              <strong>{manager.fullName}</strong>
              <span className={styles.muted}>
                {' '}
                Latest {formatDateOnly(manager.lastHeldOn)}
              </span>
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setOpenWith(manager.staffId)}>
              Open
            </Button>
          </li>
        ))}
      </ul>
    </PagePanel>
  )
}
