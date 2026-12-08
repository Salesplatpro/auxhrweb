import React, { useEffect, useState } from 'react'

import { Button } from '@/components/ui'
import { Drawer } from '@/components/ui/Drawer/Drawer'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import {
  FrameworkRecommendation,
  RecommendationAnswers,
} from '@/features/people/goalTypes'
import { recommendFramework } from '@/features/people/services/goalService'
import { FRAMEWORK_QUESTIONS } from '@/features/people/utils/goalFrameworks'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Goals.module.scss'

/** PMS-06b: ten short questions. Nothing is applied until HR chooses a template. */
export const FrameworkQuestions: React.FC<{
  open: boolean
  organizationId: string
  initial: RecommendationAnswers | null
  onClose: () => void
  onRecommended: (recommendation: FrameworkRecommendation) => void
}> = ({ open, organizationId, initial, onClose, onRecommended }) => {
  const [answers, setAnswers] = useState<RecommendationAnswers>({})
  const [isAsking, setIsAsking] = useState(false)

  useEffect(() => {
    if (open) setAnswers(initial ?? {})
  }, [open, initial])

  const answered = FRAMEWORK_QUESTIONS.filter(
    (question) => answers[question.key],
  ).length

  const ask = async () => {
    setIsAsking(true)
    try {
      onRecommended(await recommendFramework(organizationId, answers))
    } catch (err) {
      notify(
        'error',
        getErrorMessage(err, 'We could not work out a recommendation.'),
      )
    } finally {
      setIsAsking(false)
    }
  }

  return (
    <Drawer
      open={open}
      size="lg"
      title="Help me choose a framework"
      subtitle="Answer ten short questions. AuxHR suggests the template that fits, and you can still choose any of them."
      onClose={onClose}
      footer={
        <div className={styles.drawerFooter}>
          <span className={styles.muted}>
            {answered} of {FRAMEWORK_QUESTIONS.length} answered
          </span>
          <div className={styles.actions}>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="ink"
              loading={isAsking}
              disabled={answered < FRAMEWORK_QUESTIONS.length}
              onClick={() => void ask()}>
              Show my recommendation
            </Button>
          </div>
        </div>
      }>
      <ol className={styles.questions}>
        {FRAMEWORK_QUESTIONS.map((question, index) => (
          <li key={question.key} className={styles.question}>
            <span className={styles.strong}>
              {index + 1}. {question.text}
            </span>
            <SegmentedControl
              label={question.text}
              options={question.options.map(({ value, label }) => ({
                value,
                label,
              }))}
              value={answers[question.key] ? [answers[question.key]!] : []}
              onChange={(value) =>
                setAnswers((current) => ({
                  ...current,
                  [question.key]: value[0]!,
                }))
              }
            />
          </li>
        ))}
      </ol>
    </Drawer>
  )
}
