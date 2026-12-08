import React, { useState } from 'react'

import { SegmentedControl } from '@/components/ui/SegmentedControl/SegmentedControl'
import { useMyPerformance } from '@/features/people/hooks/usePerformance'

import styles from './Report.module.scss'
import { StaffReport } from './StaffReport'
import { TeamReport } from './TeamReport'

/** The Weekly report tab: a person's own report, and for a manager their team report too. */
export const WeeklyReportTab: React.FC<{
  staffId: string
  hasTeam: boolean
  onOpenGoals: () => void
}> = ({ staffId, hasTeam, onOpenGoals }) => {
  const [which, setWhich] = useState<'mine' | 'team'>('mine')
  const { performance } = useMyPerformance(staffId)
  const isExecutive = performance?.isExecutive ?? false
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
        <StaffReport
          staffId={staffId}
          isExecutive={isExecutive}
          onOpenGoals={onOpenGoals}
        />
      )}
    </div>
  )
}
