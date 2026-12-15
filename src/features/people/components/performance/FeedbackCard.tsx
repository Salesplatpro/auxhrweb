import React from 'react'

import { PagePanel } from '@/components/layout/PagePanel'

import { ManagedPerformance } from '../../types'
import styles from './Performance.module.scss'
import { RatingTrendChart } from './RatingTrendChart'

/** Monthly feedback is written on its own screen (PMS-16). This card shows the trend. */
export const FeedbackCard: React.FC<{ performance: ManagedPerformance }> = ({
  performance,
}) => (
  <PagePanel title="Monthly feedback">
    {performance.feedback.length === 0 ? (
      <p className={styles.muted}>No ratings yet.</p>
    ) : (
      <RatingTrendChart feedback={performance.feedback} />
    )}
  </PagePanel>
)
