import { useNavigate } from 'react-router-dom'

import { useStartApplicationInterviewMutation } from '@/redux/api/talent'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { interviewPath, stepActionPath } from './steps'
import { PipelineStep } from './types'

/** The interview step is open but its interview hasn't been made yet, so the talent starts it. */
export const needsInterviewStart = (step: PipelineStep) =>
  step.key === 'ai_interview' && step.state === 'current' && !step.interviewId

export const hasStepAction = (applicationId: string, step: PipelineStep) =>
  !!stepActionPath(applicationId, step) || needsInterviewStart(step)

export const useStepAction = () => {
  const navigate = useNavigate()
  const [startInterview, { isLoading: starting }] =
    useStartApplicationInterviewMutation()

  const open = async (applicationId: string, step: PipelineStep) => {
    const path = stepActionPath(applicationId, step)
    if (path) {
      navigate(path)
      return
    }
    if (!needsInterviewStart(step)) return
    try {
      const { interviewId } = await startInterview(applicationId).unwrap()
      navigate(interviewPath(interviewId))
    } catch (error) {
      notify(
        'error',
        getErrorMessage(error, 'We couldn’t open your interview. Try again.'),
      )
    }
  }

  return { open, starting }
}
