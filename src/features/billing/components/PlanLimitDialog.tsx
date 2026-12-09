import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog/ConfirmDialog'

import { onPlanLimit, PlanLimitNotice } from '../planLimit'

export const PLAN_PATH = '/recruiterDashboard/plan'

export const PlanLimitDialog = () => {
  const [notice, setNotice] = useState<PlanLimitNotice | null>(null)
  const navigate = useNavigate()

  useEffect(() => onPlanLimit(setNotice), [])

  return (
    <ConfirmDialog
      open={notice !== null}
      title="Your plan has reached a limit"
      message={notice?.message}
      confirmLabel="See plans"
      cancelLabel="Close"
      onConfirm={() => {
        setNotice(null)
        navigate(PLAN_PATH)
      }}
      onCancel={() => setNotice(null)}
    />
  )
}
