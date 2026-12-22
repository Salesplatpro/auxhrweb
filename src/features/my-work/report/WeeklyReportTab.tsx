import React, { useState } from 'react'

import { SegmentedControl } from '@/components/ui/SegmentedControl/SegmentedControl'

import { OutcomeProgress } from '../onboarding/OutcomeProgress'
import styles from './Report.module.scss'
import { StaffReport } from './StaffReport'
import { TeamReport } from './TeamReport'

/** The Weekly report tab: a person's own report, and for a manager their team report too. */
export const WeeklyReportTab: React.FC<{
  staffId: string
  hasTeam: boolean
  /** E5: set while the person has a sent onboarding plan. */
  hasPlan?: boolean
  onOpenGoals: () => void
}> = ({ staffId, hasTeam, hasPlan = false, onOpenGoals }) => {
  const [which, setWhich] = useState<'mine' | 'team'>('mine')
  return (
    <div className={styles.stack}>
      {hasTeam && (
        <SegmentedControl
          label="Which report"
          options={[
            { value: 'mine', label: 'My report' },
            { value: 'team', label: 'Team report' },
          ]}
          value={[which]}
          onChange={([value]) => setWhich(value === 'team' ? 'team' : 'mine')}
        />
      )}
      {which === 'team' && hasTeam ? (
        <TeamReport staffId={staffId} />
      ) : (
        <>
          <StaffReport staffId={staffId} onOpenGoals={onOpenGoals} />
          {hasPlan && <OutcomeProgress staffId={staffId} />}
        </>
      )}
    </div>
  )
}
