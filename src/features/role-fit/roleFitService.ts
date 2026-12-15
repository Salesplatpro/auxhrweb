import { httpClient } from '@/features/auth/services/httpClient'

import type {
  Envelope,
  RoleFitPreview,
  RoleFitQuestionInput,
  RoleFitSettings,
  RoleFitTest,
} from './types'

export const roleFitKey = (jobId: string) => `/jobs/${jobId}/role-fit-test`

const testOf = (response: { data: Envelope<{ test: RoleFitTest }> }) =>
  response.data.data.test

export const fetchRoleFitTest = (jobId: string) =>
  httpClient
    .get<Envelope<{ test: RoleFitTest }>>(roleFitKey(jobId))
    .then(testOf)

export const saveRoleFitSettings = (jobId: string, settings: RoleFitSettings) =>
  httpClient
    .put<Envelope<{ test: RoleFitTest }>>(roleFitKey(jobId), settings)
    .then(testOf)

export const draftRoleFitQuestions = (jobId: string) =>
  httpClient
    .post<Envelope<{ test: RoleFitTest }>>(`${roleFitKey(jobId)}/draft`)
    .then(testOf)

export const addRoleFitQuestion = (
  jobId: string,
  input: RoleFitQuestionInput,
) =>
  httpClient
    .post<Envelope<{ test: RoleFitTest }>>(
      `${roleFitKey(jobId)}/questions`,
      input,
    )
    .then(testOf)

export const updateRoleFitQuestion = (
  jobId: string,
  questionId: string,
  input: RoleFitQuestionInput,
) =>
  httpClient
    .put<Envelope<{ test: RoleFitTest }>>(
      `${roleFitKey(jobId)}/questions/${questionId}`,
      input,
    )
    .then(testOf)

export const deleteRoleFitQuestion = (jobId: string, questionId: string) =>
  httpClient
    .delete<Envelope<{ test: RoleFitTest }>>(
      `${roleFitKey(jobId)}/questions/${questionId}`,
    )
    .then(testOf)

export const replaceRoleFitQuestion = (jobId: string, questionId: string) =>
  httpClient
    .post<Envelope<{ test: RoleFitTest }>>(
      `${roleFitKey(jobId)}/questions/${questionId}/replace`,
    )
    .then(testOf)

export const fetchRoleFitPreview = (jobId: string) =>
  httpClient
    .get<Envelope<RoleFitPreview>>(`${roleFitKey(jobId)}/preview`)
    .then((response) => response.data.data)

export const publishRoleFitTest = (jobId: string) =>
  httpClient
    .post<Envelope<{ test: RoleFitTest }>>(`${roleFitKey(jobId)}/publish`)
    .then(testOf)
