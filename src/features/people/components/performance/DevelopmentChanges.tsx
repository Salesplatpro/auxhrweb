import React from 'react'
import useSWR from 'swr'

import { fetchDevelopmentChanges } from '../../services/peopleService'
import { DevelopmentItem } from '../../types'
import { formatDateOnly } from '../../utils/formatDate'
import styles from './Performance.module.scss'

/** Every change to the plan, shown to the employee and their manager alike. */
export const DevelopmentChanges: React.FC<{
  base: string
  items: DevelopmentItem[]
}> = ({ base, items }) => {
  const signature = items
    .map((item) => `${item.id}:${item.version}:${item.status}`)
    .join(',')
  const { data } = useSWR(
    [base, signature],
    ([key]: [string, string]) => fetchDevelopmentChanges(key),
    { revalidateOnFocus: false, revalidateOnReconnect: false },
  )
  if (!data || data.length === 0) return null
  return (
    <section aria-label="Plan changes">
      <h4>Changes to this plan</h4>
      <ul className={styles.list}>
        {data.map((change) => (
          <li key={change.id}>
            <strong>{change.skill}</strong>: {change.summary}
            <span className={styles.muted}>
              {' '}
              {change.changedByName}, {formatDateOnly(change.createdAt)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
