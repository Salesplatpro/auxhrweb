import React, { useEffect, useState } from 'react'

import { Alert } from '@/components/feedback/Alert'
import { Button, EmptyState } from '@/components/ui'
import { Drawer } from '@/components/ui/Drawer/Drawer'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import styles from '@/features/people/components/goals/Goals.module.scss'
import { GoalSuggestion } from '@/features/people/goalTypes'
import { fetchGoalSuggestions } from '@/features/people/services/goalService'
import { getErrorMessage } from '@/utils/getErrorMessage'

/**
 * PMS-21: suggestions drafted from confirmed company priorities and the job description. Each one
 * names its source, and nothing is saved until the person accepts it.
 */
export const SuggestedGoals: React.FC<{
  staffId: string
  open: boolean
  accepting: string | null
  onClose: () => void
  onAccept: (suggestion: GoalSuggestion) => void
  onEdit: (suggestion: GoalSuggestion) => void
}> = ({ staffId, open, accepting, onClose, onAccept, onEdit }) => {
  const [suggestions, setSuggestions] = useState<GoalSuggestion[] | null>(null)
  const [dismissed, setDismissed] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    let current = true
    setSuggestions(null)
    setDismissed([])
    setError(null)
    fetchGoalSuggestions(staffId)
      .then((result) => current && setSuggestions(result))
      .catch(
        (err) =>
          current &&
          setError(getErrorMessage(err, 'We could not draft suggestions.')),
      )
    return () => {
      current = false
    }
  }, [open, staffId])

  const shown = (suggestions ?? []).filter(
    (suggestion) => !dismissed.includes(suggestion.key),
  )

  return (
    <Drawer
      open={open}
      size="lg"
      title="Suggested goals"
      subtitle="Drafted by AuxHR for your role, from your company's confirmed priorities and your job description."
      onClose={onClose}>
      {error ? (
        <Alert variant="warning">{error}</Alert>
      ) : !suggestions ? (
        <div className={styles.section}>
          <Spinner />
          <p className={styles.muted}>AuxHR is drafting suggestions.</p>
        </div>
      ) : shown.length === 0 ? (
        <EmptyState
          title="No suggestions to show"
          description="Propose your own goal instead, or ask HR to confirm the company priorities."
        />
      ) : (
        <div className={styles.stack}>
          <Pill tone="violet" size="sm">
            AI-generated, based on your role and the sources shown
          </Pill>
          <ul className={styles.suggestions}>
            {shown.map((suggestion) => (
              <li key={suggestion.key} className={styles.goal}>
                <span className={styles.strong}>{suggestion.title}</span>
                <ol className={styles.numbered}>
                  {suggestion.keyResults.map((result, index) => (
                    <li key={index}>
                      {result.title}, from {result.startValue} to{' '}
                      {result.targetValue}
                      {result.unit ? ` ${result.unit}` : ''}
                    </li>
                  ))}
                </ol>
                <span className={styles.muted}>
                  Source: {suggestion.source.label}
                </span>
                <div className={styles.actions}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setDismissed((current) => [...current, suggestion.key])
                    }>
                    Dismiss
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={accepting !== null}
                    onClick={() => onEdit(suggestion)}>
                    Edit first
                  </Button>
                  <Button
                    variant="ink"
                    size="sm"
                    loading={accepting === suggestion.key}
                    disabled={accepting !== null}
                    onClick={() => onAccept(suggestion)}>
                    Accept as draft
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <p className={styles.muted}>
            A suggestion without a source is never shown. Accepted suggestions
            are saved as drafts, so you can still change them before you send
            them.
          </p>
        </div>
      )}
    </Drawer>
  )
}
