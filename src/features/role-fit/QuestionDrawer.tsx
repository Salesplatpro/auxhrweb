import React, { useEffect, useState } from 'react'

import { Alert } from '@/components/feedback'
import { TextArea, TextInput } from '@/components/forms'
import { Select } from '@/components/forms/Select'
import { Button } from '@/components/ui'
import { Drawer } from '@/components/ui/Drawer/Drawer'

import styles from './RoleFitBuilderPage.module.scss'
import {
  emptyQuestion,
  KIND_LABEL,
  MAX_MINUTES,
  MIN_MINUTES,
  OPTION_LETTERS,
  questionProblem,
} from './rules'
import type {
  RoleFitKind,
  RoleFitQuestion,
  RoleFitQuestionInput,
} from './types'

type QuestionDrawerProps = {
  open: boolean
  skills: string[]
  question: RoleFitQuestion | null
  saving: boolean
  onClose: () => void
  onSave: (input: RoleFitQuestionInput) => void
}

const toInput = (question: RoleFitQuestion): RoleFitQuestionInput => ({
  skill: question.skill,
  kind: question.kind,
  question: question.question,
  options: question.options.length
    ? question.options
    : emptyQuestion(question.skill).options,
  correctOption: question.correctOption,
  guide: question.guide ?? '',
  minutes: question.minutes,
})

export const QuestionDrawer = ({
  open,
  skills,
  question,
  saving,
  onClose,
  onSave,
}: QuestionDrawerProps) => {
  const [input, setInput] = useState<RoleFitQuestionInput>(() =>
    emptyQuestion(skills[0] ?? ''),
  )
  const [tried, setTried] = useState(false)

  useEffect(() => {
    if (!open) return
    setInput(question ? toInput(question) : emptyQuestion(skills[0] ?? ''))
    setTried(false)
  }, [open, question, skills])

  const problem = questionProblem(input)
  const set = (patch: Partial<RoleFitQuestionInput>) =>
    setInput((current) => ({ ...current, ...patch }))
  const setOption = (index: number, value: string) =>
    set({
      options: input.options.map((option, i) => (i === index ? value : option)),
    })

  const save = () => {
    setTried(true)
    if (!problem) onSave(input)
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={question ? `Question ${question.position}` : 'Add a question'}
      footer={
        <div className={styles.drawerFooter}>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={save}>
            Save question
          </Button>
        </div>
      }>
      <div className={styles.form}>
        <Select
          label="Skill"
          name="skill"
          value={input.skill}
          options={skills.map((skill) => ({ value: skill, label: skill }))}
          onChange={(skill) => set({ skill })}
        />
        <Select
          label="Type"
          name="kind"
          value={input.kind}
          options={Object.entries(KIND_LABEL).map(([value, label]) => ({
            value,
            label,
          }))}
          onChange={(kind) => set({ kind: kind as RoleFitKind })}
        />
        <TextArea
          title="Question"
          name="question"
          value={input.question}
          rows={4}
          onChange={(event) => set({ question: event.target.value })}
        />
        {input.kind === 'multiple_choice' ? (
          <>
            {input.options.map((option, index) => (
              <TextInput
                key={OPTION_LETTERS[index]}
                title={`Option ${OPTION_LETTERS[index]}`}
                name={`option-${index}`}
                label={`Option ${OPTION_LETTERS[index]}`}
                value={option}
                onChange={(event) => setOption(index, event.target.value)}
              />
            ))}
            <Select
              label="Correct option"
              name="correctOption"
              placeholder="Pick the right answer"
              value={
                input.correctOption === null
                  ? null
                  : String(input.correctOption)
              }
              options={OPTION_LETTERS.map((letter, index) => ({
                value: String(index),
                label: `Option ${letter}`,
              }))}
              onChange={(value) => set({ correctOption: Number(value) })}
            />
          </>
        ) : (
          <TextArea
            title="What a strong answer covers"
            name="guide"
            value={input.guide ?? ''}
            rows={3}
            placeholder="Used to mark answers. Candidates never see it."
            onChange={(event) => set({ guide: event.target.value })}
          />
        )}
        <TextInput
          title="Time in minutes"
          name="minutes"
          label="Time in minutes"
          type="number"
          inputMode="numeric"
          value={input.minutes}
          onChange={(event) => set({ minutes: Number(event.target.value) })}
          error={
            tried &&
            (input.minutes < MIN_MINUTES || input.minutes > MAX_MINUTES)
              ? `Between ${MIN_MINUTES} and ${MAX_MINUTES}`
              : undefined
          }
        />
        {tried && problem && <Alert variant="error">{problem}</Alert>}
      </div>
    </Drawer>
  )
}
