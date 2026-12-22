import React from 'react'

import { Pill } from '@/components/ui/Pill'

import { EfficiencySnapshot } from '../../efficiencyReportTypes'
import styles from './Performance.module.scss'

const PART_LABELS: Record<EfficiencySnapshot['parts'][number]['key'], string> =
  {
    goals: 'Goal progress',
    reports: 'Weekly reports submitted',
    rating: 'Manager rating',
  }

/** What a score is built from, so both people can check it. */
export const EfficiencyInputs: React.FC<{ snapshot: EfficiencySnapshot }> = ({
  snapshot,
}) => (
  <div className={styles.stack}>
    <p className={styles.score}>
      {snapshot.score === null
        ? 'Not enough data yet'
        : `${snapshot.score} / 100`}
    </p>
    <dl className={styles.parts}>
      {snapshot.parts.map((part) => (
        <div key={part.key}>
          <dt>
            {PART_LABELS[part.key]} ({Math.round(part.weight * 100)}%)
          </dt>
          <dd>
            {part.value === null ? 'No data' : `${Math.round(part.value)}%`}
          </dd>
        </div>
      ))}
      <div>
        <dt>Approved goals</dt>
        <dd>{snapshot.goals}</dd>
      </div>
      <div>
        <dt>Reports this quarter</dt>
        <dd>{snapshot.reports}</dd>
      </div>
      <div>
        <dt>Monthly feedback</dt>
        <dd>
          {snapshot.feedback.length === 0
            ? 'None yet'
            : snapshot.feedback
                .map((row) => `${row.month}: ${row.rating}/5`)
                .join(', ')}
        </dd>
      </div>
    </dl>
  </div>
)

export const SuggestedPill: React.FC = () => (
  <Pill tone="warning" size="sm">
    Suggested
  </Pill>
)
