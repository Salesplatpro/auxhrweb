import React from 'react'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { Pill } from '@/components/ui/Pill'
import { FrameworkRecommendation } from '@/features/people/goalTypes'
import { answersUsed, FRAMEWORKS } from '@/features/people/utils/goalFrameworks'

import styles from './Goals.module.scss'

/** PMS-06d: one template, the answers it used and the reason. HR decides. */
export const RecommendationDialog: React.FC<{
  recommendation: FrameworkRecommendation | null
  onUse: () => void
  onClose: () => void
}> = ({ recommendation, onUse, onClose }) => {
  const short = recommendation ? FRAMEWORKS[recommendation.framework].short : ''
  return (
    <ConfirmDialog
      open={!!recommendation}
      title={`We recommend ${short}`}
      description="Based on the answers you gave, this template fits your company best. It is a suggestion, and you can choose any template."
      icon={
        <Pill tone="violet" size="sm">
          AI-generated
        </Pill>
      }
      confirmLabel={`Use ${short} for this cycle`}
      cancelLabel="Choose a different template"
      variant="ink"
      onCancel={onClose}
      onConfirm={onUse}>
      {recommendation && (
        <>
          <div className={styles.kept}>
            <span className={styles.label}>The answers we used</span>
            <dl className={styles.answerList}>
              {answersUsed(
                recommendation.answers,
                recommendation.answersUsed,
              ).map((item) => (
                <div key={item.label} className={styles.answerRow}>
                  <dt className={styles.muted}>{item.label}</dt>
                  <dd className={styles.strong}>{item.answer}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className={styles.kept}>
            <span className={styles.label}>Why {short}</span>
            <p className={styles.body}>{recommendation.reason}</p>
          </div>
        </>
      )}
    </ConfirmDialog>
  )
}
