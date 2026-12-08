import React, { useState } from 'react'

import { Button } from '@/components/ui'
import { PerformanceCards } from '@/features/people/components/performance/PerformanceCards'
import { MonthlyFeedbackForm } from '@/features/people/components/reviews/MonthlyFeedbackForm'
import { QuarterlyReviewForm } from '@/features/people/components/reviews/QuarterlyReviewForm'
import { hrPerformanceBase } from '@/features/people/services/peopleService'

import styles from './EmployeeDetail.module.scss'
import type { EmployeeTabProps } from './employeeTabs'

export const PerformanceTab: React.FC<EmployeeTabProps> = ({
  staff,
  organizationId,
  canEdit,
}) => {
  const [panel, setPanel] = useState<'overview' | 'review' | 'feedback'>(
    'overview',
  )
  const base = hrPerformanceBase(organizationId, staff.id)
  const canReview = canEdit && staff.status !== 'ended'
  const back = () => setPanel('overview')

  if (panel === 'review') {
    return (
      <QuarterlyReviewForm
        base={base}
        fullName={staff.fullName}
        onBack={back}
      />
    )
  }
  if (panel === 'feedback') {
    return (
      <MonthlyFeedbackForm
        base={base}
        fullName={staff.fullName}
        onBack={back}
      />
    )
  }
  return (
    <>
      {canReview && (
        <div className={styles.reviewActions}>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPanel('review')}>
            Open quarterly review
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPanel('feedback')}>
            Give monthly feedback
          </Button>
        </div>
      )}
      <PerformanceCards
        base={base}
        firstName={staff.fullName.split(' ')[0]}
        readOnly={!canEdit || staff.status === 'ended'}
        hr={canEdit ? { organizationId, staffId: staff.id } : undefined}
        canReview={staff.status !== 'ended'}
      />
    </>
  )
}
