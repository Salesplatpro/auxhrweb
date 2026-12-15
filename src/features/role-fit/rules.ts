import type { RoleFitKind, RoleFitQuestionInput } from './types'

export const OPTION_COUNT = 4
export const MIN_MINUTES = 1
export const MAX_MINUTES = 15
export const MIN_TIME_LIMIT = 5
export const MAX_TIME_LIMIT = 120
export const MAX_PASS_MARK = 100
export const RETAKE_WAIT_DAYS = 7

export const KIND_LABEL: Record<RoleFitKind, string> = {
  multiple_choice: 'Multiple choice',
  short_answer: 'Short answer',
}

export const OPTION_LETTERS = ['A', 'B', 'C', 'D']

export const emptyQuestion = (skill: string): RoleFitQuestionInput => ({
  skill,
  kind: 'multiple_choice',
  question: '',
  options: Array.from({ length: OPTION_COUNT }, () => ''),
  correctOption: null,
  guide: '',
  minutes: 2,
})

/** Why the question can't be saved yet, or null when it can. */
export const questionProblem = (input: RoleFitQuestionInput): string | null => {
  if (!input.skill) return 'Pick the skill this question tests.'
  if (!input.question.trim()) return 'Write the question.'
  if (input.minutes < MIN_MINUTES || input.minutes > MAX_MINUTES)
    return `Time must be between ${MIN_MINUTES} and ${MAX_MINUTES} minutes.`
  if (input.kind === 'short_answer')
    return input.guide?.trim()
      ? null
      : 'Say what a strong answer covers, so answers can be marked.'
  if (input.options.some((option) => !option.trim()))
    return `Fill in all ${OPTION_COUNT} options.`
  return input.correctOption === null ? 'Mark which option is correct.' : null
}

export const totalMinutes = (questions: { minutes: number }[]) =>
  questions.reduce((sum, question) => sum + question.minutes, 0)
