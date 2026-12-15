import React from 'react'

import { TextArea } from '@/components/forms/TextArea/TextArea'
import { TextInput } from '@/components/forms/TextInput'
import { SegmentedControl } from '@/components/ui/SegmentedControl/SegmentedControl'
import { AnswerValue, ReportQuestion } from '@/features/people/reportTypes'

export const MAX_ANSWER_TEXT = 5000

/** One department question on the weekly report, also used for HR's preview. */
export const QuestionField: React.FC<{
  question: ReportQuestion
  value: AnswerValue
  onChange: (value: AnswerValue) => void
}> = ({ question, value, onChange }) => {
  if (question.type === 'yes_no') {
    return (
      <SegmentedControl
        label={question.label}
        options={[
          { value: 'yes', label: 'Yes' },
          { value: 'no', label: 'No' },
        ]}
        value={value === true ? ['yes'] : value === false ? ['no'] : []}
        onChange={([choice]) => onChange(choice === 'yes')}
      />
    )
  }
  if (question.type === 'choice') {
    return (
      <SegmentedControl
        label={question.label}
        options={question.choices.map((choice) => ({
          value: choice,
          label: choice,
        }))}
        value={typeof value === 'string' ? [value] : []}
        onChange={([choice]) => onChange(choice ?? null)}
      />
    )
  }
  if (question.type === 'number') {
    return (
      <TextInput
        title={question.label}
        label={question.label}
        name={`question-${question.id}`}
        type="number"
        hint={question.hint ?? undefined}
        value={value === null || value === undefined ? '' : String(value)}
        onChange={(event) =>
          onChange(
            event.target.value === '' ? null : Number(event.target.value),
          )
        }
      />
    )
  }
  return (
    <TextArea
      title={question.label}
      name={`question-${question.id}`}
      rows={3}
      maxLength={MAX_ANSWER_TEXT}
      value={typeof value === 'string' ? value : ''}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}
