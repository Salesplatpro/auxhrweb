import React from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import ProfileBuilderPage from '@/features/onboarding/profile/ProfileBuilderPage'
import { usePreAssessment } from '@/features/pre-assessment/hooks'
import { notify } from '@/utils/toastNotifications'

const PROFILE_INCOMPLETE_MESSAGE =
  'Complete your profile to continue. Include bio, role, CV, work type, location, experience, and min/max salary.'

const ProfileStep: React.FC = () => {
  const { jobId } = useParams<{ jobId: string }>()
  const navigate = useNavigate()
  const { refetch } = usePreAssessment()

  const handleComplete = async () => {
    const stillIncomplete = await refetch()
    if (stillIncomplete) {
      notify('info', PROFILE_INCOMPLETE_MESSAGE, { autoClose: 4000 })
      return
    }

    navigate(`/apply/${jobId}/prescreen`, { replace: true })
  }

  return <ProfileBuilderPage mode="apply" onFinish={handleComplete} />
}

export default ProfileStep
