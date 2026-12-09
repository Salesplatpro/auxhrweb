import React from 'react'

import { TextLink } from '@/components/ui/TextLink'

import { useEntitlements } from '../hooks/useEntitlements'
import { PLAN_PATH } from './PlanLimitDialog'
import styles from './PlanSwitchHint.module.scss'

type PlanSwitchHintProps = {
  flag: string
  children: React.ReactNode
}

/** Explains why an action is off, only once the plan is known not to include it. */
export const PlanSwitchHint = ({ flag, children }: PlanSwitchHintProps) => {
  const { lacks } = useEntitlements()
  if (!lacks(flag)) return null
  return (
    <p className={styles.hint}>
      {children} <TextLink to={PLAN_PATH}>See plans</TextLink>
    </p>
  )
}
